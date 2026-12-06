package com.agrilink.affectation;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.admin.service.AlerteAdminService;
import com.agrilink.affectation.entity.Affectation;
import com.agrilink.affectation.entity.DecisionAffectation;
import com.agrilink.affectation.entity.ModeAffectation;
import com.agrilink.affectation.repository.AffectationRepository;
import com.agrilink.affectation.service.AffectationService;
import com.agrilink.affectation.service.ExpertSelectionService;
import com.agrilink.auth.entity.Agriculteur;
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

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class AffectationServiceTest {

    @Mock AffectationRepository affectationRepository;
    @Mock ExpertSelectionService expertSelectionService;
    @Mock ExpertAgricoleRepository expertRepository;
    @Mock DemandeConsultationRepository demandeRepository;
    @Mock SpecialiteRepository specialiteRepository;
    @Mock PersonneRepository personneRepository;
    @Mock DemandeStatutService demandeStatutService;
    @Mock NotificationService notificationService;
    @Mock AlerteAdminService alerteAdminService;

    @InjectMocks AffectationService service;

    private DemandeConsultation demande;
    private ExpertAgricole expert1;
    private ExpertAgricole expert2;
    private Specialite specialite;

    @BeforeEach
    void preparer() {
        Agriculteur agriculteur = new Agriculteur();
        agriculteur.setIdUtilisateur(100L);

        specialite = new Specialite();

        demande = new DemandeConsultation();
        demande.setIdDemande(10L);
        demande.setAgriculteur(agriculteur);
        demande.setSpecialite(specialite);
        demande.setStatut(StatutDemande.EN_ATTENTE_CONFIRMATION);

        expert1 = expert(1L, "expert1@agrilink.ma");
        expert2 = expert(2L, "expert2@agrilink.ma");

        when(expertSelectionService.estValideEtActif(any())).thenReturn(true);
        when(affectationRepository.findFirstByDemandeIdDemandeAndDecisionInOrderByDateAffectationDescIdAffectationDesc(
                anyLong(), anyCollection())).thenReturn(Optional.empty());
    }

    private ExpertAgricole expert(long id, String email) {
        ExpertAgricole e = new ExpertAgricole();
        e.setIdUtilisateur(id);
        e.setEmail(email);
        return e;
    }

    private Affectation affectationEnAttente(ExpertAgricole expert) {
        Affectation a = new Affectation(demande, expert, LocalDateTime.now(), ModeAffectation.AUTOMATIQUE);
        a.setIdAffectation(50L);
        when(affectationRepository.findById(50L)).thenReturn(Optional.of(a));
        return a;
    }

    @Test
    void unExpertNePeutPasConfirmerLaDemandeDUnAutre() {
        affectationEnAttente(expert1);

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.confirmer(50L, "expert2@agrilink.ma"));

        assertEquals(403, e.getStatusCode().value());
        verify(demandeStatutService, never()).changer(any(), any(), any());
    }

    @Test
    void confirmerPasseLaDemandeEnAssigned_RG13() {
        Affectation a = affectationEnAttente(expert1);

        service.confirmer(50L, "expert1@agrilink.ma");

        assertEquals(DecisionAffectation.CONFIRMEE, a.getDecision());
        assertNotNull(a.getDateReponse());
        verify(demandeStatutService).changer(10L, StatutDemande.ASSIGNED, 1L);
    }

    @Test
    void unExpertNonValideNePeutPasConfirmer_RG1() {
        affectationEnAttente(expert1);
        when(expertSelectionService.estValideEtActif(expert1)).thenReturn(false);

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.confirmer(50L, "expert1@agrilink.ma"));

        assertEquals(403, e.getStatusCode().value());
        verify(demandeStatutService, never()).changer(any(), any(), any());
    }

    @Test
    void onNeConfirmePasDeuxFois() {
        Affectation a = affectationEnAttente(expert1);
        a.setDecision(DecisionAffectation.CONFIRMEE);

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.confirmer(50L, "expert1@agrilink.ma"));

        assertEquals(409, e.getStatusCode().value());
    }

    @Test
    void apresUnRefusLaDemandeVaAUnAutreExpert_RG14() {
        Affectation a = affectationEnAttente(expert1);
        when(affectationRepository.findExpertIdsByDemandeAndDecisionIn(eq(10L), anyCollection()))
                .thenReturn(Set.of(1L));
        when(expertSelectionService.selectionnerExpert(specialite, Set.of(1L))).thenReturn(Optional.of(expert2));

        service.refuser(50L, "expert1@agrilink.ma", "Trop chargé");

        assertEquals(DecisionAffectation.REFUSEE, a.getDecision());
        assertEquals("Trop chargé", a.getMotifRefus());

        // Une nouvelle affectation est créée pour l'autre expert, jamais pour celui qui a refusé.
        ArgumentCaptor<Affectation> captor = ArgumentCaptor.forClass(Affectation.class);
        verify(affectationRepository).save(captor.capture());
        assertEquals(2L, captor.getValue().getExpert().getIdUtilisateur());

        verify(demandeStatutService).changer(10L, StatutDemande.EN_ATTENTE_D_ATTRIBUTION, 1L);
        verify(demandeStatutService).changer(10L, StatutDemande.EN_ATTENTE_CONFIRMATION, null);
        verify(alerteAdminService, never()).alerterAdmins(any(), any());
    }

    @Test
    void sansAutreExpertLaDemandeResteEnAttenteEtAdminAlerte_RG15() {
        Affectation a = affectationEnAttente(expert1);
        when(affectationRepository.findExpertIdsByDemandeAndDecisionIn(eq(10L), anyCollection()))
                .thenReturn(Set.of(1L));
        when(expertSelectionService.selectionnerExpert(specialite, Set.of(1L))).thenReturn(Optional.empty());

        service.refuser(50L, "expert1@agrilink.ma", null);

        assertEquals(DecisionAffectation.REFUSEE, a.getDecision());
        verify(demandeStatutService).changer(10L, StatutDemande.EN_ATTENTE_D_ATTRIBUTION, 1L);
        verify(demandeStatutService, never()).changer(10L, StatutDemande.EN_ATTENTE_CONFIRMATION, null);
        verify(alerteAdminService).alerterAdmins(eq("AFFECTATION"), contains("#10"));
    }

    @Test
    void uneAffectationExpireeEstReorientee() {
        Affectation a = affectationEnAttente(expert1);
        when(affectationRepository.findExpertIdsByDemandeAndDecisionIn(eq(10L), anyCollection()))
                .thenReturn(Set.of(1L));
        when(expertSelectionService.selectionnerExpert(specialite, Set.of(1L))).thenReturn(Optional.of(expert2));

        service.expirer(50L);

        assertEquals(DecisionAffectation.EXPIREE, a.getDecision());
        verify(demandeStatutService).changer(10L, StatutDemande.EN_ATTENTE_CONFIRMATION, null);
    }

    @Test
    void lAdminNePeutPasReaffecterUnExpertQuiAARefuse_RG14() {
        demande.setStatut(StatutDemande.EN_ATTENTE_D_ATTRIBUTION);
        when(demandeRepository.findById(10L)).thenReturn(Optional.of(demande));
        when(expertRepository.findById(1L)).thenReturn(Optional.of(expert1));
        when(affectationRepository.findExpertIdsByDemandeAndDecisionIn(eq(10L), anyCollection()))
                .thenReturn(Set.of(1L));

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.affecterManuellement(10L, 1L, "admin@agrilink.ma"));

        assertEquals(409, e.getStatusCode().value());
        verify(affectationRepository, never()).save(any());
    }

    @Test
    void lAdminNePeutPasAffecterUnExpertNonValide_RG1() {
        demande.setStatut(StatutDemande.EN_ATTENTE_D_ATTRIBUTION);
        when(demandeRepository.findById(10L)).thenReturn(Optional.of(demande));
        when(expertRepository.findById(1L)).thenReturn(Optional.of(expert1));
        when(expertSelectionService.estValideEtActif(expert1)).thenReturn(false);

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.affecterManuellement(10L, 1L, "admin@agrilink.ma"));

        assertEquals(409, e.getStatusCode().value());
    }

    @Test
    void affectationManuelleOkMaisLExpertDoitEncoreConfirmer_RG13() {
        demande.setStatut(StatutDemande.EN_ATTENTE_D_ATTRIBUTION);
        when(demandeRepository.findById(10L)).thenReturn(Optional.of(demande));
        when(expertRepository.findById(2L)).thenReturn(Optional.of(expert2));
        when(affectationRepository.findExpertIdsByDemandeAndDecisionIn(eq(10L), anyCollection()))
                .thenReturn(Set.of());
        com.agrilink.auth.entity.Administrateur admin = new com.agrilink.auth.entity.Administrateur();
        admin.setIdUtilisateur(900L);
        when(personneRepository.findByEmail("admin@agrilink.ma")).thenReturn(Optional.of(admin));

        service.affecterManuellement(10L, 2L, "admin@agrilink.ma");

        ArgumentCaptor<Affectation> captor = ArgumentCaptor.forClass(Affectation.class);
        verify(affectationRepository).save(captor.capture());
        assertEquals(ModeAffectation.MANUELLE, captor.getValue().getMode());
        assertEquals(DecisionAffectation.EN_ATTENTE, captor.getValue().getDecision());
        verify(demandeStatutService).changer(10L, StatutDemande.EN_ATTENTE_CONFIRMATION, 900L);
    }

    @Test
    void sansResultatIaLaDemandeEstMiseEnAttenteEtAdminAlerte_RG15() {
        demande.setStatut(StatutDemande.SUBMITTED);
        when(demandeRepository.findById(10L)).thenReturn(Optional.of(demande));

        service.orienterDemande(10L, null);

        verify(demandeStatutService).changer(10L, StatutDemande.EN_ATTENTE_D_ATTRIBUTION, null);
        verify(alerteAdminService).alerterAdmins(eq("AFFECTATION"), contains("#10"));
        verify(affectationRepository, never()).save(any());
    }

    @Test
    void uneDemandeDejaOrienteeNEstPasTraiteeDeuxFois() {
        demande.setStatut(StatutDemande.EN_ATTENTE_CONFIRMATION);
        when(demandeRepository.findById(10L)).thenReturn(Optional.of(demande));

        service.orienterDemande(10L, null);

        verifyNoInteractions(demandeStatutService, alerteAdminService);
    }
}
