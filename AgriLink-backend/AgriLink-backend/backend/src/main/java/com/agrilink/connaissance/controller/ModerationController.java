package com.agrilink.connaissance.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.agrilink.connaissance.dto.ContenuGestionResponse;
import com.agrilink.connaissance.dto.HistoriqueContenuResponse;
import com.agrilink.connaissance.dto.MotifObligatoireRequest;
import com.agrilink.connaissance.dto.MotifRequest;
import com.agrilink.connaissance.enums.StatutContenu;
import com.agrilink.connaissance.service.ModerationService;

import jakarta.validation.Valid;

/** Espace administrateur : modération des contenus. */
@RestController
@RequestMapping("/api/admin/contenus")
@PreAuthorize("hasRole('ADMIN')")
public class ModerationController {

    private final ModerationService moderationService;

    public ModerationController(ModerationService moderationService) {
        this.moderationService = moderationService;
    }

    // Par défaut : les contenus à valider.
    @GetMapping
    public List<ContenuGestionResponse> lister(
            @RequestParam(defaultValue = "PENDING_REVIEW") StatutContenu statut) {
        return moderationService.lister(statut);
    }

    @GetMapping("/{id}")
    public ContenuGestionResponse consulter(@PathVariable Long id) {
        return moderationService.consulter(id);
    }

    @GetMapping("/{id}/historique")
    public List<HistoriqueContenuResponse> historique(@PathVariable Long id) {
        return moderationService.historique(id);
    }

    @PutMapping("/{id}/approuver")
    public ContenuGestionResponse approuver(@PathVariable Long id, Principal principal,
            @Valid @RequestBody(required = false) MotifRequest request) {
        return moderationService.approuver(id, principal.getName(), request == null ? null : request.motif());
    }

    @PutMapping("/{id}/refuser")
    public ContenuGestionResponse refuser(@PathVariable Long id, Principal principal,
            @Valid @RequestBody MotifObligatoireRequest request) {
        return moderationService.refuser(id, principal.getName(), request.motif());
    }

    @PutMapping("/{id}/demander-modification")
    public ContenuGestionResponse demanderModification(@PathVariable Long id, Principal principal,
            @Valid @RequestBody MotifObligatoireRequest request) {
        return moderationService.demanderModification(id, principal.getName(), request.motif());
    }

    @PutMapping("/{id}/archiver")
    public ContenuGestionResponse archiver(@PathVariable Long id, Principal principal,
            @Valid @RequestBody(required = false) MotifRequest request) {
        return moderationService.archiver(id, principal.getName(), request == null ? null : request.motif());
    }
}
