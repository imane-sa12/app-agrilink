package com.agrilink.connaissance.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.auth.entity.Administrateur;
import com.agrilink.auth.repository.AdministrateurRepository;
import com.agrilink.connaissance.dto.ContenuGestionResponse;
import com.agrilink.connaissance.dto.HistoriqueContenuResponse;
import com.agrilink.connaissance.entity.Contenu;
import com.agrilink.connaissance.entity.Moderation;
import com.agrilink.connaissance.enums.DecisionModeration;
import com.agrilink.connaissance.enums.StatutContenu;
import com.agrilink.connaissance.enums.TypeContenu;
import com.agrilink.connaissance.repository.ContenuRepository;
import com.agrilink.connaissance.repository.ModerationRepository;
import com.agrilink.diagnostic.service.AccesDemandeService;
import com.agrilink.notification.service.NotificationService;

/**
 * Modération par l'administrateur : approuver, refuser, demander une modification, archiver.
 * Chaque décision est enregistrée (MODERATION) et chaque changement de statut est
 * historisé (RG11) par ContenuWorkflowService.
 */
@Service
public class ModerationService {

    private final ContenuRepository contenuRepository;
    private final ModerationRepository moderationRepository;
    private final AdministrateurRepository administrateurRepository;
    private final ContenuWorkflowService workflowService;
    private final AccesDemandeService accesDemandeService;
    private final NotificationService notificationService;

    public ModerationService(ContenuRepository contenuRepository,
            ModerationRepository moderationRepository,
            AdministrateurRepository administrateurRepository,
            ContenuWorkflowService workflowService,
            AccesDemandeService accesDemandeService,
            NotificationService notificationService) {
        this.contenuRepository = contenuRepository;
        this.moderationRepository = moderationRepository;
        this.administrateurRepository = administrateurRepository;
        this.workflowService = workflowService;
        this.accesDemandeService = accesDemandeService;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<ContenuGestionResponse> lister(StatutContenu statut) {
        List<Contenu> contenus = (statut == null)
                ? contenuRepository.findAllByOrderByDateCreationDesc()
                : contenuRepository.findByStatutOrderByDateCreationDesc(statut);
        return contenus.stream().map(ContenuGestionResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ContenuGestionResponse consulter(Long idContenu) {
        return ContenuGestionResponse.from(charger(idContenu));
    }

    @Transactional(readOnly = true)
    public List<HistoriqueContenuResponse> historique(Long idContenu) {
        charger(idContenu);
        return workflowService.historique(idContenu);
    }

    @Transactional
    public ContenuGestionResponse approuver(Long idContenu, String emailAdmin, String motif) {

        Contenu contenu = charger(idContenu);

        // RG16 / RG17 : un problème résolu n'est publié qu'avec le consentement de l'agriculteur.
        if (contenu.getType() == TypeContenu.PROBLEME_RESOLU
                && (contenu.getConsentement() == null || !contenu.getConsentement().isAccepte())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Publication impossible : pas de consentement de l'agriculteur.");
        }

        Administrateur admin = administrateur(emailAdmin);
        workflowService.changer(contenu, StatutContenu.PUBLISHED, admin, motif);
        enregistrerDecision(contenu, admin, DecisionModeration.APPROUVE, motif);

        notificationService.notifier(contenu.getAuteur().getIdUtilisateur(), "VALIDATION",
                "Votre contenu « " + contenu.getTitre() + " » a été publié.");

        return ContenuGestionResponse.from(contenu);
    }

    @Transactional
    public ContenuGestionResponse refuser(Long idContenu, String emailAdmin, String motif) {

        Contenu contenu = charger(idContenu);
        Administrateur admin = administrateur(emailAdmin);

        workflowService.changer(contenu, StatutContenu.REJECTED, admin, motif);
        enregistrerDecision(contenu, admin, DecisionModeration.REFUSE, motif);

        notificationService.notifier(contenu.getAuteur().getIdUtilisateur(), "REFUS",
                "Votre contenu « " + contenu.getTitre() + " » a été refusé : " + motif);

        return ContenuGestionResponse.from(contenu);
    }

    /** Le contenu retourne à l'expert (brouillon) pour correction. */
    @Transactional
    public ContenuGestionResponse demanderModification(Long idContenu, String emailAdmin, String motif) {

        Contenu contenu = charger(idContenu);
        Administrateur admin = administrateur(emailAdmin);

        workflowService.changer(contenu, StatutContenu.DRAFT, admin, motif);
        enregistrerDecision(contenu, admin, DecisionModeration.MODIFICATION_DEMANDEE, motif);

        notificationService.notifier(contenu.getAuteur().getIdUtilisateur(), "DEMANDE_INFO",
                "Des modifications sont demandées pour « " + contenu.getTitre() + " » : " + motif);

        return ContenuGestionResponse.from(contenu);
    }

    @Transactional
    public ContenuGestionResponse archiver(Long idContenu, String emailAdmin, String motif) {

        Contenu contenu = charger(idContenu);
        Administrateur admin = administrateur(emailAdmin);

        workflowService.changer(contenu, StatutContenu.ARCHIVED, admin, motif);
        enregistrerDecision(contenu, admin, DecisionModeration.ARCHIVE, motif);

        notificationService.notifier(contenu.getAuteur().getIdUtilisateur(), "REFUS",
                "Votre contenu « " + contenu.getTitre() + " » a été archivé"
                        + (motif == null || motif.isBlank() ? "." : " : " + motif));

        return ContenuGestionResponse.from(contenu);
    }

    // ---------------------------------------------------------------------

    private void enregistrerDecision(Contenu contenu, Administrateur admin, DecisionModeration decision,
            String motif) {
        Moderation moderation = new Moderation();
        moderation.setContenu(contenu);
        moderation.setModerateur(admin);
        moderation.setDecision(decision);
        moderation.setMotif(motif);
        moderationRepository.save(moderation);
    }

    private Contenu charger(Long idContenu) {
        return contenuRepository.findById(idContenu)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contenu introuvable."));
    }

    private Administrateur administrateur(String email) {
        return administrateurRepository.findById(accesDemandeService.idPersonne(email))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Réservé aux administrateurs."));
    }
}
