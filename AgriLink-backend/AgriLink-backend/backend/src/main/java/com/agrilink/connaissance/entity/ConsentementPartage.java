package com.agrilink.connaissance.entity;

import java.time.LocalDateTime;

import com.agrilink.auth.entity.Agriculteur;
import com.agrilink.demande.entity.DemandeConsultation;

import jakarta.persistence.*;

/**
 * Accord (ou refus) de l'agriculteur pour partager son problème résolu (RG16).
 * Table CONSENTEMENT_PARTAGE du MLD : un seul consentement par demande.
 */
@Entity
@Table(name = "CONSENTEMENT_PARTAGE")
public class ConsentementPartage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_consentement")
    private Long idConsentement;

    @Column(name = "accepte", nullable = false)
    private boolean accepte;

    @Column(name = "date_decision", nullable = false)
    private LocalDateTime dateDecision;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_agriculteur", nullable = false)
    private Agriculteur agriculteur;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_demande", nullable = false, unique = true)
    private DemandeConsultation demande;

    public ConsentementPartage() {
    }

    public Long getIdConsentement() { return idConsentement; }
    public boolean isAccepte() { return accepte; }
    public void setAccepte(boolean accepte) { this.accepte = accepte; }
    public LocalDateTime getDateDecision() { return dateDecision; }
    public void setDateDecision(LocalDateTime dateDecision) { this.dateDecision = dateDecision; }
    public Agriculteur getAgriculteur() { return agriculteur; }
    public void setAgriculteur(Agriculteur agriculteur) { this.agriculteur = agriculteur; }
    public DemandeConsultation getDemande() { return demande; }
    public void setDemande(DemandeConsultation demande) { this.demande = demande; }
}
