package com.agrilink.affectation.service;

import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.admin.service.AlerteAdminService;
import com.agrilink.affectation.dto.AffectationResponse;
import com.agrilink.affectation.dto.AiSpecialiteResponse;
import com.agrilink.affectation.entity.Affectation;
import com.agrilink.affectation.entity.DecisionAffectation;
import com.agrilink.affectation.entity.ModeAffectation;
import com.agrilink.affectation.repository.AffectationRepository;
import com.agrilink.auth.entity.ExpertAgricole;
import com.agrilink.auth.repository.ExpertAgricoleRepository;
import com.agrilink.auth.repository.PersonneRepository;
import com.agrilink.demande.entity.DemandeConsultation;
import com.agrilink.demande.enums.StatutDemande;
import com.agrilink.demande.repository.DemandeConsultationRepository;
import com.agrilink.demande.service.DemandeStatutService;
import com.agrilink.expert.entity.Specialite;
import com.agrilink.expert.repository.SpecialiteRepository;
import com.agrilink.notification.service.NotificationService;

/**
 * Cœur de l'affectation : proposition automatique ou manuelle, confirmation,
 * refus, expiration. Les statuts de demande ne changent QUE via DemandeStatutService.
 */
@Service
public class AffectationService {

    // En dessous de ce score de confiance, on ne se fie pas à l'IA : l'admin tranche.
    static final double SEUIL_CONFIANCE = 0.70;

    private static final Set<DecisionAffectation> REFUS_OU_EXPIRATION =
            EnumSet.of(DecisionAffectation.REFUSEE, DecisionAffectation.EXPIREE);

    private final AffectationRepository affectationRepository;
    private final ExpertSelectionService expertSelectionService;
    private final ExpertAgricoleRepository expertRepository;
    private final DemandeConsultationRepository demandeRepository;
    private final SpecialiteRepository specialiteRepository;
    private final PersonneRepository personneRepository;
    private final DemandeStatutService demandeStatutService;
    private final NotificationService notificationService;
    private final AlerteAdminService alerteAdminService;

    public AffectationService(AffectationRepository affectationRepository,
            ExpertSelectionService expertSelectionService,
            ExpertAgricoleRepository expertRepository,
            DemandeConsultationRepository demandeRepository,
            SpecialiteRepository specialiteRepository,
            PersonneRepository personneRepository,
            DemandeStatutService demandeStatutService,
            NotificationService notificationService,
            AlerteAdminService alerteAdminService) {
        this.affectationRepository = affectationRepository;
        this.expertSelectionService = expertSelectionService;
        this.expertRepository = expertRepository;
        this.demandeRepository = demandeRepository;
        this.specialiteRepository = specialiteRepository;
        this.personneRepository = personneRepository;
        this.demandeStatutService = demandeStatutService;
        this.notificationService = notificationService;
        this.alerteAdminService = alerteAdminService;
    }

    // =====================================================================
    // 1. Orientation automatique d'une nouvelle demande
    // =====================================================================

