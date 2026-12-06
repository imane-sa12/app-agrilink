package com.agrilink.connaissance.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.agrilink.connaissance.dto.ContenuGestionResponse;
import com.agrilink.connaissance.dto.ContenuRequest;
import com.agrilink.connaissance.dto.ProblemeResoluRequest;
import com.agrilink.connaissance.service.ConnaissanceService;

import jakarta.validation.Valid;

/** Espace expert : gérer ses articles et proposer des problèmes résolus. */
@RestController
@RequestMapping("/api/expert/contenus")
@PreAuthorize("hasRole('EXPERT')")
public class ContenuExpertController {

    private final ConnaissanceService connaissanceService;

    public ContenuExpertController(ConnaissanceService connaissanceService) {
        this.connaissanceService = connaissanceService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ContenuGestionResponse creer(Principal principal, @Valid @RequestBody ContenuRequest request) {
        return connaissanceService.creer(principal.getName(), request);
    }

    @GetMapping
    public List<ContenuGestionResponse> mesContenus(Principal principal) {
        return connaissanceService.mesContenus(principal.getName());
    }

    @GetMapping("/{id}")
    public ContenuGestionResponse consulter(@PathVariable Long id, Principal principal) {
        return connaissanceService.monContenu(id, principal.getName());
    }

    @PutMapping("/{id}")
    public ContenuGestionResponse modifier(@PathVariable Long id, Principal principal,
            @Valid @RequestBody ContenuRequest request) {
        return connaissanceService.modifier(id, principal.getName(), request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long id, Principal principal) {
        connaissanceService.supprimer(id, principal.getName());
    }

    @PostMapping("/{id}/soumettre")
    public ContenuGestionResponse soumettre(@PathVariable Long id, Principal principal) {
        return connaissanceService.soumettre(id, principal.getName());
    }

    @PostMapping("/problemes-resolus")
    @ResponseStatus(HttpStatus.CREATED)
    public ContenuGestionResponse proposerProblemeResolu(Principal principal,
            @Valid @RequestBody ProblemeResoluRequest request) {
        return connaissanceService.proposerProblemeResolu(principal.getName(), request);
    }
}
