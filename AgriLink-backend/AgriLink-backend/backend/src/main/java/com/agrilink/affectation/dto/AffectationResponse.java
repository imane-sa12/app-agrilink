package com.agrilink.affectation.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

import com.agrilink.affectation.entity.Affectation;
import com.agrilink.affectation.entity.DecisionAffectation;
import com.agrilink.affectation.entity.ModeAffectation;
import com.agrilink.demande.enums.StatutDemande;

/**
 * Vue d'une affectation. Contient un petit résumé de la demande pour que
 * l'expert puisse décider de confirmer ou de refuser.
 * À construire DANS une méthode @Transactional (champs lazy).
 */
public record AffectationResponse(
        Long idAffectation,
        Long idDemande,
        Long idExpert,
        String expertNom,
        LocalDateTime dateAffectation,
        LocalDateTime dateReponse,
        DecisionAffectation decision,
        String motifRefus,
        ModeAffectation mode,
        String culture,
        String typeProbleme,
        String description,
        LocalDate dateApparition,
        StatutDemande statutDemande) {

    public static AffectationResponse from(Affectation a) {
        var d = a.getDemande();
        var e = a.getExpert();
        return new AffectationResponse(
                a.getIdAffectation(),
                d.getIdDemande(),
                e.getIdUtilisateur(),
                e.getPrenom() + " " + e.getNom(),
                a.getDateAffectation(),
                a.getDateReponse(),
                a.getDecision(),
                a.getMotifRefus(),
                a.getMode(),
                d.getCulture(),
                d.getTypeProbleme(),
                d.getDescription(),
                d.getDateApparition(),
                d.getStatut());
    }
}
