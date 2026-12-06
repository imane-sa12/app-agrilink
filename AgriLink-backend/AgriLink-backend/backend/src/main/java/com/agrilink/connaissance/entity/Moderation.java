package com.agrilink.connaissance.entity;

import java.time.LocalDateTime;

import com.agrilink.auth.entity.Administrateur;
import com.agrilink.connaissance.enums.DecisionModeration;

import jakarta.persistence.*;

/** Décision de modération d'un administrateur sur un contenu (table MODERATION du MLD). */
@Entity
@Table(name = "MODERATION")
public class Moderation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_moderation")
    private Long idModeration;

    @Enumerated(EnumType.STRING)
    @Column(name = "decision", nullable = false, length = 30)
    private DecisionModeration decision;

    @Column(name = "motif", length = 1000)
    private String motif;

    @Column(name = "date_decision", nullable = false)
    private LocalDateTime dateDecision = LocalDateTime.now();

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_contenu", nullable = false)
    private Contenu contenu;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_moderateur", nullable = false)
    private Administrateur moderateur;

    public Moderation() {
    }

    public Long getIdModeration() { return idModeration; }
    public DecisionModeration getDecision() { return decision; }
    public void setDecision(DecisionModeration decision) { this.decision = decision; }
    public String getMotif() { return motif; }
    public void setMotif(String motif) { this.motif = motif; }
    public LocalDateTime getDateDecision() { return dateDecision; }
    public Contenu getContenu() { return contenu; }
    public void setContenu(Contenu contenu) { this.contenu = contenu; }
    public Administrateur getModerateur() { return moderateur; }
    public void setModerateur(Administrateur moderateur) { this.moderateur = moderateur; }
}
