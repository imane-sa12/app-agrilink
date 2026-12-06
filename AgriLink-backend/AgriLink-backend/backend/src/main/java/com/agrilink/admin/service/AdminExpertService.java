
package com.agrilink.admin.service;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agrilink.admin.dto.ExpertAdminDTO;
import com.agrilink.auth.entity.ExpertAgricole;
import com.agrilink.auth.enums.StatutValidation;
import com.agrilink.auth.repository.ExpertAgricoleRepository;

@Service
@Transactional(readOnly = true)
public class AdminExpertService {

    private final ExpertAgricoleRepository expertRepository;

    public AdminExpertService(
            ExpertAgricoleRepository expertRepository) {
        this.expertRepository = expertRepository;
    }

    public List<ExpertAdminDTO> listerExperts(
            String statut,
            Boolean disponible,
            String recherche) {

        String rechercheFiltre = recherche == null
                ? ""
                : recherche.trim().toLowerCase(Locale.ROOT);

        StatutValidation statutFiltre = null;

        if (statut != null && !statut.isBlank()) {
            statutFiltre = StatutValidation.valueOf(
                    statut.trim().toUpperCase(Locale.ROOT));
        }

        final StatutValidation statutFinal = statutFiltre;

        return expertRepository.findAll()
                .stream()

                .filter(expert ->
                        statutFinal == null
                        || expert.getStatutValidation() == statutFinal)

                .filter(expert ->
                        disponible == null
                        || expert.isDisponible() == disponible)

                .filter(expert ->
                        rechercheFiltre.isEmpty()
                        || correspondRecherche(expert, rechercheFiltre))

                .sorted(
                        Comparator.comparing(
                                ExpertAgricole::getDateCreation,
                                Comparator.nullsLast(
                                        Comparator.reverseOrder())))

                .map(this::convertirEnDTO)
                .toList();
    }

    private boolean correspondRecherche(
            ExpertAgricole expert,
            String recherche) {

        return contient(expert.getNom(), recherche)
                || contient(expert.getPrenom(), recherche)
                || contient(expert.getEmail(), recherche)
                || contient(expert.getTelephone(), recherche);
    }

    private boolean contient(String valeur, String recherche) {
        return valeur != null
                && valeur.toLowerCase(Locale.ROOT).contains(recherche);
    }

    private ExpertAdminDTO convertirEnDTO(ExpertAgricole expert) {

        List<String> specialites = expert.getSpecialites()
                .stream()
                .map(specialite -> specialite.getLibelle())
                .sorted()
                .toList();

        return new ExpertAdminDTO(
                expert.getIdUtilisateur(),
                expert.getNom(),
                expert.getPrenom(),
                expert.getEmail(),
                expert.getTelephone(),
                expert.getBio(),
                expert.getStatutCompte(),
                expert.getStatutValidation(),
                expert.isDisponible(),
                expert.getChargeActuelle(),
                specialites,
                expert.getDateCreation()
        );
    }
}
