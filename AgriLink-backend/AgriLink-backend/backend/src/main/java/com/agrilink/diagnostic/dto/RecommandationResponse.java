package com.agrilink.diagnostic.dto;

import java.time.LocalDateTime;

import com.agrilink.diagnostic.entity.Recommandation;

public record RecommandationResponse(Long idRecommandation, String contenu, LocalDateTime dateEnvoi,
        Long idExpert, String expertNom) {

    public static RecommandationResponse from(Recommandation r) {
        var expert = r.getExpert();
        return new RecommandationResponse(r.getIdRecommandation(), r.getContenu(), r.getDateEnvoi(),
                expert.getIdUtilisateur(), expert.getPrenom() + " " + expert.getNom());
    }
}
