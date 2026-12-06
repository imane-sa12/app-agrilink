package com.agrilink.connaissance.entity;

import java.time.LocalDateTime;

import com.agrilink.auth.entity.Personne;
import com.agrilink.connaissance.enums.StatutContenu;

import jakarta.persistence.*;

/**
 * Historique des changements de statut d'un contenu (RG11 : date + auteur).
 * Table AJOUTÉE par P2 (absente du MLD) : voir docs/conception/p2-schema.sql.
 */
@Entity
@Table(name = "HISTORIQUE_STATUT_CONTENU")
public class HistoriqueStatutContenu {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_historique")
    private Long idHistorique;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_contenu", nullable = false)
    private Contenu contenu;

    // Vide à la création du contenu.
    @Enumerated(EnumType.STRING)
    @Column(name = "ancien_statut", length = 30)
    private StatutContenu ancienStatut;

    @Enumerated(EnumType.STRING)
    @Column(name = "nouveau_statut", nullable = false, length = 30)
    private StatutContenu nouveauStatut;

    @Column(name = "date_changement", nullable = false)
    private LocalDateTime dateChangement = LocalDateTime.now();

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_auteur", nullable = false)
    private Personne auteur;

    @Column(name = "motif", length = 1000)
    private String motif;

    public HistoriqueStatutContenu() {
    }

    public Long getIdHistorique() { return idHistorique; }
    public Contenu getContenu() { return contenu; }
    public void setContenu(Contenu contenu) { this.contenu = contenu; }
    public StatutContenu getAncienStatut() { return ancienStatut; }
    public void setAncienStatut(StatutContenu ancienStatut) { this.ancienStatut = ancienStatut; }
    public StatutContenu getNouveauStatut() { return nouveauStatut; }
    public void setNouveauStatut(StatutContenu nouveauStatut) { this.nouveauStatut = nouveauStatut; }
    public LocalDateTime getDateChangement() { return dateChangement; }
    public Personne getAuteur() { return auteur; }
    public void setAuteur(Personne auteur) { this.auteur = auteur; }
    public String getMotif() { return motif; }
    public void setMotif(String motif) { this.motif = motif; }
}
