package com.agrilink.connaissance.service;

import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.admin.service.AlerteAdminService;
import com.agrilink.affectation.service.ExpertSelectionService;
import com.agrilink.auth.entity.ExpertAgricole;
import com.agrilink.auth.repository.ExpertAgricoleRepository;
import com.agrilink.connaissance.dto.ContenuGestionResponse;
import com.agrilink.connaissance.dto.ContenuRequest;
import com.agrilink.connaissance.dto.ProblemeResoluRequest;
import com.agrilink.connaissance.entity.Categorie;
import com.agrilink.connaissance.entity.ConsentementPartage;
import com.agrilink.connaissance.entity.Contenu;
import com.agrilink.connaissance.enums.StatutContenu;
import com.agrilink.connaissance.enums.TypeContenu;
import com.agrilink.connaissance.repository.CategorieRepository;
import com.agrilink.connaissance.repository.ConsentementPartageRepository;
import com.agrilink.connaissance.repository.ContenuRepository;
import com.agrilink.demande.entity.DemandeConsultation;
import com.agrilink.demande.enums.StatutDemande;
import com.agrilink.diagnostic.entity.DossierDiagnostic;
import com.agrilink.diagnostic.entity.Recommandation;
import com.agrilink.diagnostic.repository.DossierDiagnosticRepository;
import com.agrilink.diagnostic.repository.RecommandationRepository;
import com.agrilink.diagnostic.service.AccesDemandeService;

/**
 * Espace expert de la bibliothèque : rédiger, modifier, soumettre, retirer ses contenus,
 * et proposer un problème résolu.
 *
 * RG1/RG12 : un expert non validé ne publie rien.
 * RG9      : un expert ne modifie / supprime que SES contenus.
 * RG16-18  : problème résolu = consentement + validation admin + aucune donnée personnelle.
 */
@Service
public class ConnaissanceService {

    private static final Pattern EMAIL = Pattern.compile("[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+");
    private static final Pattern TELEPHONE =
            Pattern.compile("(?:\\+?212|0)[\\s.-]?[5-7](?:[\\s.-]?\\d{2}){4}");

    private static final Set<StatutDemande> DEMANDE_TERMINEE_AVEC_CONSEIL =
            EnumSet.of(StatutDemande.ADVICE_PROVIDED, StatutDemande.CLOSED);

    private final ContenuRepository contenuRepository;
    private final CategorieRepository categorieRepository;
    private final ExpertAgricoleRepository expertRepository;
    private final ConsentementPartageRepository consentementRepository;
    private final DossierDiagnosticRepository dossierRepository;
    private final RecommandationRepository recommandationRepository;
    private final ContenuWorkflowService workflowService;
    private final AlerteAdminService alerteAdminService;
    private final ExpertSelectionService expertSelectionService;
    private final AccesDemandeService accesDemandeService;

    public ConnaissanceService(ContenuRepository contenuRepository,
            CategorieRepository categorieRepository,
            ExpertAgricoleRepository expertRepository,
            ConsentementPartageRepository consentementRepository,
            DossierDiagnosticRepository dossierRepository,
            RecommandationRepository recommandationRepository,
            ContenuWorkflowService workflowService,
            AlerteAdminService alerteAdminService,
            ExpertSelectionService expertSelectionService,
            AccesDemandeService accesDemandeService) {
        this.contenuRepository = contenuRepository;
        this.categorieRepository = categorieRepository;
        this.expertRepository = expertRepository;
        this.consentementRepository = consentementRepository;
        this.dossierRepository = dossierRepository;
        this.recommandationRepository = recommandationRepository;
        this.workflowService = workflowService;
        this.alerteAdminService = alerteAdminService;
        this.expertSelectionService = expertSelectionService;
        this.accesDemandeService = accesDemandeService;
    }

    // =====================================================================
    // Contenus classiques (article, guide, alerte, recommandation)
    // =====================================================================

    @Transactional
    public ContenuGestionResponse creer(String emailExpert, ContenuRequest request) {

        ExpertAgricole expert = expertValide(emailExpert);

        if (request.type() == TypeContenu.PROBLEME_RESOLU) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Un problème résolu se crée depuis une consultation terminée (avec le consentement de l'agriculteur).");
        }

        Contenu contenu = new Contenu();
        contenu.setTitre(request.titre().trim());
        contenu.setCorps(request.corps().trim());
        contenu.setType(request.type());
        contenu.setCategorie(categorie(request.categorieId()));
        contenu.setAuteur(expert);
        contenuRepository.save(contenu);

        workflowService.enregistrerCreation(contenu, expert);

        return ContenuGestionResponse.from(contenu);
    }

