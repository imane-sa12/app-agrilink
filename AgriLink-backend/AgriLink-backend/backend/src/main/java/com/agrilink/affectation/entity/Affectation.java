package com.agrilink.affectation.entity;

import java.time.LocalDateTime;

import com.agrilink.auth.entity.ExpertAgricole;
import com.agrilink.demande.entity.DemandeConsultation;

import jakarta.persistence.*;

/**
 * Une tentative d'affectation d'une demande à un expert (table AFFECTATION du MLD).
 *
 * Une demande peut avoir plusieurs affectations au fil du temps (refus,
 * expiration...) : c'est l'historique des tentatives. Il n'y a donc PAS de
 * contrainte unique sur id_demande.
 */
@Entity
@Table(name = "AFFECTATION")
public class Affectation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_affectation")
    private Long idAffectation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_demande", nullable = false)
    private DemandeConsultation demande;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_expert", nullable = false)
    private ExpertAgricole expert;

    @Column(name = "date_affectation", nullable = false)
    private LocalDateTime dateAffectation;

    // Date de la réponse de l'expert (ou de l'expiration). Vide tant qu'il n'a pas répondu.
    @Column(name = "date_reponse")
    private LocalDateTime dateReponse;

    @Enumerated(EnumType.STRING)
    @Column(name = "decision", nullable = false, length = 20)
    private DecisionAffectation decision = DecisionAffectation.EN_ATTENTE;

    @Column(name = "motif_refus", length = 500)
    private String motifRefus;

    @Enumerated(EnumType.STRING)
    @Column(name = "mode", nullable = false, length = 20)
    private ModeAffectation mode;

    public Affectation() {
    }

    public Affectation(DemandeConsultation demande, ExpertAgricole expert,
            LocalDateTime dateAffectation, ModeAffectation mode) {
        this.demande = demande;
        this.expert = expert;
        this.dateAffectation = dateAffectation;
        this.mode = mode;
    }

    public Long getIdAffectation() { return idAffectation; }
    public void setIdAffectation(Long idAffectation) { this.idAffectation = idAffectation; }

    public DemandeConsultation getDemande() { return demande; }
    public void setDemande(DemandeConsultation demande) { this.demande = demande; }

    public ExpertAgricole getExpert() { return expert; }
    public void setExpert(ExpertAgricole expert) { this.expert = expert; }

    public LocalDateTime getDateAffectation() { return dateAffectation; }
    public void setDateAffectation(LocalDateTime dateAffectation) { this.dateAffectation = dateAffectation; }

    public LocalDateTime getDateReponse() { return dateReponse; }
    public void setDateReponse(LocalDateTime dateReponse) { this.dateReponse = dateReponse; }

    public DecisionAffectation getDecision() { return decision; }
    public void setDecision(DecisionAffectation decision) { this.decision = decision; }

    public String getMotifRefus() { return motifRefus; }
    public void setMotifRefus(String motifRefus) { this.motifRefus = motifRefus; }

    public ModeAffectation getMode() { return mode; }
    public void setMode(ModeAffectation mode) { this.mode = mode; }
}
