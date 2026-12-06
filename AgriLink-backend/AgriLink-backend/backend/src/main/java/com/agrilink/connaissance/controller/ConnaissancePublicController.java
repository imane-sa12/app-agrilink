package com.agrilink.connaissance.controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import com.agrilink.connaissance.dto.CategorieResponse;
import com.agrilink.connaissance.dto.ContenuDetailResponse;
import com.agrilink.connaissance.dto.ContenuResumeResponse;
import com.agrilink.connaissance.enums.TypeContenu;
import com.agrilink.connaissance.service.ConnaissancePublicService;

/**
 * Bibliothèque publique (lecture seule, contenus PUBLISHED uniquement - RG10).
 * ATTENTION : pour qu'elle soit accessible SANS connexion, P1 doit autoriser
 * GET /api/public/** dans SecurityConfig (voir message à P1).
 */
@RestController
@RequestMapping("/api/public/connaissances")
public class ConnaissancePublicController {

    private final ConnaissancePublicService publicService;

    public ConnaissancePublicController(ConnaissancePublicService publicService) {
        this.publicService = publicService;
    }

    @GetMapping("/categories")
    public List<CategorieResponse> categories() {
        return publicService.categories();
    }

    // Exemple : /api/public/connaissances?q=olivier&categorieId=2&type=GUIDE
    @GetMapping
    public List<ContenuResumeResponse> rechercher(@RequestParam(required = false) Long categorieId,
            @RequestParam(required = false) TypeContenu type,
            @RequestParam(required = false) String q) {
        return publicService.rechercher(categorieId, type, q);
    }

    @GetMapping("/{id}")
    public ContenuDetailResponse consulter(@PathVariable Long id) {
        return publicService.consulter(id);
    }
}
