package com.agrilink.admin.dto;

/** Expert proposé à l'administrateur pour une affectation manuelle. */
public record ExpertCandidatResponse(Long idExpert, String nom, String prenom, boolean disponible,
        long chargeReelle) {
}