    @Transactional
    public ContenuGestionResponse modifier(Long idContenu, String emailExpert, ContenuRequest request) {

        ExpertAgricole expert = expertValide(emailExpert);
        Contenu contenu = chargerDeLAuteur(idContenu, emailExpert);

        if (contenu.getStatut() == StatutContenu.PENDING_REVIEW || contenu.getStatut() == StatutContenu.ARCHIVED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ce contenu ne peut pas être modifié (statut : " + contenu.getStatut() + ").");
        }

        if (request.type() == TypeContenu.PROBLEME_RESOLU && contenu.getType() != TypeContenu.PROBLEME_RESOLU) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Le type PROBLEME_RESOLU est réservé au parcours dédié.");
        }

        contenu.setTitre(request.titre().trim());
        contenu.setCorps(request.corps().trim());
        contenu.setCategorie(categorie(request.categorieId()));
        // Le type d'un problème résolu ne change jamais.
        if (contenu.getType() != TypeContenu.PROBLEME_RESOLU) {
            contenu.setType(request.type());
        }
        contenuRepository.save(contenu);

        if (contenu.getStatut() == StatutContenu.PUBLISHED) {
            // Une nouvelle version doit être revalidée : le contenu quitte la bibliothèque publique (RG10).
            workflowService.changer(contenu, StatutContenu.PENDING_REVIEW, expert,
                    "Modification d'un contenu publié : nouvelle validation requise");
            alerterNouveauContenu(contenu);
        } else if (contenu.getStatut() == StatutContenu.REJECTED) {
            workflowService.changer(contenu, StatutContenu.DRAFT, expert, "Reprise après refus");
        }

