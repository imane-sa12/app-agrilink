package com.agrilink.diagnostic.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.agrilink.diagnostic.entity.Recommandation;

public interface RecommandationRepository extends JpaRepository<Recommandation, Long> {

    List<Recommandation> findByDossierDemandeIdDemandeOrderByDateEnvoiAscIdRecommandationAsc(Long idDemande);

    // Utilisé par la clôture (RG7 : pas de clôture sans recommandation) - voir message à P1.
    boolean existsByDossierDemandeIdDemande(Long idDemande);
}
