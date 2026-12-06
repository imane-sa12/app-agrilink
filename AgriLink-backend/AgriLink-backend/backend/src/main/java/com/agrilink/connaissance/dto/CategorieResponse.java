package com.agrilink.connaissance.dto;

import com.agrilink.connaissance.entity.Categorie;

public record CategorieResponse(Long idCategorie, String libelle) {

    public static CategorieResponse from(Categorie c) {
        return new CategorieResponse(c.getIdCategorie(), c.getLibelle());
    }
}
