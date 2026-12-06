package com.agrilink.connaissance.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.agrilink.connaissance.entity.HistoriqueStatutContenu;

public interface HistoriqueStatutContenuRepository extends JpaRepository<HistoriqueStatutContenu, Long> {

    List<HistoriqueStatutContenu> findByContenuIdContenuOrderByDateChangementAscIdHistoriqueAsc(Long idContenu);
}
