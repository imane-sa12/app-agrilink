package com.agrilink.admin.service;

import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.admin.dto.DemandeSupervisionResponse;
import com.agrilink.admin.dto.ExpertCandidatResponse;
import com.agrilink.affectation.dto.AffectationResponse;
import com.agrilink.affectation.entity.Affectation;
import com.agrilink.affectation.entity.DecisionAffectation;
import com.agrilink.affectation.repository.AffectationRepository;
import com.agrilink.affectation.service.AffectationService;
import com.agrilink.affectation.service.ExpertSelectionService;
import com.agrilink.auth.entity.ExpertAgricole;
import com.agrilink.demande.dto.HistoriqueResponse;
import com.agrilink.demande.entity.DemandeConsultation;
import com.agrilink.demande.enums.StatutDemande;
import com.agrilink.demande.repository.DemandeConsultationRepository;
import com.agrilink.demande.service.DemandeStatutService;

/**
 * Supervision des demandes par l'administrateur : liste, historique,
 * experts candidats et affectation manuelle (RG15).
 * (L'accès à /api/admin/** est déjà réservé au rôle ADMIN par SecurityConfig.)
 */
@Service
public class AdminSupervisionService {

    private final DemandeConsultationRepository demandeRepository;
    private final AffectationRepository affectationRepository;
    private final AffectationService affectationService;
    private final ExpertSelectionService expertSelectionService;
    private final DemandeStatutService demandeStatutService;

    public AdminSupervisionService(DemandeConsultationRepository demandeRepository,
            AffectationRepository affectationRepository,
            AffectationService affectationService,
            ExpertSelectionService expertSelectionService,
            DemandeStatutService demandeStatutService) {
        this.demandeRepository = demandeRepository;
        this.affectationRepository = affectationRepository;
        this.affectationService = affectationService;
        this.expertSelectionService = expertSelectionService;
        this.demandeStatutService = demandeStatutService;
    }

    @Transactional(readOnly = true)
    public List<DemandeSupervisionResponse> listerDemandes(StatutDemande statut) {

        List<DemandeConsultation> demandes = (statut == null)
                ? demandeRepository.findAllByOrderByDateCreationDesc()
                : demandeRepository.findByStatutOrderByDateCreationDesc(statut);

        return demandes.stream().map(this::versResume).toList();
    }

    @Transactional(readOnly = true)
    public List<AffectationResponse> historiqueAffectations(Long idDemande) {
        verifierExistence(idDemande);
        return affectationService.historiqueDemande(idDemande);
    }

    @Transactional(readOnly = true)
    public List<HistoriqueResponse> historiqueStatuts(Long idDemande) {
        verifierExistence(idDemande);
        return demandeStatutService.historique(idDemande);
    }

    /** Experts que l'on peut proposer pour cette demande (spécialité respectée, refus exclus). */
    @Transactional(readOnly = true)
    public List<ExpertCandidatResponse> expertsCandidats(Long idDemande) {

        DemandeConsultation demande = demandeRepository.findById(idDemande)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Demande introuvable."));

        Set<Long> exclus = affectationRepository.findExpertIdsByDemandeAndDecisionIn(idDemande,
                EnumSet.of(DecisionAffectation.REFUSEE, DecisionAffectation.EXPIREE));

        // Si la spécialité n'a pas pu être déterminée, l'administrateur voit tous les experts éligibles.
        List<ExpertAgricole> experts = expertSelectionService.expertsEligibles(demande.getSpecialite(), exclus);

        return experts.stream()
                .map(e -> new ExpertCandidatResponse(e.getIdUtilisateur(), e.getNom(), e.getPrenom(),
                        e.isDisponible(), expertSelectionService.chargeReelle(e.getIdUtilisateur())))
                .toList();
    }

    @Transactional
    public AffectationResponse affecterManuellement(Long idDemande, Long idExpert, String emailAdmin) {
        return affectationService.affecterManuellement(idDemande, idExpert, emailAdmin);
    }

    // ---------------------------------------------------------------------

    private DemandeSupervisionResponse versResume(DemandeConsultation d) {

        Optional<Affectation> courante = affectationRepository
                .findFirstByDemandeIdDemandeAndDecisionInOrderByDateAffectationDescIdAffectationDesc(
                        d.getIdDemande(), ExpertSelectionService.DECISIONS_ACTIVES);

        var agri = d.getAgriculteur();

        return new DemandeSupervisionResponse(
                d.getIdDemande(),
                d.getDateCreation(),
                d.getCulture(),
                d.getTypeProbleme(),
                d.getStatut(),
                d.getSpecialite() == null ? null : d.getSpecialite().getLibelle(),
                agri.getIdUtilisateur(),
                agri.getPrenom() + " " + agri.getNom(),
                courante.map(a -> a.getExpert().getIdUtilisateur()).orElse(null),
                courante.map(a -> a.getExpert().getPrenom() + " " + a.getExpert().getNom()).orElse(null),
                courante.map(Affectation::getDecision).orElse(null));
    }

    private void verifierExistence(Long idDemande) {
        if (!demandeRepository.existsById(idDemande)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Demande introuvable.");
        }
    }
}
