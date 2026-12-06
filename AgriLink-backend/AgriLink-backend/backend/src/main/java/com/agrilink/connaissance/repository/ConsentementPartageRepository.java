package com.agrilink.connaissance.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.agrilink.connaissance.entity.ConsentementPartage;

public interface ConsentementPartageRepository extends JpaRepository<ConsentementPartage, Long> {

    Optional<ConsentementPartage> findByDemandeIdDemande(Long idDemande);
}
