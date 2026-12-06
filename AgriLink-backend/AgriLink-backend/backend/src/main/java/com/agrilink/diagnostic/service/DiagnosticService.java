
package com.agrilink.diagnostic.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.affectation.entity.Affectation;
import com.agrilink.affectation.entity.DecisionAffectation;
import com.agrilink.affectation.repository.AffectationRepository;
import com.agrilink.demande.entity.DemandeConsultation;
import com.agrilink.demande.enums.StatutDemande;
import com.agrilink.demande.service.DemandeStatutService;
import com.agrilink.diagnostic.dto.EchangeResponse;
import com.agrilink.diagnostic.dto.RecommandationResponse;
import com.agrilink.diagnostic.dto.StatutDemandeResponse;
import com.agrilink.diagnostic.entity.DossierDiagnostic;
import com.agrilink.diagnostic.entity.Echange;
import com.agrilink.diagnostic.entity.Recommandation;
import com.agrilink.diagnostic.repository.EchangeRepository;
import com.agrilink.diagnostic.repository.RecommandationRepository;
import com.agrilink.notification.service.NotificationService;
import com.agrilink.piecejointe.entity.PieceJointe;
import com.agrilink.piecejointe.service.PieceJointeService;

@Service
public class DiagnosticService {

    private final AccesDemandeService accesDemandeService;
    private final DossierService dossierService;
    private final AffectationRepository affectationRepository;
    private final EchangeRepository echangeRepository;
    private final RecommandationRepository recommandationRepository;
    private final DemandeStatutService demandeStatutService;
    private final NotificationService notificationService;
    private final PieceJointeService pieceJointeService;

    public DiagnosticService(
            AccesDemandeService accesDemandeService,
            DossierService dossierService,
            AffectationRepository affectationRepository,
            EchangeRepository echangeRepository,
            RecommandationRepository recommandationRepository,
            DemandeStatutService demandeStatutService,
            NotificationService notificationService,
            PieceJointeService pieceJointeService) {

        this.accesDemandeService = accesDemandeService;
        this.dossierService = dossierService;
        this.affectationRepository = affectationRepository;
        this.echangeRepository = echangeRepository;
        this.recommandationRepository = recommandationRepository;
        this.demandeStatutService = demandeStatutService;
        this.notificationService = notificationService;
        this.pieceJointeService = pieceJointeService;
    }

    // Expert : démarrer l'analyse.
    @Transactional
    public StatutDemandeResponse demarrerAnalyse(Long idDemande, String emailExpert) {

        DemandeConsultation demande =
                accesDemandeService.autoriserExpertAffecte(idDemande, emailExpert);

        exigerStatut(demande, StatutDemande.ASSIGNED,
                "L'analyse ne peut démarrer que sur une demande ASSIGNED.");

        demandeStatutService.changer(
                idDemande,
                StatutDemande.IN_ANALYSIS,
                accesDemandeService.idPersonne(emailExpert));

        return new StatutDemandeResponse(idDemande, demande.getStatut());
    }

    // Expert : envoyer un message sans fichier.
    @Transactional
    public EchangeResponse demanderInformation(
            Long idDemande, String emailExpert, String message) {

        return creerEchangeExpert(idDemande, emailExpert, message, null);
    }

    // Expert : envoyer un message avec des images.
    @Transactional
    public EchangeResponse demanderInformationAvecFichiers(
            Long idDemande,
            String emailExpert,
            String message,
            List<MultipartFile> fichiers) {

        return creerEchangeExpert(idDemande, emailExpert, message, fichiers);
    }

    private EchangeResponse creerEchangeExpert(
            Long idDemande,
            String emailExpert,
            String message,
            List<MultipartFile> fichiers) {

        DemandeConsultation demande =
                accesDemandeService.autoriserExpertAffecte(idDemande, emailExpert);

        exigerStatut(demande, StatutDemande.IN_ANALYSIS,
                "Vous pouvez poser une question seulement pendant l'analyse.");

        Affectation affectation = affectationConfirmee(idDemande);
        DossierDiagnostic dossier = dossierService.obtenirOuCreer(demande);

        Echange echange = new Echange();
        echange.setDossier(dossier);
        echange.setAuteur(affectation.getExpert());
        echange.setMessage(message.trim());

        echangeRepository.save(echange);

        ajouterFichiers(echange, demande, fichiers);
        echangeRepository.save(echange);

        demandeStatutService.changer(
                idDemande,
                StatutDemande.WAITING_FOR_FARMER,
                affectation.getExpert().getIdUtilisateur());

        notificationService.notifier(
                demande.getAgriculteur().getIdUtilisateur(),
                "DEMANDE_INFO",
                "L'expert demande une information complémentaire pour votre demande #"
                        + idDemande + ".");

        return EchangeResponse.from(
                echange, demande.getAgriculteur().getIdUtilisateur());
    }

    // Agriculteur : répondre sans fichier.
    @Transactional
    public EchangeResponse repondre(
            Long idDemande, String emailAgriculteur, String message) {

        return creerReponseAgriculteur(
                idDemande, emailAgriculteur, message, null);
    }

