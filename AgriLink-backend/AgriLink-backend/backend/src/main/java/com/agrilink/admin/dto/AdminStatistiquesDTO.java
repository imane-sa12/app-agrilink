
package com.agrilink.admin.dto;

import java.util.Map;

import com.agrilink.demande.enums.StatutDemande;

public record AdminStatistiquesDTO(

        long expertsEnAttente,

        long totalDemandes,

        long demandesEnAttenteAttribution,

        long contenusEnAttenteRevision,

        Map<StatutDemande, Long> demandesParStatut

) {
}
