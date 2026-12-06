package com.agrilink.affectation;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.agrilink.affectation.repository.AffectationRepository;
import com.agrilink.affectation.service.ExpertSelectionService;
import com.agrilink.auth.entity.ExpertAgricole;
import com.agrilink.auth.enums.StatutCompte;
import com.agrilink.auth.enums.StatutValidation;
import com.agrilink.auth.repository.ExpertAgricoleRepository;
import com.agrilink.expert.entity.Specialite;

class ExpertSelectionServiceTest {

    private final ExpertAgricoleRepository expertRepository = mock(ExpertAgricoleRepository.class);
    private final AffectationRepository affectationRepository = mock(AffectationRepository.class);
    private final ExpertSelectionService service =
            new ExpertSelectionService(expertRepository, affectationRepository);

    private final Specialite specialite = new Specialite();

    private ExpertAgricole expert(long id, StatutValidation validation, StatutCompte compte, boolean dispo) {
        ExpertAgricole e = new ExpertAgricole();
        e.setIdUtilisateur(id);
        e.setStatutValidation(validation);
        e.setStatutCompte(compte);
        e.setDisponible(dispo);
        return e;
    }

    private void charge(long idExpert, long charge) {
        when(affectationRepository.compterActives(eq(idExpert), anyCollection(), anyCollection()))
                .thenReturn(charge);
    }

    @Test
    void unExpertNonValideNeRecoitJamaisDeDemande_RG1() {
        ExpertAgricole nonValide = expert(1, StatutValidation.EN_ATTENTE, StatutCompte.EN_ATTENTE_VALIDATION, true);
        ExpertAgricole valide = expert(2, StatutValidation.VALIDE, StatutCompte.ACTIF, true);
        when(expertRepository.findBySpecialitesContainingAndDisponibleTrue(specialite))
                .thenReturn(List.of(nonValide, valide));

        Optional<ExpertAgricole> choisi = service.selectionnerExpert(specialite, Set.of());

        assertEquals(2L, choisi.orElseThrow().getIdUtilisateur());
    }

    @Test
    void unCompteSuspenduEstExclu() {
        ExpertAgricole suspendu = expert(1, StatutValidation.VALIDE, StatutCompte.SUSPENDU, true);
        when(expertRepository.findBySpecialitesContainingAndDisponibleTrue(specialite))
                .thenReturn(List.of(suspendu));

        assertTrue(service.selectionnerExpert(specialite, Set.of()).isEmpty());
    }

    @Test
    void onChoisitLExpertAvecLaPlusPetiteCharge_RG4() {
        ExpertAgricole charge3 = expert(1, StatutValidation.VALIDE, StatutCompte.ACTIF, true);
        ExpertAgricole charge1 = expert(2, StatutValidation.VALIDE, StatutCompte.ACTIF, true);
        charge(1, 3);
        charge(2, 1);
        when(expertRepository.findBySpecialitesContainingAndDisponibleTrue(specialite))
                .thenReturn(List.of(charge3, charge1));

        assertEquals(2L, service.selectionnerExpert(specialite, Set.of()).orElseThrow().getIdUtilisateur());
    }

    @Test
    void unExpertAyantRefuseEstExclu_RG14() {
        ExpertAgricole refuse = expert(1, StatutValidation.VALIDE, StatutCompte.ACTIF, true);
        ExpertAgricole autre = expert(2, StatutValidation.VALIDE, StatutCompte.ACTIF, true);
        charge(1, 0);
        charge(2, 5); // plus chargé, mais le seul autorisé
        when(expertRepository.findBySpecialitesContainingAndDisponibleTrue(specialite))
                .thenReturn(List.of(refuse, autre));

        assertEquals(2L, service.selectionnerExpert(specialite, Set.of(1L)).orElseThrow().getIdUtilisateur());
    }

    @Test
    void sansExpertDisponibleLeResultatEstVide_RG15() {
        when(expertRepository.findBySpecialitesContainingAndDisponibleTrue(specialite)).thenReturn(List.of());

        assertTrue(service.selectionnerExpert(specialite, Set.of()).isEmpty());
    }
}
