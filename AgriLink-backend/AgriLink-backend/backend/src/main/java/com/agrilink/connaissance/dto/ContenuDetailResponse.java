package com.agrilink.connaissance.dto;

import java.time.LocalDateTime;

import com.agrilink.connaissance.entity.Contenu;
import com.agrilink.connaissance.enums.TypeContenu;

/** Contenu publié, vu par le public. Aucune donnée sur la demande d'origine (RG18). */
public record ContenuDetailResponse(Long idContenu, String titre, String corps, TypeContenu type,
        Long idCategorie, String categorie, String auteurNom, LocalDateTime dateCreation) {

    public static ContenuDetailResponse from(Contenu c) {
        return new ContenuDetailResponse(c.getIdContenu(), c.getTitre(), c.getCorps(), c.getType(),
                c.getCategorie().getIdCategorie(), c.getCategorie().getLibelle(),
                c.getAuteur().getPrenom() + " " + c.getAuteur().getNom(), c.getDateCreation());
    }
}