    /**
     * Appelée par le listener de DemandeCreeeEvent, dans une NOUVELLE transaction
     * (le listener s'exécute après le commit de la création).
     *
     * @param resultat réponse de l'IA (peut être null si l'IA est indisponible)
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void orienterDemande(Long idDemande, AiSpecialiteResponse resultat) {
    	
    	//Recuperer la demande 
        DemandeConsultation demande = demandeRepository.findById(idDemande).orElse(null);
        
        //protection contre lee traitement d une demande qui aurait deja change d etat 
        // Idempotence : on n'oriente qu'une demande qui vient d'être soumise.
        if (demande == null || demande.getStatut() != StatutDemande.SUBMITTED) {
            return;
        }

        Optional<Specialite> specialite = Optional.empty();

        if (resultat != null && resultat.specialitePrincipale() != null
                && resultat.confiance() >= SEUIL_CONFIANCE) {
            specialite = specialiteRepository.findByLibelleIgnoreCase(resultat.specialitePrincipale());
        }

        if (specialite.isEmpty()) {
            mettreEnAttente(demande, "spécialité non déterminée");
            return;
        }

        // On mémorise la spécialité sur la demande : elle sert aux réaffectations.
        demande.setSpecialite(specialite.get());
        demandeRepository.saveAndFlush(demande);

        Optional<Affectation> affectation =
                proposer(demande, specialite.get(), ModeAffectation.AUTOMATIQUE);

        if (affectation.isEmpty()) {
            mettreEnAttente(demande, "aucun expert disponible");
            return;
        }

        // RG13 : l'expert doit confirmer avant de traiter.
        demandeStatutService.changer(demande.getIdDemande(),
                StatutDemande.EN_ATTENTE_CONFIRMATION, null);
    }

    /**
     * Filet de sécurité : si l'orientation a planté, la demande ne doit pas rester
     * bloquée en SUBMITTED sans que personne ne le sache (RG15).
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void mettreEnAttenteApresEchec(Long idDemande) {
        demandeRepository.findById(idDemande).ifPresent(d -> {
            if (d.getStatut() == StatutDemande.SUBMITTED) {
                mettreEnAttente(d, "erreur technique lors de l'orientation");
            }
        });
    }

    /** Compatibilité avec l'ancien appel : proposition automatique. */
    @Transactional
    public Optional<Affectation> affecterAutomatiquement(DemandeConsultation demande, Specialite specialite) {
        return proposer(demande, specialite, ModeAffectation.AUTOMATIQUE);
    }

    // =====================================================================
    // 2. Réponse de l'expert : confirmer / refuser
    // =====================================================================

