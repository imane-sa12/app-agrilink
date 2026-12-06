package com.agrilink.connaissance.controller;

import java.security.Principal;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.agrilink.connaissance.dto.ConsentementRequest;
import com.agrilink.connaissance.dto.ConsentementResponse;
import com.agrilink.connaissance.service.ConsentementService;

import jakarta.validation.Valid;

/** Espace agriculteur : accepter ou refuser le partage de son problème résolu (RG16). */
@RestController
@RequestMapping("/api/agriculteur/demandes/{idDemande}/consentement-partage")
@PreAuthorize("hasRole('AGRICULTEUR')")
public class ConsentementController {

    private final ConsentementService consentementService;

    public ConsentementController(ConsentementService consentementService) {
        this.consentementService = consentementService;
    }

    @PutMapping
    public ConsentementResponse enregistrer(@PathVariable Long idDemande, Principal principal,
            @Valid @RequestBody ConsentementRequest request) {
        return consentementService.enregistrer(idDemande, principal.getName(), request.accepte());
    }

    @GetMapping
    public ConsentementResponse consulter(@PathVariable Long idDemande, Principal principal) {
        return consentementService.consulter(idDemande, principal.getName());
    }
}
