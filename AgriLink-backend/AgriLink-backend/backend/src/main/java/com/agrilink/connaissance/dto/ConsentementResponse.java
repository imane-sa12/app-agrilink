package com.agrilink.connaissance.dto;

import java.time.LocalDateTime;

import com.agrilink.connaissance.entity.ConsentementPartage;

public record ConsentementResponse(Long idDemande, boolean accepte, LocalDateTime dateDecision) {

    public static ConsentementResponse from(ConsentementPartage c) {
        return new ConsentementResponse(c.getDemande().getIdDemande(), c.isAccepte(), c.getDateDecision());
    }
}