    // Agriculteur : répondre avec des images.
    @Transactional
    public EchangeResponse repondreAvecFichiers(
            Long idDemande,
            String emailAgriculteur,
            String message,
            List<MultipartFile> fichiers) {

        return creerReponseAgriculteur(
                idDemande, emailAgriculteur, message, fichiers);
    }

    private EchangeResponse creerReponseAgriculteur(
            Long idDemande,
            String emailAgriculteur,
            String message,
            List<MultipartFile> fichiers) {

        DemandeConsultation demande =
                accesDemandeService.autoriserAgriculteurProprietaire(
                        idDemande, emailAgriculteur);

        exigerStatut(demande, StatutDemande.WAITING_FOR_FARMER,
                "L'expert n'attend pas de réponse sur cette demande.");

        Affectation affectation = affectationConfirmee(idDemande);
        DossierDiagnostic dossier = dossierService.obtenirOuCreer(demande);

        Echange echange = new Echange();
        echange.setDossier(dossier);
        echange.setAuteur(demande.getAgriculteur());
        echange.setMessage(message.trim());

        echangeRepository.save(echange);

        ajouterFichiers(echange, demande, fichiers);
        echangeRepository.save(echange);

        Long idAgriculteur = demande.getAgriculteur().getIdUtilisateur();

        demandeStatutService.changer(
                idDemande, StatutDemande.IN_ANALYSIS, idAgriculteur);

        notificationService.notifier(
                affectation.getExpert().getIdUtilisateur(),
                "DEMANDE_INFO",
                "L'agriculteur a répondu sur la demande #" + idDemande + ".");

        return EchangeResponse.from(echange, idAgriculteur);
    }

    // Associer les fichiers à l'échange.
    private void ajouterFichiers(
            Echange echange,
            DemandeConsultation demande,
            List<MultipartFile> fichiers) {

        if (fichiers == null || fichiers.isEmpty()) {
            return;
        }

        for (MultipartFile fichier : fichiers) {
            if (fichier != null && !fichier.isEmpty()) {
                PieceJointe piece =
                        pieceJointeService.ajouterPourEchange(demande, fichier);

                echange.ajouterPieceJointe(piece);
            }
        }
    }

    // Expert : ajouter une recommandation.
    @Transactional
    public RecommandationResponse ajouterRecommandation(
            Long idDemande, String emailExpert, String contenu) {

        DemandeConsultation demande =
                accesDemandeService.autoriserExpertAffecte(idDemande, emailExpert);

        exigerStatut(demande, StatutDemande.IN_ANALYSIS,
                "Une recommandation se transmet pendant l'analyse.");

        Affectation affectation = affectationConfirmee(idDemande);
        DossierDiagnostic dossier = dossierService.obtenirOuCreer(demande);

        Recommandation recommandation = new Recommandation();
        recommandation.setDossier(dossier);
        recommandation.setExpert(affectation.getExpert());
        recommandation.setContenu(contenu.trim());

        recommandationRepository.save(recommandation);

        demandeStatutService.changer(
                idDemande,
                StatutDemande.ADVICE_PROVIDED,
                affectation.getExpert().getIdUtilisateur());

        notificationService.notifier(
                demande.getAgriculteur().getIdUtilisateur(),
                "RECOMMANDATION",
                "Une recommandation est disponible pour votre demande #"
                        + idDemande + ".");

        return RecommandationResponse.from(recommandation);
    }

    // Lister les échanges.
    @Transactional(readOnly = true)
    public List<EchangeResponse> listerEchanges(
            Long idDemande, String email, String role) {

        DemandeConsultation demande =
                accesDemandeService.autoriserLecture(idDemande, email, role);

        Long idAgriculteur = demande.getAgriculteur().getIdUtilisateur();

        return echangeRepository
                .findByDossierDemandeIdDemandeOrderByDateEnvoiAscIdEchangeAsc(idDemande)
                .stream()
                .map(e -> EchangeResponse.from(e, idAgriculteur))
                .toList();
    }

    // Lister les recommandations.
    @Transactional(readOnly = true)
    public List<RecommandationResponse> listerRecommandations(
            Long idDemande, String email, String role) {

        accesDemandeService.autoriserLecture(idDemande, email, role);

        return recommandationRepository
                .findByDossierDemandeIdDemandeOrderByDateEnvoiAscIdRecommandationAsc(idDemande)
                .stream()
                .map(RecommandationResponse::from)
                .toList();
    }

    private void exigerStatut(
            DemandeConsultation demande,
            StatutDemande attendu,
            String message) {

        if (demande.getStatut() != attendu) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    message + " (statut actuel : " + demande.getStatut() + ")");
        }
    }

    private Affectation affectationConfirmee(Long idDemande) {

        return affectationRepository
                .findFirstByDemandeIdDemandeAndDecision(
                        idDemande, DecisionAffectation.CONFIRMEE)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Aucun expert n'a confirmé cette demande."));
    }
}