        return ContenuGestionResponse.from(contenu);
    }

    /** « Supprimer » = retirer de la publication (ARCHIVED) : l'historique est conservé. */
    @Transactional
    public void supprimer(Long idContenu, String emailExpert) {

        ExpertAgricole expert = expertValide(emailExpert);
        Contenu contenu = chargerDeLAuteur(idContenu, emailExpert);

        workflowService.changer(contenu, StatutContenu.ARCHIVED, expert, "Retiré par son auteur");
    }

    @Transactional
    public ContenuGestionResponse soumettre(Long idContenu, String emailExpert) {

        ExpertAgricole expert = expertValide(emailExpert);
        Contenu contenu = chargerDeLAuteur(idContenu, emailExpert);

        if (contenu.getStatut() != StatutContenu.DRAFT) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Seul un brouillon peut être soumis (statut : " + contenu.getStatut() + ").");
        }

        workflowService.changer(contenu, StatutContenu.PENDING_REVIEW, expert, null);
        alerterNouveauContenu(contenu);

        return ContenuGestionResponse.from(contenu);
    }

    @Transactional(readOnly = true)
    public List<ContenuGestionResponse> mesContenus(String emailExpert) {
        Long idExpert = accesDemandeService.idPersonne(emailExpert);
        return contenuRepository.findByAuteurIdUtilisateurOrderByDateCreationDesc(idExpert).stream()
                .map(ContenuGestionResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ContenuGestionResponse monContenu(Long idContenu, String emailExpert) {
        return ContenuGestionResponse.from(chargerDeLAuteur(idContenu, emailExpert));
    }

    // =====================================================================
    // Problème résolu (RG16, RG17, RG18)
    // =====================================================================

    @Transactional
    public ContenuGestionResponse proposerProblemeResolu(String emailExpert, ProblemeResoluRequest request) {

        ExpertAgricole expert = expertValide(emailExpert);

        // L'expert doit avoir traité cette demande (affectation confirmée).
        DemandeConsultation demande =
                accesDemandeService.autoriserExpertAffecte(request.demandeId(), emailExpert);

        if (!DEMANDE_TERMINEE_AVEC_CONSEIL.contains(demande.getStatut())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "La consultation n'est pas terminée (statut : " + demande.getStatut() + ").");
        }

        // RG16 : consentement explicite de l'agriculteur.
        ConsentementPartage consentement = consentementRepository.findByDemandeIdDemande(demande.getIdDemande())
                .filter(ConsentementPartage::isAccepte)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "L'agriculteur n'a pas donné son accord pour partager ce problème."));

        if (contenuRepository.existsByDemandeOrigineIdDemande(demande.getIdDemande())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Un problème résolu existe déjà pour cette demande.");
        }

        Contenu contenu = new Contenu();
        contenu.setTitre(request.titre().trim());
        contenu.setCorps(genererFiche(demande));
        contenu.setType(TypeContenu.PROBLEME_RESOLU);
        contenu.setCategorie(categorie(request.categorieId()));
        contenu.setAuteur(expert);
        contenu.setDemandeOrigine(demande);
        contenu.setConsentement(consentement);
        contenuRepository.save(contenu);

        // Brouillon : l'expert relit/complète la fiche, puis la soumet à l'administrateur (RG17).
        workflowService.enregistrerCreation(contenu, expert);

        return ContenuGestionResponse.from(contenu);
    }

    /**
     * RG18 : on ne reprend QUE le contenu technique (culture, problème, analyse, solution).
     * Ni nom, ni exploitation, ni localisation. Les emails et téléphones éventuellement
     * saisis dans le texte libre sont masqués ; l'expert puis l'administrateur relisent.
     */
    private String genererFiche(DemandeConsultation demande) {

        Optional<DossierDiagnostic> dossier = dossierRepository.findByDemandeIdDemande(demande.getIdDemande());
        List<Recommandation> recommandations = recommandationRepository
                .findByDossierDemandeIdDemandeOrderByDateEnvoiAscIdRecommandationAsc(demande.getIdDemande());

        StringBuilder fiche = new StringBuilder();
        fiche.append("Culture : ").append(masquerDonneesPersonnelles(demande.getCulture())).append("\n\n");
        fiche.append("Problème rencontré : ").append(masquerDonneesPersonnelles(demande.getTypeProbleme()))
                .append("\n\n");
        fiche.append("Symptômes observés : ").append(masquerDonneesPersonnelles(demande.getDescription()))
                .append("\n\n");

        String analyse = dossier.map(DossierDiagnostic::getSynthese).orElse(null);
        if (analyse != null && !analyse.isBlank()) {
            fiche.append("Analyse de l'expert : ").append(masquerDonneesPersonnelles(analyse)).append("\n\n");
        }

        fiche.append("Solution et recommandations :");
        for (Recommandation r : recommandations) {
            fiche.append("\n- ").append(masquerDonneesPersonnelles(r.getContenu()));
        }

        return fiche.toString();
    }

    // Visible pour les tests.
    static String masquerDonneesPersonnelles(String texte) {
        if (texte == null) {
            return "";
        }
        String sansEmail = EMAIL.matcher(texte).replaceAll("[email masqué]");
        return TELEPHONE.matcher(sansEmail).replaceAll("[numéro masqué]");
    }

    // =====================================================================
    // Méthodes privées
    // =====================================================================

    // RG1 / RG12 : seul un expert validé et actif rédige ou soumet.
    private ExpertAgricole expertValide(String email) {
        Long id = accesDemandeService.idPersonne(email);
        ExpertAgricole expert = expertRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Réservé aux experts."));

        if (!expertSelectionService.estValideEtActif(expert)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Votre compte expert doit être validé par l'administrateur pour publier.");
        }
        return expert;
    }

    // RG9 : l'expert ne touche qu'à ses propres contenus.
    private Contenu chargerDeLAuteur(Long idContenu, String emailExpert) {
        Contenu contenu = contenuRepository.findById(idContenu)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contenu introuvable."));

        if (!contenu.getAuteur().getEmail().equalsIgnoreCase(emailExpert)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Ce contenu ne vous appartient pas.");
        }
        return contenu;
    }

    private Categorie categorie(Long id) {
        return categorieRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Catégorie introuvable."));
    }

    private void alerterNouveauContenu(Contenu contenu) {
        alerteAdminService.alerterAdmins("VALIDATION",
                "Un contenu attend votre validation : « " + contenu.getTitre() + " » (#"
                        + contenu.getIdContenu() + ").");
    }
}
