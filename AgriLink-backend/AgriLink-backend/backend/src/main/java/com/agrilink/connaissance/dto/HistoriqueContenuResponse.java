package com.agrilink.connaissance.dto;

import java.time.LocalDateTime;

import com.agrilink.connaissance.entity.HistoriqueStatutContenu;
import com.agrilink.connaissance.enums.StatutContenu;

public record HistoriqueContenuResponse(StatutContenu ancienStatut, StatutContenu nouveauStatut,
        LocalDateTime dateChangement, Long idAuteur, String auteurNom, String motif) {

    public static HistoriqueContenuResponse from(HistoriqueStatutContenu h) {
        return new HistoriqueContenuResponse(h.getAncienStatut(), h.getNouveauStatut(), h.getDateChangement(),
                h.getAuteur().getIdUtilisateur(), h.getAuteur().getPrenom() + " " + h.getAuteur().getNom(),
                h.getMotif());
    }
}
