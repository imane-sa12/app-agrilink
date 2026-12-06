package com.agrilink.connaissance.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.agrilink.connaissance.entity.Categorie;

public interface CategorieRepository extends JpaRepository<Categorie, Long> {

    boolean existsByLibelleIgnoreCase(String libelle);

    List<Categorie> findAllByOrderByLibelleAsc();
}
