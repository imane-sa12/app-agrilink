package com.agrilink.connaissance.entity;

import java.time.LocalDateTime;

import com.agrilink.auth.entity.ExpertAgricole;
import com.agrilink.connaissance.enums.StatutContenu;
import com.agrilink.connaissance.enums.TypeContenu;
import com.agrilink.demande.entity.DemandeConsultation;

import jakarta.persistence.*;

/**
 * Article, guide, alerte, recommandation ou problème résolu (table CONTENU du MLD).
 * Le statut ne doit changer QUE via ContenuWorkflowService (règle 7).
 */
@Entity
@Table(name = "CONTENU")
public class Contenu {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_contenu")
    private Long idContenu;

    @Column(name = "titre", nullable = false, length = 200)
    private String titre;

    @Column(name = "corps", nullable = false, columnDefinition = "TEXT")
    private String corps;

    @Enumerated(EnumType.STRING)
    @Column(name = "type_contenu", nullable = false, length = 30)
    private TypeContenu type;

    @Enumerated(EnumType.STRING)
    @Column(name = "statut_publication", nullable = false, length = 30)
    private StatutContenu statut = StatutContenu.DRAFT;

    @Column(name = "date_creation", nullable = false, updatable = false)
    private LocalDateTime dateCreation = LocalDateTime.now();

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_auteur", nullable = false)
    private ExpertAgricole auteur;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_categorie", nullable = false)
    private Categorie categorie;

    // Renseignés seulement pour un problème résolu.
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_demande_origine", unique = true)
    private DemandeConsultation demandeOrigine;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_consentement", unique = true)
    private ConsentementPartage consentement;

    public Contenu() {
    }

    public Long getIdContenu() { return idContenu; }
    public String getTitre() { return titre; }
    public void setTitre(String titre) { this.titre = titre; }
    public String getCorps() { return corps; }
    public void setCorps(String corps) { this.corps = corps; }
    public TypeContenu getType() { return type; }
    public void setType(TypeContenu type) { this.type = type; }
    public StatutContenu getStatut() { return statut; }
    // Réservé à ContenuWorkflowService : ne pas appeler ailleurs.
    public void setStatut(StatutContenu statut) { this.statut = statut; }
    public LocalDateTime getDateCreation() { return dateCreation; }
    public ExpertAgricole getAuteur() { return auteur; }
    public void setAuteur(ExpertAgricole auteur) { this.auteur = auteur; }
    public Categorie getCategorie() { return categorie; }
    public void setCategorie(Categorie categorie) { this.categorie = categorie; }
    public DemandeConsultation getDemandeOrigine() { return demandeOrigine; }
    public void setDemandeOrigine(DemandeConsultation demandeOrigine) { this.demandeOrigine = demandeOrigine; }
    public ConsentementPartage getConsentement() { return consentement; }
    public void setConsentement(ConsentementPartage consentement) { this.consentement = consentement; }
}
