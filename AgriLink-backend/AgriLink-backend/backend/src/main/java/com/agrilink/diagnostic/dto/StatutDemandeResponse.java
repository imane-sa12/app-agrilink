package com.agrilink.diagnostic.dto;

import com.agrilink.demande.enums.StatutDemande;

public record StatutDemandeResponse(Long idDemande, StatutDemande statut) {
}
