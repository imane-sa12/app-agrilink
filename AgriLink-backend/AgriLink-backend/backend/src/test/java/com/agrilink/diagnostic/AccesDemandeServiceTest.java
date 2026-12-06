package com.agrilink.diagnostic;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.affectation.entity.DecisionAffectation;
import com.agrilink.affectation.repository.AffectationRepository;
import com.agrilink.auth.entity.Agriculteur;
import com.agrilink.auth.repository.PersonneRepository;
import com.agrilink.demande.entity.DemandeConsultation;
import com.agrilink.demande.repository.DemandeConsultationRepository;
import com.agrilink.diagnostic.service.AccesDemandeService;

/** RG5 : chacun ne voit que ce qui le concerne. */
class AccesDemandeServiceTest {

    private final DemandeConsultationRepository demandeRepository = mock(DemandeConsultationRepository.class);
    private final AffectationRepository affectationRepository = mock(AffectationRepository.class);
    private final PersonneRepository personneRepository = mock(PersonneRepository.class);
    private final AccesDemandeService service =
            new AccesDemandeService(demandeRepository, affectationRepository, personneRepository);

    @BeforeEach
    void preparer() {
        Agriculteur agriculteur = new Agriculteur();
        agriculteur.setEmail("agri@agrilink.ma");
        DemandeConsultation demande = new DemandeConsultation();
        demande.setIdDemande(10L);
        demande.setAgriculteur(agriculteur);
        when(demandeRepository.findById(10L)).thenReturn(Optional.of(demande));
    }

    private int statut(Runnable action) {
        return assertThrows(ResponseStatusException.class, action::run).getStatusCode().value();
    }

    @Test
    void lAgriculteurVoitSaDemande() {
        assertNotNull(service.autoriserLecture(10L, "agri@agrilink.ma", "AGRICULTEUR"));
    }

    @Test
    void unAgriculteurNeVoitPasLaDemandeDUnAutre() {
        assertEquals(403, statut(() -> service.autoriserLecture(10L, "autre@agrilink.ma", "AGRICULTEUR")));
    }

    @Test
    void unExpertSansAffectationConfirmeeNeVoitPasLeDossier() {
        when(affectationRepository.existsByDemandeIdDemandeAndExpertEmailAndDecision(
                10L, "expert@agrilink.ma", DecisionAffectation.CONFIRMEE)).thenReturn(false);

        assertEquals(403, statut(() -> service.autoriserLecture(10L, "expert@agrilink.ma", "EXPERT")));
    }

    @Test
    void unExpertAvecAffectationConfirmeeVoitLeDossier() {
        when(affectationRepository.existsByDemandeIdDemandeAndExpertEmailAndDecision(
                10L, "expert@agrilink.ma", DecisionAffectation.CONFIRMEE)).thenReturn(true);

        assertNotNull(service.autoriserLecture(10L, "expert@agrilink.ma", "EXPERT"));
    }

    @Test
    void lAdminVoitTout() {
        assertNotNull(service.autoriserLecture(10L, "admin@agrilink.ma", "ADMIN"));
    }

    @Test
    void demandeInexistante_404() {
        when(demandeRepository.findById(99L)).thenReturn(Optional.empty());

        assertEquals(404, statut(() -> service.autoriserLecture(99L, "agri@agrilink.ma", "AGRICULTEUR")));
    }

    @Test
    void uneDemandeNEstPasAutoriseeAuxAgriculteursPourEcrireCommeExpert() {
        assertEquals(403, statut(() -> service.autoriserExpertAffecte(10L, "agri@agrilink.ma")));
    }
}
