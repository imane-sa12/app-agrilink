
package com.agrilink.piecejointe.controller;

import java.security.Principal;
import java.nio.file.Path;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.agrilink.diagnostic.service.AccesDemandeService;
import com.agrilink.piecejointe.entity.PieceJointe;
import com.agrilink.piecejointe.service.PieceJointeService;

@RestController
@RequestMapping("/api/dossiers/{idDemande}/pieces-jointes")
@PreAuthorize("hasAnyRole('EXPERT', 'ADMIN')")
public class DossierPieceJointeController {

    private final PieceJointeService pieceJointeService;

    public DossierPieceJointeController(
            PieceJointeService pieceJointeService) {
        this.pieceJointeService = pieceJointeService;
    }

    // GET /api/dossiers/{idDemande}/pieces-jointes/{idPieceJointe}
    // Consulter une photo pour un expert ou un administrateur.
    @GetMapping("/{idPieceJointe}")
    public ResponseEntity<Resource> consulterPhoto(
            @PathVariable Long idDemande,
            @PathVariable Long idPieceJointe,
            Principal principal,
            Authentication authentication) {

        String role = AccesDemandeService.roleDe(authentication);

        PieceJointe piece = pieceJointeService.obtenirAvecAcces(
                idDemande,
                idPieceJointe,
                principal.getName(),
                role);

        Path chemin = pieceJointeService.obtenirChemin(piece);

        Resource resource = new FileSystemResource(chemin);

        if (!resource.exists() || !resource.isReadable()) {
            return ResponseEntity.notFound().build();
        }

        ContentDisposition disposition =
                ContentDisposition.inline()
                        .filename(piece.getNomOriginal())
                        .build();

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(
                        piece.getTypeMime()))
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        disposition.toString())
                .body(resource);
    }
}
