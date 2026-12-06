
package com.agrilink.agriculteur.service;

import java.math.BigDecimal;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.agriculteur.dto.AgriculteurProfileResponse;
import com.agrilink.agriculteur.dto.UpdateAgriculteurProfileRequest;
import com.agrilink.auth.entity.Agriculteur;
import com.agrilink.auth.entity.Personne;
import com.agrilink.auth.service.PersonneService;

@Service
@Transactional(readOnly = true)
public class AgriculteurProfileService {

    private final PersonneService personneService;

    public AgriculteurProfileService(
            PersonneService personneService) {
        this.personneService = personneService;
    }

    // Consulter le profil de l'agriculteur connecté
    public AgriculteurProfileResponse consulterProfil(String email) {

        Agriculteur agriculteur = trouverAgriculteur(email);

        return new AgriculteurProfileResponse(agriculteur);
    }

    // Modifier le profil et les informations de l'exploitation
    @Transactional
    public AgriculteurProfileResponse modifierProfil(
            String email,
            UpdateAgriculteurProfileRequest request) {

        Agriculteur agriculteur = trouverAgriculteur(email);

        if (request.getNom() != null) {
            agriculteur.setNom(request.getNom().trim());
        }

        if (request.getPrenom() != null) {
            agriculteur.setPrenom(request.getPrenom().trim());
        }

        if (request.getTelephone() != null) {
            agriculteur.setTelephone(request.getTelephone().trim());
        }

        if (request.getNomExploitation() != null) {
            agriculteur.setNomExploitation(
                    request.getNomExploitation().trim());
        }

        if (request.getSuperficie() != null) {
            if (request.getSuperficie().compareTo(BigDecimal.ZERO) <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "La superficie doit être supérieure à zéro.");
            }
            agriculteur.setSuperficie(request.getSuperficie());
        }

        if (request.getModeLocalisation() != null) {
            agriculteur.setModeLocalisation(
                    request.getModeLocalisation());
        }

        if (request.getRegion() != null) {
            agriculteur.setRegion(request.getRegion().trim());
        }

        if (request.getProvince() != null) {
            agriculteur.setProvince(request.getProvince().trim());
        }

        if (request.getCommune() != null) {
            agriculteur.setCommune(request.getCommune().trim());
        }

        if (request.getDouar() != null) {
            agriculteur.setDouar(request.getDouar().trim());
        }

        if (request.getLatitude() != null) {
            if (request.getLatitude().compareTo(
                    new BigDecimal("-90")) < 0
                    || request.getLatitude().compareTo(
                    new BigDecimal("90")) > 0) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Latitude invalide.");
            }
            agriculteur.setLatitude(request.getLatitude());
        }

        if (request.getLongitude() != null) {
            if (request.getLongitude().compareTo(
                    new BigDecimal("-180")) < 0
                    || request.getLongitude().compareTo(
                    new BigDecimal("180")) > 0) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Longitude invalide.");
            }
            agriculteur.setLongitude(request.getLongitude());
        }

        if (request.getPrecisionLocalisation() != null) {
            agriculteur.setPrecisionLocalisation(
                    request.getPrecisionLocalisation().trim());
        }

        return new AgriculteurProfileResponse(agriculteur);
    }

    // Retrouver l'agriculteur connecté
    private Agriculteur trouverAgriculteur(String email) {

        Personne personne = personneService
                .rechercherParEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Utilisateur introuvable."));

        if (!(personne instanceof Agriculteur)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "L'utilisateur connecté n'est pas un agriculteur.");
        }

        return (Agriculteur) personne;
    }
}
