package com.agrilink.diagnostic.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.agrilink.diagnostic.entity.Echange;

public interface EchangeRepository extends JpaRepository<Echange, Long> {

    List<Echange> findByDossierDemandeIdDemandeOrderByDateEnvoiAscIdEchangeAsc(Long idDemande);
}
