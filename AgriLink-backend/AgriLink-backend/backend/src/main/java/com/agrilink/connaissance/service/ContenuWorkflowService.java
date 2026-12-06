package com.agrilink.connaissance.service;

import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import static com.agrilink.connaissance.enums.StatutContenu.*;

import com.agrilink.auth.entity.Personne;
import com.agrilink.connaissance.dto.HistoriqueContenuResponse;
import com.agrilink.connaissance.entity.Contenu;
import com.agrilink.connaissance.entity.HistoriqueStatutContenu;
import com.agrilink.connaissance.enums.StatutContenu;
import com.agrilink.connaissance.repository.HistoriqueStatutContenuRepository;

/**
 * SEUL endroit où le statut d'un contenu change (règle 7).
 * Contrôle les transitions et enregistre date + auteur de chaque changement (RG11).
 */
@Service
public class ContenuWorkflowService {

    private static final Map<StatutContenu, Set<StatutContenu>> TRANSITIONS = Map.of(
            // Brouillon : l'expert le soumet, ou le retire.
            DRAFT, EnumSet.of(PENDING_REVIEW, ARCHIVED),
            // En attente : l'admin publie, refuse, ou renvoie à l'expert pour correction (DRAFT).
            PENDING_REVIEW, EnumSet.of(PUBLISHED, REJECTED, DRAFT, ARCHIVED),
            // Publié : une modification impose une nouvelle validation ; ou archivage.
            PUBLISHED, EnumSet.of(PENDING_REVIEW, ARCHIVED),
            // Refusé : l'expert peut le reprendre (DRAFT) ou l'abandonner.
            REJECTED, EnumSet.of(DRAFT, ARCHIVED),
            // Archivé : définitif.
            ARCHIVED, EnumSet.noneOf(StatutContenu.class));

    private final HistoriqueStatutContenuRepository historiqueRepository;

    public ContenuWorkflowService(HistoriqueStatutContenuRepository historiqueRepository) {
        this.historiqueRepository = historiqueRepository;
    }

    /** Enregistre la création (statut initial DRAFT) dans l'historique. */
    @Transactional
    public void enregistrerCreation(Contenu contenu, Personne auteur) {
        enregistrer(contenu, null, DRAFT, auteur, null);
    }

    @Transactional
    public void changer(Contenu contenu, StatutContenu nouveau, Personne auteur, String motif) {

        StatutContenu ancien = contenu.getStatut();

        if (!TRANSITIONS.getOrDefault(ancien, Set.of()).contains(nouveau)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Transition de statut interdite : " + ancien + " -> " + nouveau);
        }

        contenu.setStatut(nouveau);
        enregistrer(contenu, ancien, nouveau, auteur, motif);
    }

    @Transactional(readOnly = true)
    public List<HistoriqueContenuResponse> historique(Long idContenu) {
        return historiqueRepository.findByContenuIdContenuOrderByDateChangementAscIdHistoriqueAsc(idContenu)
                .stream().map(HistoriqueContenuResponse::from).toList();
    }

    private void enregistrer(Contenu contenu, StatutContenu ancien, StatutContenu nouveau,
            Personne auteur, String motif) {
        HistoriqueStatutContenu h = new HistoriqueStatutContenu();
        h.setContenu(contenu);
        h.setAncienStatut(ancien);
        h.setNouveauStatut(nouveau);
        h.setAuteur(auteur);
        h.setMotif(motif);
        historiqueRepository.save(h);
    }
}
