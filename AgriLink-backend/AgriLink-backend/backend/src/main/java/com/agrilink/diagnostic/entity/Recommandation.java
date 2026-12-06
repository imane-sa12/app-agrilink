package com.agrilink.diagnostic.entity;

import java.time.LocalDateTime;

import com.agrilink.auth.entity.ExpertAgricole;

import jakarta.persistence.*;

/**
 * Recommandation de l'expert pour un dossier (table RECOMMANDATION du MLD).
 */
@Entity
@Table(name = "RECOMMANDATION")
public class Recommandation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_recommandation")
    private Long idRecommandation;

    @Column(name = "contenu", nullable = false, columnDefinition = "TEXT")
    private String contenu;

    @Column(name = "date_envoi", nullable = false, updatable = false)
    private LocalDateTime dateEnvoi;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_dossier", nullable = false)
    private DossierDiagnostic dossier;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_expert", nullable = false)
    private ExpertAgricole expert;

    public Recommandation() {
    }

    @PrePersist
    void prePersist() {
        if (dateEnvoi == null) {
            dateEnvoi = LocalDateTime.now();
        }
    }

    public Long getIdRecommandation() { return idRecommandation; }
    public String getContenu() { return contenu; }
    public void setContenu(String contenu) { this.contenu = contenu; }
    public LocalDateTime getDateEnvoi() { return dateEnvoi; }
    public void setDateEnvoi(LocalDateTime dateEnvoi) { this.dateEnvoi = dateEnvoi; }
    public DossierDiagnostic getDossier() { return dossier; }
    public void setDossier(DossierDiagnostic dossier) { this.dossier = dossier; }
    public ExpertAgricole getExpert() { return expert; }
    public void setExpert(ExpertAgricole expert) { this.expert = expert; }
}
