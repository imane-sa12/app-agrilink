package com.agrilink.affectation.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.agrilink.affectation.dto.AffectationResponse;
import com.agrilink.affectation.dto.RefusAffectationRequest;
import com.agrilink.affectation.service.AffectationService;

import jakarta.validation.Valid;

/**
 * Espace expert : voir ses affectations, les confirmer ou les refuser.
 * Le controller ne fait que recevoir et déléguer (règle 4) ; l'expert connecté
 * est identifié par son token JWT (Principal = email).
 */
@RestController
@RequestMapping("/api/expert/affectations")
@PreAuthorize("hasRole('EXPERT')")
public class AffectationController {

    private final AffectationService affectationService;

    public AffectationController(AffectationService affectationService) {
        this.affectationService = affectationService;
    }

    @GetMapping
    public List<AffectationResponse> mesAffectations(Principal principal) {
        return affectationService.listerPourExpert(principal.getName());
    }

    @PutMapping("/{id}/confirmer")
    public AffectationResponse confirmer(@PathVariable Long id, Principal principal) {
        return affectationService.confirmer(id, principal.getName());
    }

    @PutMapping("/{id}/refuser")
    public AffectationResponse refuser(@PathVariable Long id, Principal principal,
            @Valid @RequestBody(required = false) RefusAffectationRequest request) {
        return affectationService.refuser(id, principal.getName(), request == null ? null : request.motif());
    }
}
