package com.agrilink.connaissance;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.admin.service.AlerteAdminService;
import com.agrilink.affectation.service.ExpertSelectionService;
import com.agrilink.auth.entity.ExpertAgricole;
import com.agrilink.auth.repository.ExpertAgricoleRepository;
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
import com.agrilink.connaissance.service.ConnaissanceService;
import com.agrilink.connaissance.service.ContenuWorkflowService;
import com.agrilink.demande.entity.DemandeConsultation;
import com.agrilink.demande.enums.StatutDemande;
import com.agrilink.diagnostic.repository.DossierDiagnosticRepository;
import com.agrilink.diagnostic.repository.RecommandationRepository;
import com.agrilink.diagnostic.service.AccesDemandeService;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ConnaissanceServiceTest {

    @Mock ContenuRepository contenuRepository;
    @Mock CategorieRepository categorieRepository;
    @Mock ExpertAgricoleRepository expertRepository;
    @Mock ConsentementPartageRepository consentementRepository;
    @Mock DossierDiagnosticRepository dossierRepository;
    @Mock RecommandationRepository recommandationRepository;
    @Mock ContenuWorkflowService workflowService;
    @Mock AlerteAdminService alerteAdminService;
    @Mock ExpertSelectionService expertSelectionService;
    @Mock AccesDemandeService accesDemandeService;

    @InjectMocks ConnaissanceService service;

    private ExpertAgricole auteur;
    private ExpertAgricole autreExpert;

    @BeforeEach
    void preparer() {
        auteur = expert(1L, "auteur@agrilink.ma");
        autreExpert = expert(2L, "autre@agrilink.ma");

        when(accesDemandeService.idPersonne("auteur@agrilink.ma")).thenReturn(1L);
        when(accesDemandeService.idPersonne("autre@agrilink.ma")).thenReturn(2L);
        when(expertRepository.findById(1L)).thenReturn(Optional.of(auteur));
        when(expertRepository.findById(2L)).thenReturn(Optional.of(autreExpert));
        when(expertSelectionService.estValideEtActif(any())).thenReturn(true);
        when(categorieRepository.findById(1L)).thenReturn(Optional.of(new Categorie("Irrigation")));
    }

    private ExpertAgricole expert(long id, String email) {
        ExpertAgricole e = new ExpertAgricole();
        e.setIdUtilisateur(id);
        e.setEmail(email);
        return e;
    }

    private int statut(Runnable action) {
        return assertThrows(ResponseStatusException.class, action::run).getStatusCode().value();
    }

    private Contenu contenuDe(ExpertAgricole expert, StatutContenu statut) {
        Contenu c = new Contenu();
        c.setAuteur(expert);
        c.setStatut(statut);
        c.setType(TypeContenu.ARTICLE);
        c.setCategorie(new Categorie("Irrigation"));
        when(contenuRepository.findById(5L)).thenReturn(Optional.of(c));
        return c;
    }

    @Test
    void unExpertNeModifiePasLaPublicationDUnAutre_RG9() {
        contenuDe(auteur, StatutContenu.DRAFT);
        ContenuRequest requete = new ContenuRequest("Titre", "Texte", TypeContenu.ARTICLE, 1L);

        assertEquals(403, statut(() -> service.modifier(5L, "autre@agrilink.ma", requete)));
        verify(contenuRepository, never()).save(any());
    }

    @Test
    void unExpertNeSupprimePasLaPublicationDUnAutre_RG9() {
        contenuDe(auteur, StatutContenu.DRAFT);

        assertEquals(403, statut(() -> service.supprimer(5L, "autre@agrilink.ma")));
        verify(workflowService, never()).changer(any(), any(), any(), any());
    }

    @Test
    void unExpertNonValideNePublieRien_RG12() {
        when(expertSelectionService.estValideEtActif(auteur)).thenReturn(false);
        ContenuRequest requete = new ContenuRequest("Titre", "Texte", TypeContenu.ARTICLE, 1L);

        assertEquals(403, statut(() -> service.creer("auteur@agrilink.ma", requete)));
        verify(contenuRepository, never()).save(any());
    }

    @Test
    void modifierUnContenuPublieDemandeUneNouvelleValidation() {
        Contenu c = contenuDe(auteur, StatutContenu.PUBLISHED);
        ContenuRequest requete = new ContenuRequest("Nouveau titre", "Nouveau texte", TypeContenu.GUIDE, 1L);

        service.modifier(5L, "auteur@agrilink.ma", requete);

        verify(workflowService).changer(eq(c), eq(StatutContenu.PENDING_REVIEW), eq(auteur), anyString());
        verify(alerteAdminService).alerterAdmins(eq("VALIDATION"), anyString());
    }

    @Test
    void onNePeutPasModifierUnContenuEnCoursDeValidation() {
        contenuDe(auteur, StatutContenu.PENDING_REVIEW);
        ContenuRequest requete = new ContenuRequest("Titre", "Texte", TypeContenu.ARTICLE, 1L);

        assertEquals(409, statut(() -> service.modifier(5L, "auteur@agrilink.ma", requete)));
    }

    @Test
    void soumettreUnBrouillonPrevientLAdmin() {
        Contenu c = contenuDe(auteur, StatutContenu.DRAFT);

        service.soumettre(5L, "auteur@agrilink.ma");

        verify(workflowService).changer(c, StatutContenu.PENDING_REVIEW, auteur, null);
        verify(alerteAdminService).alerterAdmins(eq("VALIDATION"), anyString());
    }

    @Test
    void lExpertNeCreePasUnProblemeResoluParLaVoieClassique() {
        ContenuRequest requete = new ContenuRequest("Titre", "Texte", TypeContenu.PROBLEME_RESOLU, 1L);

        assertEquals(400, statut(() -> service.creer("auteur@agrilink.ma", requete)));
    }

    // ----- Problème résolu : RG16 -----

    private DemandeConsultation demandeTerminee() {
        DemandeConsultation d = new DemandeConsultation();
        d.setIdDemande(7L);
        d.setStatut(StatutDemande.ADVICE_PROVIDED);
        when(accesDemandeService.autoriserExpertAffecte(7L, "auteur@agrilink.ma")).thenReturn(d);
        return d;
    }

    @Test
    void sansConsentementPasDeProblemeResolu_RG16() {
        demandeTerminee();
        when(consentementRepository.findByDemandeIdDemande(7L)).thenReturn(Optional.empty());

        assertEquals(403, statut(() -> service.proposerProblemeResolu("auteur@agrilink.ma",
                new ProblemeResoluRequest(7L, "Titre", 1L))));
        verify(contenuRepository, never()).save(any());
    }

    @Test
    void unConsentementRefuseBloqueLaPublication_RG16() {
        demandeTerminee();
        ConsentementPartage refus = new ConsentementPartage();
        refus.setAccepte(false);
        when(consentementRepository.findByDemandeIdDemande(7L)).thenReturn(Optional.of(refus));

        assertEquals(403, statut(() -> service.proposerProblemeResolu("auteur@agrilink.ma",
                new ProblemeResoluRequest(7L, "Titre", 1L))));
    }

    @Test
    void unProblemeResoluNeSePrepareQueSurUneConsultationTerminee() {
        DemandeConsultation d = demandeTerminee();
        d.setStatut(StatutDemande.IN_ANALYSIS);

        assertEquals(409, statut(() -> service.proposerProblemeResolu("auteur@agrilink.ma",
                new ProblemeResoluRequest(7L, "Titre", 1L))));
    }

    @Test
    void avecConsentementLeContenuEstUnBrouillonSansDonneesPersonnelles_RG18() {
        DemandeConsultation d = demandeTerminee();
        d.setCulture("Olivier");
        d.setTypeProbleme("Maladie");
        d.setDescription("Feuilles jaunes, appelez-moi au 0612345678 ou ali@mail.com");
        ConsentementPartage accord = new ConsentementPartage();
        accord.setAccepte(true);
        when(consentementRepository.findByDemandeIdDemande(7L)).thenReturn(Optional.of(accord));
        when(contenuRepository.existsByDemandeOrigineIdDemande(7L)).thenReturn(false);
        when(dossierRepository.findByDemandeIdDemande(7L)).thenReturn(Optional.empty());
        when(recommandationRepository
                .findByDossierDemandeIdDemandeOrderByDateEnvoiAscIdRecommandationAsc(7L))
                .thenReturn(java.util.List.of());

        var reponse = service.proposerProblemeResolu("auteur@agrilink.ma",
                new ProblemeResoluRequest(7L, "Olivier : feuilles jaunes", 1L));

        assertEquals(TypeContenu.PROBLEME_RESOLU, reponse.type());
        assertEquals(StatutContenu.DRAFT, reponse.statut());
        assertFalse(reponse.corps().contains("0612345678"));
        assertFalse(reponse.corps().contains("ali@mail.com"));
        assertTrue(reponse.corps().contains("Olivier"));
    }

    @Test
    void desChampsVidesNeCassentPasLaFiche() {
        DemandeConsultation d = demandeTerminee();
        d.setCulture(null);
        d.setTypeProbleme(null);
        d.setDescription(null);
        ConsentementPartage accord = new ConsentementPartage();
        accord.setAccepte(true);
        when(consentementRepository.findByDemandeIdDemande(7L)).thenReturn(Optional.of(accord));
        when(dossierRepository.findByDemandeIdDemande(7L)).thenReturn(Optional.empty());
        when(recommandationRepository
                .findByDossierDemandeIdDemandeOrderByDateEnvoiAscIdRecommandationAsc(7L))
                .thenReturn(java.util.List.of());

        assertDoesNotThrow(() -> service.proposerProblemeResolu("auteur@agrilink.ma",
                new ProblemeResoluRequest(7L, "Titre", 1L)));
    }
}
