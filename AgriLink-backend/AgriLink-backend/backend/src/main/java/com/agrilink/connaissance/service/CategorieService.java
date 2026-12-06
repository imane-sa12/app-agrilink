package com.agrilink.connaissance.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.connaissance.dto.CategorieResponse;
import com.agrilink.connaissance.entity.Categorie;
import com.agrilink.connaissance.repository.CategorieRepository;
import com.agrilink.connaissance.repository.ContenuRepository;

/** Gestion des catégories de la bibliothèque (administrateur). */
@Service
public class CategorieService {

    private final CategorieRepository categorieRepository;
    private final ContenuRepository contenuRepository;

    public CategorieService(CategorieRepository categorieRepository, ContenuRepository contenuRepository) {
        this.categorieRepository = categorieRepository;
        this.contenuRepository = contenuRepository;
    }

    @Transactional(readOnly = true)
    public List<CategorieResponse> lister() {
        return categorieRepository.findAllByOrderByLibelleAsc().stream().map(CategorieResponse::from).toList();
    }

    @Transactional
    public CategorieResponse creer(String libelle) {
        String propre = libelle.trim();
        if (categorieRepository.existsByLibelleIgnoreCase(propre)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cette catégorie existe déjà.");
        }
        return CategorieResponse.from(categorieRepository.save(new Categorie(propre)));
    }

    @Transactional
    public CategorieResponse renommer(Long id, String libelle) {
        Categorie categorie = trouver(id);
        String propre = libelle.trim();
        if (!categorie.getLibelle().equalsIgnoreCase(propre)
                && categorieRepository.existsByLibelleIgnoreCase(propre)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cette catégorie existe déjà.");
        }
        categorie.setLibelle(propre);
        return CategorieResponse.from(categorieRepository.save(categorie));
    }

    @Transactional
    public void supprimer(Long id) {
        Categorie categorie = trouver(id);
        if (contenuRepository.existsByCategorieIdCategorie(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cette catégorie est utilisée par des contenus : elle ne peut pas être supprimée.");
        }
        categorieRepository.delete(categorie);
    }

    private Categorie trouver(Long id) {
        return categorieRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Catégorie introuvable."));
    }
}