    @Transactional
    public AffectationResponse confirmer(Long idAffectation, String emailExpert) {

        Affectation affectation = chargerPourExpert(idAffectation, emailExpert);
        verifierEnAttente(affectation);

        ExpertAgricole expert = affectation.getExpert();

        // RG1 : un expert non validé (ou compte bloqué) ne traite rien.
        if (!expertSelectionService.estValideEtActif(expert)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Votre compte n'est pas validé ou n'est pas actif.");
        }

        DemandeConsultation demande = affectation.getDemande();
        if (demande.getStatut() != StatutDemande.EN_ATTENTE_CONFIRMATION) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "La demande n'attend plus de confirmation (statut : " + demande.getStatut() + ").");
        }

        affectation.setDecision(DecisionAffectation.CONFIRMEE);
        affectation.setDateReponse(LocalDateTime.now());

        // EN_ATTENTE_CONFIRMATION -> ASSIGNED, enregistré avec l'expert comme auteur (RG11).
        demandeStatutService.changer(demande.getIdDemande(), StatutDemande.ASSIGNED,
                expert.getIdUtilisateur());

        notificationService.notifier(demande.getAgriculteur().getIdUtilisateur(), "AFFECTATION",
                "Un expert a pris en charge votre demande #" + demande.getIdDemande() + ".");

        return AffectationResponse.from(affectation);
    }

    @Transactional
    public AffectationResponse refuser(Long idAffectation, String emailExpert, String motif) {

        Affectation affectation = chargerPourExpert(idAffectation, emailExpert);
        verifierEnAttente(affectation);

        affectation.setDecision(DecisionAffectation.REFUSEE);
        affectation.setDateReponse(LocalDateTime.now());
        affectation.setMotifRefus(motif == null || motif.isBlank() ? null : motif.trim());

        ExpertAgricole expert = affectation.getExpert();
        synchroniserCharge(expert);

        // RG14 : l'expert est exclu automatiquement (décision REFUSEE) ; on cherche un autre.
        reorienter(affectation.getDemande(), expert.getIdUtilisateur());

        return AffectationResponse.from(affectation);
    }

    // =====================================================================
    // 3. Expiration (appelée par le scheduler)
    // =====================================================================

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void expirer(Long idAffectation) {

        Affectation affectation = affectationRepository.findById(idAffectation).orElse(null);

        if (affectation == null || affectation.getDecision() != DecisionAffectation.EN_ATTENTE) {
            return; // déjà traitée entre-temps
        }

        affectation.setDecision(DecisionAffectation.EXPIREE);
        affectation.setDateReponse(LocalDateTime.now());
        affectation.setMotifRefus("Délai de confirmation dépassé");

        ExpertAgricole expert = affectation.getExpert();
        synchroniserCharge(expert);

        notificationService.notifier(expert.getIdUtilisateur(), "AFFECTATION",
                "L'affectation de la demande #" + affectation.getDemande().getIdDemande()
                        + " a expiré faute de réponse.");

        // Auteur null : changement fait par le système.
        reorienter(affectation.getDemande(), null);
    }

    // =====================================================================
    // 4. Affectation manuelle par l'administrateur
    // =====================================================================

    @Transactional
    public AffectationResponse affecterManuellement(Long idDemande, Long idExpert, String emailAdmin) {

        DemandeConsultation demande = demandeRepository.findById(idDemande)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Demande introuvable."));

        if (demande.getStatut() != StatutDemande.EN_ATTENTE_D_ATTRIBUTION
                && demande.getStatut() != StatutDemande.SUBMITTED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Seule une demande en attente d'attribution peut être affectée manuellement (statut : "
                            + demande.getStatut() + ").");
        }

        ExpertAgricole expert = expertRepository.findById(idExpert)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Expert introuvable."));

        // RG1 / RG12 : même l'administrateur ne peut pas affecter un expert non validé.
        if (!expertSelectionService.estValideEtActif(expert)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cet expert n'est pas validé ou son compte n'est pas actif.");
        }

        // RG14 : jamais le même expert après un refus (ou une expiration).
        Set<Long> exclus = affectationRepository.findExpertIdsByDemandeAndDecisionIn(idDemande,
                REFUS_OU_EXPIRATION);
        if (exclus.contains(idExpert)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cet expert a déjà refusé (ou laissé expirer) cette demande.");
        }

        Long idAdmin = personneRepository.findByEmail(emailAdmin)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Utilisateur inconnu."))
                .getIdUtilisateur();

        Affectation affectation = new Affectation(demande, expert, LocalDateTime.now(),
                ModeAffectation.MANUELLE);
        affectationRepository.save(affectation);
        synchroniserCharge(expert);

        // RG13 : même en manuel, l'expert doit confirmer.
        demandeStatutService.changer(idDemande, StatutDemande.EN_ATTENTE_CONFIRMATION, idAdmin);

        notificationService.notifier(expert.getIdUtilisateur(), "AFFECTATION",
                "Nouvelle demande à confirmer : " + demande.getCulture() + " - " + demande.getTypeProbleme()
                        + " (demande #" + idDemande + ").");

        return AffectationResponse.from(affectation);
    }

    // =====================================================================
    // 5. Consultation
    // =====================================================================

    @Transactional(readOnly = true)
    public List<AffectationResponse> listerPourExpert(String emailExpert) {
        Long idExpert = idExpert(emailExpert);
        return affectationRepository
                .findByExpertIdUtilisateurOrderByDateAffectationDescIdAffectationDesc(idExpert)
                .stream().map(AffectationResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<AffectationResponse> historiqueDemande(Long idDemande) {
        return affectationRepository
                .findByDemandeIdDemandeOrderByDateAffectationAscIdAffectationAsc(idDemande)
                .stream().map(AffectationResponse::from).toList();
    }

    /**
     * Recalcule le champ chargeActuelle de l'expert à partir des affectations
     * réelles. Peut être appelé après une clôture de demande.
     */
    @Transactional
    public void synchroniserCharge(ExpertAgricole expert) {
        expert.setChargeActuelle((int) expertSelectionService.chargeReelle(expert.getIdUtilisateur()));
        expertRepository.save(expert);
    }

    // =====================================================================
    // Méthodes privées
    // =====================================================================

    private Optional<Affectation> proposer(DemandeConsultation demande, Specialite specialite,
            ModeAffectation mode) {

        // Évite une double affectation active sur la même demande.
        Optional<Affectation> active = affectationRepository
                .findFirstByDemandeIdDemandeAndDecisionInOrderByDateAffectationDescIdAffectationDesc(
                        demande.getIdDemande(), ExpertSelectionService.DECISIONS_ACTIVES);
        if (active.isPresent()) {
            return active;
        }

        Set<Long> exclus = affectationRepository.findExpertIdsByDemandeAndDecisionIn(
                demande.getIdDemande(), REFUS_OU_EXPIRATION);

        Optional<ExpertAgricole> choisi = expertSelectionService.selectionnerExpert(specialite, exclus);
        if (choisi.isEmpty()) {
            return Optional.empty();
        }

        ExpertAgricole expert = choisi.get();
        Affectation affectation = new Affectation(demande, expert, LocalDateTime.now(), mode);
        affectationRepository.save(affectation);
        synchroniserCharge(expert);

        notificationService.notifier(expert.getIdUtilisateur(), "AFFECTATION",
                "Nouvelle demande à confirmer : " + demande.getCulture() + " - " + demande.getTypeProbleme()
                        + " (demande #" + demande.getIdDemande() + ").");

        return Optional.of(affectation);
    }

    // Après un refus ou une expiration : on cherche un autre expert.
    private void reorienter(DemandeConsultation demande, Long auteurId) {

        // Si la demande a été annulée entre-temps, il n'y a plus rien à réaffecter.
        if (demande.getStatut() != StatutDemande.EN_ATTENTE_CONFIRMATION) {
            return;
        }

        demandeStatutService.changer(demande.getIdDemande(),
                StatutDemande.EN_ATTENTE_D_ATTRIBUTION, auteurId);

        Specialite specialite = demande.getSpecialite();
        Optional<Affectation> nouvelle = (specialite == null)
                ? Optional.empty()
                : proposer(demande, specialite, ModeAffectation.AUTOMATIQUE);

        if (nouvelle.isPresent()) {
            demandeStatutService.changer(demande.getIdDemande(),
                    StatutDemande.EN_ATTENTE_CONFIRMATION, null);
        } else {
            alerterAdminSansExpert(demande, "aucun autre expert disponible");
        }
    }

    // RG15 : la demande reste EN_ATTENTE_D_ATTRIBUTION et l'admin est prévenu.
    private void mettreEnAttente(DemandeConsultation demande, String raison) {
        demandeStatutService.changer(demande.getIdDemande(), StatutDemande.EN_ATTENTE_D_ATTRIBUTION, null);
        alerterAdminSansExpert(demande, raison);
    }

    private void alerterAdminSansExpert(DemandeConsultation demande, String raison) {
        alerteAdminService.alerterAdmins("AFFECTATION",
                "Intervention requise : la demande #" + demande.getIdDemande() + " attend un expert ("
                        + raison + ").");
    }

    private Affectation chargerPourExpert(Long idAffectation, String emailExpert) {
        Affectation affectation = affectationRepository.findById(idAffectation)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Affectation introuvable."));

        // Un expert ne répond que pour SES affectations.
        if (!affectation.getExpert().getEmail().equalsIgnoreCase(emailExpert)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette affectation ne vous appartient pas.");
        }
        return affectation;
    }

    private void verifierEnAttente(Affectation affectation) {
        if (affectation.getDecision() != DecisionAffectation.EN_ATTENTE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cette affectation a déjà reçu une réponse (" + affectation.getDecision() + ").");
        }
    }

    private Long idExpert(String email) {
        return personneRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Utilisateur inconnu."))
                .getIdUtilisateur();
    }
}
