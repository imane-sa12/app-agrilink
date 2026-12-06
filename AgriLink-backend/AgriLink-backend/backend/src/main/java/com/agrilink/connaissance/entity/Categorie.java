package com.agrilink.connaissance.entity;

import jakarta.persistence.*;

/** Catégorie de la bibliothèque (cultures, maladies, irrigation...). */
@Entity
@Table(name = "CATEGORIE")
public class Categorie {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_categorie")
    private Long idCategorie;

    @Column(name = "libelle", nullable = false, unique = true, length = 100)
    private String libelle;

    public Categorie() {
    }

    public Categorie(String libelle) {
        this.libelle = libelle;
    }

    public Long getIdCategorie() { return idCategorie; }
    public String getLibelle() { return libelle; }
    public void setLibelle(String libelle) { this.libelle = libelle; }
}
