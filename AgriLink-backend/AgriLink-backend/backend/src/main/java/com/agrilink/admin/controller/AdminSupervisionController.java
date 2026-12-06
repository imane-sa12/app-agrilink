package com.agrilink.admin.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.agrilink.admin.dto.AffectationManuelleRequest;
import com.agrilink.admin.dto.DemandeSupervisionResponse;
import com.agrilink.admin.dto.ExpertCandidatResponse;
import com.agrilink.admin.service.AdminSupervisionService;
import com.agrilink.affectation.dto.AffectationResponse;
import com.agrilink.demande.dto.HistoriqueResponse;
import com.agrilink.demande.enums.StatutDemande;
import com.agrilink.diagnostic.dto.DossierResponse;
import com.agrilink.diagnostic.service.AccesDemandeService;
import com.agrilink.diagnostic.service.DossierService;

import jakarta.validation.Valid;

/**
 * Supervision des demandes (espace administrateur).
 * Le controller P1 (comptes experts) reste dans com.agrilink.controller.AdminController.
 */
@RestController
@RequestMapping("/api/admin/demandes")
@PreAuthorize("hasRole('ADMIN')")
public class AdminSupervisionController {

    private final AdminSupervisionService supervisionService;
    private final DossierService dossierService;

    public AdminSupervisionController(AdminSupervisionService supervisionService,
            DossierService dossierService) {
        this.supervisionService = supervisionService;
        this.dossierService = dossierService;
    }

    // ?statut=EN_ATTENTE_D_ATTRIBUTION pour voir les demandes à traiter
    @GetMapping
    public List<DemandeSupervisionResponse> lister(@RequestParam(required = false) StatutDemande statut) {
        return supervisionService.listerDemandes(statut);
    }

    @GetMapping("/{id}/dossier")
    public DossierResponse dossier(@PathVariable Long id, Authentication auth) {
        return dossierService.consulter(id, auth.getName(), AccesDemandeService.roleDe(auth));
    }

    @GetMapping("/{id}/historique-statuts")
    public List<HistoriqueResponse> historiqueStatuts(@PathVariable Long id) {
        return supervisionService.historiqueStatuts(id);
    }

    @GetMapping("/{id}/affectations")
    public List<AffectationResponse> historiqueAffectations(@PathVariable Long id) {
        return supervisionService.historiqueAffectations(id);
    }

    @GetMapping("/{id}/experts-candidats")
    public List<ExpertCandidatResponse> expertsCandidats(@PathVariable Long id) {
        return supervisionService.expertsCandidats(id);
    }

    @PutMapping("/{id}/affecter")
    public AffectationResponse affecter(@PathVariable Long id, Principal principal,
            @Valid @RequestBody AffectationManuelleRequest request) {
        return supervisionService.affecterManuellement(id, request.idExpert(), principal.getName());
    }
}
