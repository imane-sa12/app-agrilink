
package com.agrilink.admin.service;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agrilink.auth.dto.AgriculteurAdminDTO;
import com.agrilink.auth.entity.Agriculteur;
import com.agrilink.auth.repository.AgriculteurRepository;

@Service
@Transactional(readOnly = true)
public class AdminAgriculteurService {

    private final AgriculteurRepository agriculteurRepository;

    public AdminAgriculteurService(
            AgriculteurRepository agriculteurRepository) {
        this.agriculteurRepository = agriculteurRepository;
    }

    // Lister les agriculteurs avec recherche et filtrage
    public List<AgriculteurAdminDTO> listerAgriculteurs(
            String recherche,
            String statut) {

        String rechercheFiltre = normaliser(recherche);
        String statutFiltre = normaliser(statut);

        return agriculteurRepository.findAll()
                .stream()

                // Filtrage par statut
                .filter(agriculteur ->
                        statutFiltre.isEmpty()
                        || (agriculteur.getStatutCompte() != null
                        && agriculteur.getStatutCompte().name()
                                .equalsIgnoreCase(statutFiltre)))

                // Recherche par informations personnelles
                // et informations de l'exploitation
                .filter(agriculteur ->
                        rechercheFiltre.isEmpty()
                        || correspondRecherche(
                                agriculteur, rechercheFiltre))

                // Trier du plus récent au plus ancien
                .sorted(
                        Comparator.comparing(
                                Agriculteur::getDateCreation,
                                Comparator.nullsLast(
                                        Comparator.reverseOrder())))

                .map(this::convertirEnDTO)
                .toList();
    }

    // Vérifier si un agriculteur correspond à la recherche
    private boolean correspondRecherche(
            Agriculteur agriculteur,
            String recherche) {

        return contient(agriculteur.getNom(), recherche)
                || contient(agriculteur.getPrenom(), recherche)
                || contient(agriculteur.getEmail(), recherche)
                || contient(agriculteur.getTelephone(), recherche)
                || contient(
                        agriculteur.getPrenom() + " "
                        + agriculteur.getNom(), recherche)
                || contient(agriculteur.getNomExploitation(), recherche)
                || contient(agriculteur.getRegion(), recherche)
                || contient(agriculteur.getProvince(), recherche)
                || contient(agriculteur.getCommune(), recherche);
    }

    // Vérifier si une valeur contient le texte recherché
    private boolean contient(String valeur, String recherche) {
        return valeur != null
                && valeur.toLowerCase(Locale.ROOT).contains(recherche);
    }

    // Normaliser les paramètres de recherche
    private String normaliser(String valeur) {
        return valeur == null
                ? ""
                : valeur.trim().toLowerCase(Locale.ROOT);
    }

    // Convertir une entité Agriculteur en DTO
    private AgriculteurAdminDTO convertirEnDTO(
            Agriculteur agriculteur) {

        return new AgriculteurAdminDTO(
                agriculteur.getIdUtilisateur(),
                agriculteur.getNom(),
                agriculteur.getPrenom(),
                agriculteur.getEmail(),
                agriculteur.getTelephone(),
                agriculteur.getStatutCompte(),
                agriculteur.getDateCreation(),
                agriculteur.getNomExploitation(),
                agriculteur.getSuperficie(),
                agriculteur.getModeLocalisation(),
                agriculteur.getRegion(),
                agriculteur.getProvince(),
                agriculteur.getCommune(),
                agriculteur.getDouar(),
                agriculteur.getLatitude(),
                agriculteur.getLongitude()
        );
    }
}
