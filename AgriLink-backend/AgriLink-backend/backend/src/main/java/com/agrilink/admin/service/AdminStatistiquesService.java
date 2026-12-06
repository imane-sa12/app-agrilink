
package com.agrilink.admin.service;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agrilink.admin.dto.AdminStatistiquesDTO;
import com.agrilink.auth.enums.StatutValidation;
import com.agrilink.auth.repository.ExpertAgricoleRepository;
import com.agrilink.connaissance.entity.Contenu;
import com.agrilink.connaissance.enums.StatutContenu;
import com.agrilink.connaissance.repository.ContenuRepository;
import com.agrilink.demande.entity.DemandeConsultation;
import com.agrilink.demande.enums.StatutDemande;
import com.agrilink.demande.repository.DemandeConsultationRepository;

@Service
@Transactional(readOnly = true)
public class AdminStatistiquesService {

    private final ExpertAgricoleRepository expertRepository;
    private final DemandeConsultationRepository demandeRepository;
    private final ContenuRepository contenuRepository;

    public AdminStatistiquesService(
            ExpertAgricoleRepository expertRepository,
            DemandeConsultationRepository demandeRepository,
            ContenuRepository contenuRepository) {

        this.expertRepository = expertRepository;
        this.demandeRepository = demandeRepository;
        this.contenuRepository = contenuRepository;
    }

    public AdminStatistiquesDTO consulterStatistiques() {

        // 1. Experts en attente de validation
        long expertsEnAttente = expertRepository
                .findByStatutValidation(StatutValidation.EN_ATTENTE)
                .size();

        // 2. Récupérer toutes les demandes
        List<DemandeConsultation> demandes =
                demandeRepository.findAll();

        long totalDemandes = demandes.size();

        // 3. Demandes en attente d'attribution
        long demandesEnAttenteAttribution = demandes.stream()
                .filter(d -> d.getStatut()
                        == StatutDemande.EN_ATTENTE_D_ATTRIBUTION)
                .count();

        // 4. Nombre de contenus en attente de révision
        List<Contenu> contenus =
                contenuRepository.findByStatutOrderByDateCreationDesc(
                        StatutContenu.PENDING_REVIEW);

        long contenusEnAttenteRevision = contenus.size();

        // 5. Répartition des demandes par statut
        Map<StatutDemande, Long> demandesParStatut =
                demandes.stream()
                        .collect(Collectors.groupingBy(
                                DemandeConsultation::getStatut,
                                () -> new EnumMap<>(StatutDemande.class),
                                Collectors.counting()
                        ));

        // Ajouter les statuts à zéro pour avoir une réponse complète
        for (StatutDemande statut : StatutDemande.values()) {
            demandesParStatut.putIfAbsent(statut, 0L);
        }

        return new AdminStatistiquesDTO(
                expertsEnAttente,
                totalDemandes,
                demandesEnAttenteAttribution,
                contenusEnAttenteRevision,
                demandesParStatut
        );
    }
}
