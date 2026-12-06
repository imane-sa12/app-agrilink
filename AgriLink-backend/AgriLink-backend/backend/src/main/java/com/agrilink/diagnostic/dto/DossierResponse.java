package com.agrilink.diagnostic.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.agrilink.demande.enums.StatutDemande;
import com.agrilink.meteo.dto.DonneesMeteoResponse;
import com.agrilink.piecejointe.dto.PieceJointeResponse;

/**
 * Dossier de diagnostic complet (rubriques du dossier de conception, section 8).
 * Aucun mot de passe, email ni téléphone : seulement ce dont l'analyse a besoin.
 */
public record DossierResponse(
        Long idDossier,
        Long idDemande,
        LocalDateTime dateOuverture,
        String synthese,
        StatutDemande statutDemande,
        AgriculteurInfo agriculteur,
        ProblemeInfo probleme,
        List<DonneesMeteoResponse> meteo,
        List<PieceJointeResponse> photos,
        List<EchangeResponse> echanges,
        List<RecommandationResponse> recommandations) {

    public record AgriculteurInfo(String nom, String prenom, String nomExploitation, BigDecimal superficie,
            String region, String province, String commune, String douar,
            BigDecimal latitude, BigDecimal longitude, String precisionLocalisation) {
    }

    public record ProblemeInfo(String culture, String typeProbleme, String description,
            LocalDate dateApparition, LocalDate dateAggravation, String localisation) {
    }
}
