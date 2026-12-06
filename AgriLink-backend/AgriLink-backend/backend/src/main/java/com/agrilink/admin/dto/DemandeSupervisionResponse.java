package com.agrilink.admin.dto;

import java.time.LocalDateTime;

import com.agrilink.affectation.entity.DecisionAffectation;
import com.agrilink.demande.enums.StatutDemande;

/** Ligne de la liste de supervision des demandes (vue administrateur). */
public record DemandeSupervisionResponse(
        Long idDemande,
        LocalDateTime dateCreation,
        String culture,
        String typeProbleme,
        StatutDemande statut,
        String specialite,
        Long idAgriculteur,
        String agriculteurNom,
        Long idExpertActuel,
        String expertActuelNom,
        DecisionAffectation decisionActuelle) {
}
