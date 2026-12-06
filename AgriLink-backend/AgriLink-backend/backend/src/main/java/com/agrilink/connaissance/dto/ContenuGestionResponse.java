package com.agrilink.connaissance.dto;

import java.time.LocalDateTime;

import com.agrilink.connaissance.entity.Contenu;
import com.agrilink.connaissance.enums.StatutContenu;
import com.agrilink.connaissance.enums.TypeContenu;

/** Vue réservée à l'expert auteur et à l'administrateur : avec le statut. */
public record ContenuGestionResponse(Long idContenu, String titre, String corps, TypeContenu type,
        StatutContenu statut, Long idCategorie, String categorie, Long idAuteur, String auteurNom,
        LocalDateTime dateCreation, Long idDemandeOrigine) {

    public static ContenuGestionResponse from(Contenu c) {
        return new ContenuGestionResponse(c.getIdContenu(), c.getTitre(), c.getCorps(), c.getType(),
                c.getStatut(), c.getCategorie().getIdCategorie(), c.getCategorie().getLibelle(),
                c.getAuteur().getIdUtilisateur(), c.getAuteur().getPrenom() + " " + c.getAuteur().getNom(),
                c.getDateCreation(),
                c.getDemandeOrigine() == null ? null : c.getDemandeOrigine().getIdDemande());
    }
}
