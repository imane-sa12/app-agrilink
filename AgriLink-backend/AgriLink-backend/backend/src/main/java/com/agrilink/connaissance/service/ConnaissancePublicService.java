package com.agrilink.connaissance.service;

import java.util.List;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.connaissance.dto.CategorieResponse;
import com.agrilink.connaissance.dto.ContenuDetailResponse;
import com.agrilink.connaissance.dto.ContenuResumeResponse;
import com.agrilink.connaissance.entity.Contenu;
import com.agrilink.connaissance.enums.StatutContenu;
import com.agrilink.connaissance.enums.TypeContenu;
import com.agrilink.connaissance.repository.CategorieRepository;
import com.agrilink.connaissance.repository.ContenuRepository;

/**
 * Consultation de la bibliothèque. RG10 : on ne lit QUE les contenus PUBLISHED.
 * Le statut est imposé ici, jamais choisi par l'appelant.
 */
@Service
public class ConnaissancePublicService {

    private final ContenuRepository contenuRepository;
    private final CategorieRepository categorieRepository;

    public ConnaissancePublicService(ContenuRepository contenuRepository,
            CategorieRepository categorieRepository) {
        this.contenuRepository = contenuRepository;
        this.categorieRepository = categorieRepository;
    }

    @Transactional(readOnly = true)
    public List<CategorieResponse> categories() {
        return categorieRepository.findAllByOrderByLibelleAsc().stream().map(CategorieResponse::from).toList();
    }

    /**
     * Recherche par catégorie, type et mot-clé (titre ou texte).
     * Le filtrage se fait en mémoire : suffisant pour le volume du MVP.
     */
    @Transactional(readOnly = true)
    public List<ContenuResumeResponse> rechercher(Long categorieId, TypeContenu type, String motCle) {

        String q = (motCle == null || motCle.isBlank()) ? null : motCle.trim().toLowerCase(Locale.ROOT);

        return contenuRepository.findByStatutOrderByDateCreationDesc(StatutContenu.PUBLISHED).stream()
                .filter(c -> categorieId == null || c.getCategorie().getIdCategorie().equals(categorieId))
                .filter(c -> type == null || c.getType() == type)
                .filter(c -> q == null
                        || c.getTitre().toLowerCase(Locale.ROOT).contains(q)
                        || c.getCorps().toLowerCase(Locale.ROOT).contains(q))
                .map(ContenuResumeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ContenuDetailResponse consulter(Long idContenu) {

        Contenu contenu = contenuRepository.findById(idContenu)
                .filter(c -> c.getStatut() == StatutContenu.PUBLISHED)
                // 404 (et non 403) : on ne révèle pas l'existence d'un contenu non publié.
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contenu introuvable."));

        return ContenuDetailResponse.from(contenu);
    }
}
