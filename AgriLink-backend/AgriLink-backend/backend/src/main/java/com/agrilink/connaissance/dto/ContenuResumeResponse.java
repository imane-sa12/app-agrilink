package com.agrilink.connaissance.dto;

import java.time.LocalDateTime;

import com.agrilink.connaissance.entity.Contenu;
import com.agrilink.connaissance.enums.TypeContenu;

/**
 * Ligne de la bibliothèque publique : titre + expert auteur (dossier de conception, section 12).
 * Volontairement AUCUN lien vers la demande ni l'agriculteur (RG18).
 */
public record ContenuResumeResponse(Long idContenu, String titre, String extrait, TypeContenu type,
        String categorie, String auteurNom, LocalDateTime dateCreation) {

    public static ContenuResumeResponse from(Contenu c) {
        String corps = c.getCorps();
        String extrait = corps.length() > 200 ? corps.substring(0, 200) + "…" : corps;
        return new ContenuResumeResponse(c.getIdContenu(), c.getTitre(), extrait, c.getType(),
                c.getCategorie().getLibelle(),
                c.getAuteur().getPrenom() + " " + c.getAuteur().getNom(), c.getDateCreation());
    }
}
