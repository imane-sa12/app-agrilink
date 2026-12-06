package com.agrilink.connaissance.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.agrilink.connaissance.entity.Contenu;
import com.agrilink.connaissance.enums.StatutContenu;

public interface ContenuRepository extends JpaRepository<Contenu, Long> {

    List<Contenu> findByStatutOrderByDateCreationDesc(StatutContenu statut);

    List<Contenu> findAllByOrderByDateCreationDesc();

    List<Contenu> findByAuteurIdUtilisateurOrderByDateCreationDesc(Long idAuteur);

    boolean existsByCategorieIdCategorie(Long idCategorie);

    boolean existsByDemandeOrigineIdDemande(Long idDemande);
}
