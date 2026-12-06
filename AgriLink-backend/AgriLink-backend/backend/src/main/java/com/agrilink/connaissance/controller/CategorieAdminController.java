package com.agrilink.connaissance.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.agrilink.connaissance.dto.CategorieRequest;
import com.agrilink.connaissance.dto.CategorieResponse;
import com.agrilink.connaissance.service.CategorieService;

import jakarta.validation.Valid;

/** Espace administrateur : gestion des catégories. */
@RestController
@RequestMapping("/api/admin/categories")
@PreAuthorize("hasRole('ADMIN')")
public class CategorieAdminController {

    private final CategorieService categorieService;

    public CategorieAdminController(CategorieService categorieService) {
        this.categorieService = categorieService;
    }

    @GetMapping
    public List<CategorieResponse> lister() {
        return categorieService.lister();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CategorieResponse creer(@Valid @RequestBody CategorieRequest request) {
        return categorieService.creer(request.libelle());
    }

    @PutMapping("/{id}")
    public CategorieResponse renommer(@PathVariable Long id, @Valid @RequestBody CategorieRequest request) {
        return categorieService.renommer(id, request.libelle());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long id) {
        categorieService.supprimer(id);
    }
}
