
package com.agrilink.diagnostic.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.agrilink.diagnostic.entity.Echange;
import com.agrilink.piecejointe.dto.PieceJointeResponse;

public record EchangeResponse(
        Long idEchange,
        String message,
        LocalDateTime dateEnvoi,
        Long idAuteur,
        String auteurNom,
        String typeAuteur,
        List<PieceJointeResponse> piecesJointes) {

    public static EchangeResponse from(Echange e, Long idAgriculteur) {

        var auteur = e.getAuteur();

        String type = auteur.getIdUtilisateur().equals(idAgriculteur)
                ? "AGRICULTEUR"
                : "EXPERT";

        List<PieceJointeResponse> fichiers = e.getPiecesJointes()
                .stream()
                .map(PieceJointeResponse::from)
                .toList();

        return new EchangeResponse(
                e.getIdEchange(),
                e.getMessage(),
                e.getDateEnvoi(),
                auteur.getIdUtilisateur(),
                auteur.getPrenom() + " " + auteur.getNom(),
                type,
                fichiers);
    }
}
