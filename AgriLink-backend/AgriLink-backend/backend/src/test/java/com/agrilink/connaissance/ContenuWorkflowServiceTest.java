package com.agrilink.connaissance;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.auth.entity.Administrateur;
import com.agrilink.connaissance.entity.Contenu;
import com.agrilink.connaissance.entity.HistoriqueStatutContenu;
import com.agrilink.connaissance.enums.StatutContenu;
import com.agrilink.connaissance.repository.HistoriqueStatutContenuRepository;
import com.agrilink.connaissance.service.ContenuWorkflowService;

class ContenuWorkflowServiceTest {

    private final HistoriqueStatutContenuRepository historiqueRepository =
            mock(HistoriqueStatutContenuRepository.class);
    private final ContenuWorkflowService service = new ContenuWorkflowService(historiqueRepository);
    private final Administrateur admin = new Administrateur();

    @Test
    void uneTransitionAutoriseeEstEnregistreeAvecAuteurEtDate_RG11() {
        Contenu contenu = new Contenu();
        contenu.setStatut(StatutContenu.PENDING_REVIEW);

        service.changer(contenu, StatutContenu.PUBLISHED, admin, "OK");

        assertEquals(StatutContenu.PUBLISHED, contenu.getStatut());
        ArgumentCaptor<HistoriqueStatutContenu> captor = ArgumentCaptor.forClass(HistoriqueStatutContenu.class);
        verify(historiqueRepository).save(captor.capture());
        HistoriqueStatutContenu h = captor.getValue();
        assertEquals(StatutContenu.PENDING_REVIEW, h.getAncienStatut());
        assertEquals(StatutContenu.PUBLISHED, h.getNouveauStatut());
        assertSame(admin, h.getAuteur());
        assertNotNull(h.getDateChangement());
    }

    @Test
    void unBrouillonNePeutPasEtrePublieDirectement() {
        Contenu contenu = new Contenu();
        contenu.setStatut(StatutContenu.DRAFT);

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.changer(contenu, StatutContenu.PUBLISHED, admin, null));

        assertEquals(409, e.getStatusCode().value());
        assertEquals(StatutContenu.DRAFT, contenu.getStatut());
        verify(historiqueRepository, never()).save(any());
    }

    @Test
    void unContenuArchiveNeChangePlus() {
        Contenu contenu = new Contenu();
        contenu.setStatut(StatutContenu.ARCHIVED);

        assertThrows(ResponseStatusException.class,
                () -> service.changer(contenu, StatutContenu.DRAFT, admin, null));
    }

    @Test
    void modifierUnContenuPublieLeRenvoieEnValidation() {
        Contenu contenu = new Contenu();
        contenu.setStatut(StatutContenu.PUBLISHED);

        service.changer(contenu, StatutContenu.PENDING_REVIEW, admin, "Modification");

        assertEquals(StatutContenu.PENDING_REVIEW, contenu.getStatut());
    }
}
