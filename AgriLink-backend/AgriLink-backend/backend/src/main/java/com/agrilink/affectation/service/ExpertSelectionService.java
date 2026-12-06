package com.agrilink.affectation.service;

import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.stereotype.Service;

import com.agrilink.affectation.entity.DecisionAffectation;
import com.agrilink.affectation.repository.AffectationRepository;
import com.agrilink.auth.entity.ExpertAgricole;
import com.agrilink.auth.enums.StatutCompte;
import com.agrilink.auth.enums.StatutValidation;
import com.agrilink.auth.repository.ExpertAgricoleRepository;
import com.agrilink.demande.enums.StatutDemande;
import com.agrilink.expert.entity.Specialite;

/**
 * Choisit l'expert à qui proposer une demande (RG1, RG4, RG12, RG14).
 */
@Service
public class ExpertSelectionService {

    // Une affectation "active" compte dans la charge de l'expert.
    public static final Set<DecisionAffectation> DECISIONS_ACTIVES =
            EnumSet.of(DecisionAffectation.EN_ATTENTE, DecisionAffectation.CONFIRMEE);

    // Une demande terminée ne compte plus dans la charge.
    public static final Set<StatutDemande> STATUTS_TERMINES =
            EnumSet.of(StatutDemande.CLOSED, StatutDemande.CANCELLED);

    private final ExpertAgricoleRepository expertRepository;
    private final AffectationRepository affectationRepository;

    public ExpertSelectionService(ExpertAgricoleRepository expertRepository,
            AffectationRepository affectationRepository) {
        this.expertRepository = expertRepository;
        this.affectationRepository = affectationRepository;
    }

    // RG1 / RG12 : compte validé par l'administrateur ET compte actif.
    public boolean estValideEtActif(ExpertAgricole expert) {
        return expert.getStatutValidation() == StatutValidation.VALIDE
                && expert.getStatutCompte() == StatutCompte.ACTIF;
    }

    // Éligible à l'affectation automatique : valide, actif ET disponible.
    public boolean estEligible(ExpertAgricole expert) {
        return estValideEtActif(expert) && expert.isDisponible();
    }

    public long chargeReelle(Long idExpert) {
        return affectationRepository.compterActives(idExpert, DECISIONS_ACTIVES, STATUTS_TERMINES);
    }

    /**
     * Experts éligibles, du moins chargé au plus chargé.
     *
     * @param specialite spécialité demandée (null = toutes)
     * @param exclus     ids des experts à ne pas proposer (RG14)
     */
    public List<ExpertAgricole> expertsEligibles(Specialite specialite, Set<Long> exclus) {

        List<ExpertAgricole> candidats = (specialite == null)
                ? expertRepository.findAll()
                : expertRepository.findBySpecialitesContainingAndDisponibleTrue(specialite);

        return candidats.stream()
                .filter(this::estEligible)
                .filter(e -> exclus == null || !exclus.contains(e.getIdUtilisateur()))
                .map(e -> new Candidat(e, chargeReelle(e.getIdUtilisateur())))
                .sorted(Comparator.comparingLong(Candidat::charge)
                        .thenComparing(c -> c.expert().getIdUtilisateur()))
                .map(Candidat::expert)
                .toList();
    }

    public Optional<ExpertAgricole> selectionnerExpert(Specialite specialite, Set<Long> exclus) {
        return expertsEligibles(specialite, exclus).stream().findFirst();
    }

    private record Candidat(ExpertAgricole expert, long charge) {
    }
}
