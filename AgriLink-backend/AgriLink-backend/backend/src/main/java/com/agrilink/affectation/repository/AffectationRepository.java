package com.agrilink.affectation.repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.agrilink.affectation.entity.Affectation;
import com.agrilink.affectation.entity.DecisionAffectation;
import com.agrilink.demande.enums.StatutDemande;

public interface AffectationRepository extends JpaRepository<Affectation, Long> {

    // Historique des tentatives d'une demande, de la plus ancienne à la plus récente.
    List<Affectation> findByDemandeIdDemandeOrderByDateAffectationAscIdAffectationAsc(Long idDemande);

    // Affectation en cours (en attente ou confirmée) d'une demande.
    Optional<Affectation> findFirstByDemandeIdDemandeAndDecisionInOrderByDateAffectationDescIdAffectationDesc(
            Long idDemande, Collection<DecisionAffectation> decisions);

    // Pour savoir si un expert a une affectation donnée sur une demande (contrôle RG5).
    boolean existsByDemandeIdDemandeAndExpertEmailAndDecision(
            Long idDemande, String emailExpert, DecisionAffectation decision);

    Optional<Affectation> findFirstByDemandeIdDemandeAndDecision(Long idDemande, DecisionAffectation decision);

    List<Affectation> findByExpertIdUtilisateurOrderByDateAffectationDescIdAffectationDesc(Long idExpert);

    // Affectations en attente depuis trop longtemps (expiration).
    List<Affectation> findByDecisionAndDateAffectationBefore(DecisionAffectation decision, LocalDateTime limite);

    // RG14 : experts à ne plus proposer pour cette demande.
    @Query("select a.expert.idUtilisateur from Affectation a "
            + "where a.demande.idDemande = :idDemande and a.decision in :decisions")
    Set<Long> findExpertIdsByDemandeAndDecisionIn(@Param("idDemande") Long idDemande,
            @Param("decisions") Collection<DecisionAffectation> decisions);

    // Charge réelle d'un expert : demandes non terminées pour lesquelles il est sollicité ou confirmé.
    @Query("select count(a) from Affectation a "
            + "where a.expert.idUtilisateur = :idExpert and a.decision in :decisions "
            + "and a.demande.statut not in :statutsTermines")
    long compterActives(@Param("idExpert") Long idExpert,
            @Param("decisions") Collection<DecisionAffectation> decisions,
            @Param("statutsTermines") Collection<StatutDemande> statutsTermines);
}
