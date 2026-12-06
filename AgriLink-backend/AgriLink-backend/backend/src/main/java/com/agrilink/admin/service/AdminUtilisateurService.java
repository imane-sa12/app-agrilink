
package com.agrilink.admin.service;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.admin.dto.UtilisateurDetailAdminDTO;
import com.agrilink.auth.dto.UtilisateurAdminDTO;
import com.agrilink.auth.entity.Administrateur;
import com.agrilink.auth.entity.Agriculteur;
import com.agrilink.auth.entity.ExpertAgricole;
import com.agrilink.auth.entity.Personne;
import com.agrilink.auth.repository.PersonneRepository;

@Service
@Transactional(readOnly = true)
public class AdminUtilisateurService {

    private final PersonneRepository personneRepository;

    public AdminUtilisateurService(
            PersonneRepository personneRepository) {
        this.personneRepository = personneRepository;
    }

    // ==========================================
    // API 1 : Lister les utilisateurs
    // ==========================================

    public List<UtilisateurAdminDTO> listerUtilisateurs(
            String role,
            String statut,
            String recherche) {

        String roleFiltre = normaliser(role);
        String statutFiltre = normaliser(statut);
        String rechercheFiltre = normaliser(recherche);

        return personneRepository.findAll()
                .stream()

                // Filtrer par rôle
                .filter(personne ->
                        roleFiltre.isEmpty()
                        || determinerRole(personne)
                                .equalsIgnoreCase(roleFiltre))

                // Filtrer par statut du compte
                .filter(personne ->
                        statutFiltre.isEmpty()
                        || personne.getStatutCompte().name()
                                .equalsIgnoreCase(statutFiltre))

                // Recherche par nom, prénom, email ou téléphone
                .filter(personne ->
                        rechercheFiltre.isEmpty()
                        || correspondRecherche(
                                personne, rechercheFiltre))

                // Trier par date de création décroissante
                .sorted(
                        Comparator.comparing(
                                Personne::getDateCreation,
                                Comparator.nullsLast(
                                        Comparator.reverseOrder())))

                // Convertir en DTO
                .map(this::convertirEnDTO)
                .toList();
    }

    // ==========================================
    // Déterminer le rôle de l'utilisateur
    // ==========================================

    private String determinerRole(Personne personne) {

        if (personne instanceof Agriculteur) {
            return "AGRICULTEUR";
        }

        if (personne instanceof ExpertAgricole) {
            return "EXPERT";
        }

        if (personne instanceof Administrateur) {
            return "ADMIN";
        }

        return "INCONNU";
    }

    // ==========================================
    // Recherche d'un utilisateur
    // ==========================================

    private boolean correspondRecherche(
            Personne personne,
            String recherche) {

        return contient(personne.getNom(), recherche)
                || contient(personne.getPrenom(), recherche)
                || contient(personne.getEmail(), recherche)
                || contient(personne.getTelephone(), recherche)
                || contient(
                        personne.getPrenom() + " " + personne.getNom(),
                        recherche);
    }

    private boolean contient(String valeur, String recherche) {

        return valeur != null
                && valeur.toLowerCase(Locale.ROOT)
                        .contains(recherche);
    }

    private String normaliser(String valeur) {

        return valeur == null
                ? ""
                : valeur.trim().toLowerCase(Locale.ROOT);
    }

    // ==========================================
    // Conversion en UtilisateurAdminDTO
    // ==========================================

    private UtilisateurAdminDTO convertirEnDTO(Personne personne) {

        return new UtilisateurAdminDTO(
                personne.getIdUtilisateur(),
                personne.getNom(),
                personne.getPrenom(),
                personne.getEmail(),
                personne.getTelephone(),
                determinerRole(personne),
                personne.getStatutCompte(),
                personne.getDateCreation()
        );
    }

    // ==========================================
    // API 4 : Consulter les détails d'un utilisateur
    // ==========================================

    public UtilisateurDetailAdminDTO consulterDetailsUtilisateur(
            Long id) {

        Personne personne = personneRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Utilisateur introuvable avec l'id : " + id
                ));

        // Cas 1 : Agriculteur
        if (personne instanceof Agriculteur agriculteur) {

            return new UtilisateurDetailAdminDTO(
                    personne.getIdUtilisateur(),
                    personne.getNom(),
                    personne.getPrenom(),
                    personne.getEmail(),
                    personne.getTelephone(),
                    "AGRICULTEUR",
                    personne.getStatutCompte(),
                    personne.getDateCreation(),

                    // Informations agriculteur
                    agriculteur.getNomExploitation(),
                    agriculteur.getSuperficie(),
                    agriculteur.getModeLocalisation(),
                    agriculteur.getRegion(),
                    agriculteur.getProvince(),
                    agriculteur.getCommune(),
                    agriculteur.getDouar(),
                    agriculteur.getLatitude(),
                    agriculteur.getLongitude(),
                    agriculteur.getPrecisionLocalisation(),

                    // Informations expert
                    null, null, null, null, List.of()
            );
        }

        // Cas 2 : Expert
        if (personne instanceof ExpertAgricole expert) {

            List<String> specialites = expert.getSpecialites()
                    .stream()
                    .map(s -> s.getLibelle())
                    .sorted()
                    .toList();

            return new UtilisateurDetailAdminDTO(
                    personne.getIdUtilisateur(),
                    personne.getNom(),
                    personne.getPrenom(),
                    personne.getEmail(),
                    personne.getTelephone(),
                    "EXPERT",
                    personne.getStatutCompte(),
                    personne.getDateCreation(),

                    // Informations agriculteur : 10 champs
                    null, null, null, null, null,
                    null, null, null, null, null,

                    // Informations expert
                    expert.getBio(),
                    expert.getStatutValidation(),
                    expert.isDisponible(),
                    expert.getChargeActuelle(),
                    specialites
            );
        }

        // Cas 3 : Administrateur
        return new UtilisateurDetailAdminDTO(
                personne.getIdUtilisateur(),
                personne.getNom(),
                personne.getPrenom(),
                personne.getEmail(),
                personne.getTelephone(),
                "ADMIN",
                personne.getStatutCompte(),
                personne.getDateCreation(),

                // Informations agriculteur : 10 champs
                null, null, null, null, null,
                null, null, null, null, null,

                // Informations expert
                null, null, null, null, List.of()
        );
    }
}
