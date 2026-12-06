
package com.agrilink.diagnostic.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.agrilink.diagnostic.dto.DossierResponse;
import com.agrilink.diagnostic.dto.EchangeResponse;
import com.agrilink.diagnostic.dto.MessageRequest;
import com.agrilink.diagnostic.dto.RecommandationRequest;
import com.agrilink.diagnostic.dto.RecommandationResponse;
import com.agrilink.diagnostic.dto.StatutDemandeResponse;
import com.agrilink.diagnostic.dto.SyntheseRequest;
import com.agrilink.diagnostic.service.AccesDemandeService;
import com.agrilink.diagnostic.service.DiagnosticService;
import com.agrilink.diagnostic.service.DossierService;

import jakarta.validation.Valid;

@RestController
public class DiagnosticController {

    private final DossierService dossierService;
    private final DiagnosticService diagnosticService;

    public DiagnosticController(
            DossierService dossierService,
            DiagnosticService diagnosticService) {

        this.dossierService = dossierService;
        this.diagnosticService = diagnosticService;
    }

    // ----- Lecture -----

    @GetMapping("/api/dossiers/demandes/{idDemande}")
    @PreAuthorize("hasAnyRole('EXPERT','AGRICULTEUR','ADMIN')")
    public DossierResponse consulterDossier(
            @PathVariable Long idDemande,
            Authentication auth) {

        return dossierService.consulter(
                idDemande,
                auth.getName(),
                AccesDemandeService.roleDe(auth));
    }

    @GetMapping("/api/dossiers/demandes/{idDemande}/echanges")
    @PreAuthorize("hasAnyRole('EXPERT','AGRICULTEUR','ADMIN')")
    public List<EchangeResponse> listerEchanges(
            @PathVariable Long idDemande,
            Authentication auth) {

        return diagnosticService.listerEchanges(
                idDemande,
                auth.getName(),
                AccesDemandeService.roleDe(auth));
    }

    @GetMapping("/api/dossiers/demandes/{idDemande}/recommandations")
    @PreAuthorize("hasAnyRole('EXPERT','AGRICULTEUR','ADMIN')")
    public List<RecommandationResponse> listerRecommandations(
            @PathVariable Long idDemande,
            Authentication auth) {

        return diagnosticService.listerRecommandations(
                idDemande,
                auth.getName(),
                AccesDemandeService.roleDe(auth));
    }

    // ----- Expert -----

    @PutMapping("/api/expert/demandes/{idDemande}/demarrer-analyse")
    @PreAuthorize("hasRole('EXPERT')")
    public StatutDemandeResponse demarrerAnalyse(
            @PathVariable Long idDemande,
            Authentication auth) {

        return diagnosticService.demarrerAnalyse(
                idDemande, auth.getName());
    }

    @PutMapping("/api/expert/demandes/{idDemande}/synthese")
    @PreAuthorize("hasRole('EXPERT')")
    public DossierResponse modifierSynthese(
            @PathVariable Long idDemande,
            Authentication auth,
            @Valid @RequestBody SyntheseRequest request) {

        return dossierService.mettreAJourSynthese(
                idDemande, auth.getName(), request.synthese());
    }

    // Expert : message sans fichier (JSON).
    @PostMapping(
            value = "/api/expert/demandes/{idDemande}/echanges",
            consumes = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasRole('EXPERT')")
    @ResponseStatus(HttpStatus.CREATED)
    public EchangeResponse demanderInformation(
            @PathVariable Long idDemande,
            Authentication auth,
            @Valid @RequestBody MessageRequest request) {

        return diagnosticService.demanderInformation(
                idDemande, auth.getName(), request.message());
    }

    // Expert : message avec fichiers (multipart/form-data).
    @PostMapping(
            value = "/api/expert/demandes/{idDemande}/echanges",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('EXPERT')")
    @ResponseStatus(HttpStatus.CREATED)
    public EchangeResponse demanderInformationAvecFichiers(
            @PathVariable Long idDemande,
            Authentication auth,
            @RequestParam("message") String message,
            @RequestParam(value = "fichiers", required = false)
                    List<MultipartFile> fichiers) {

        return diagnosticService.demanderInformationAvecFichiers(
                idDemande, auth.getName(), message, fichiers);
    }

    @PostMapping("/api/expert/demandes/{idDemande}/recommandations")
    @PreAuthorize("hasRole('EXPERT')")
    @ResponseStatus(HttpStatus.CREATED)
    public RecommandationResponse ajouterRecommandation(
            @PathVariable Long idDemande,
            Authentication auth,
            @Valid @RequestBody RecommandationRequest request) {

        return diagnosticService.ajouterRecommandation(
                idDemande, auth.getName(), request.contenu());
    }

    // ----- Agriculteur -----

    // Agriculteur : réponse sans fichier (JSON).
    @PostMapping(
            value = "/api/agriculteur/demandes/{idDemande}/echanges",
            consumes = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasRole('AGRICULTEUR')")
    @ResponseStatus(HttpStatus.CREATED)
    public EchangeResponse repondre(
            @PathVariable Long idDemande,
            Authentication auth,
            @Valid @RequestBody MessageRequest request) {

        return diagnosticService.repondre(
                idDemande, auth.getName(), request.message());
    }

    // Agriculteur : réponse avec fichiers (multipart/form-data).
    @PostMapping(
            value = "/api/agriculteur/demandes/{idDemande}/echanges",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('AGRICULTEUR')")
    @ResponseStatus(HttpStatus.CREATED)
    public EchangeResponse repondreAvecFichiers(
            @PathVariable Long idDemande,
            Authentication auth,
            @RequestParam("message") String message,
            @RequestParam(value = "fichiers", required = false)
                    List<MultipartFile> fichiers) {

        return diagnosticService.repondreAvecFichiers(
                idDemande, auth.getName(), message, fichiers);
    }
}
