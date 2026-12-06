package com.agrilink.connaissance.service;

import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.affectation.entity.DecisionAffectation;
import com.agrilink.affectation.repository.AffectationRepository;
import com.agrilink.connaissance.dto.ConsentementResponse;
import com.agrilink.connaissance.entity.ConsentementPartage;
import com.agrilink.connaissance.repository.ConsentementPartageRepository;
import com.agrilink.connaissance.repository.ContenuRepository;
import com.agrilink.demande.entity.DemandeConsultation;
import com.agrilink.demande.enums.StatutDemande;
import com.agrilink.diagnostic.service.AccesDemandeService;
import com.agrilink.notification.service.NotificationService;

/**
 * Consentement de l'agriculteur au partage de son problème résolu (RG16).
 */
@Service
public class ConsentementService {

    private static final Set<StatutDemande> STATUTS_AUTORISES =
            EnumSet.of(StatutDemande.ADVICE_PROVIDED, StatutDemande.CLOSED);

    private final ConsentementPartageRepository consentementRepository;
    private final ContenuRepository contenuRepository;
    private final AccesDemandeService accesDemandeService;
    private final AffectationRepository affectationRepository;
    private final NotificationService notificationService;

    public ConsentementService(ConsentementPartageRepository consentementRepository,
            ContenuRepository contenuRepository,
            AccesDemandeService accesDemandeService,
            AffectationRepository affectationRepository,
            NotificationService notificationService) {
        this.consentementRepository = consentementRepository;
        this.contenuRepository = contenuRepository;
        this.accesDemandeService = accesDemandeService;
        this.affectationRepository = affectationRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public ConsentementResponse enregistrer(Long idDemande, String emailAgriculteur, boolean accepte) {

        DemandeConsultation demande =
                accesDemandeService.autoriserAgriculteurProprietaire(idDemande, emailAgriculteur);

        if (!STATUTS_AUTORISES.contains(demande.getStatut())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Le consentement se donne une fois la recommandation transmise (statut : "
                            + demande.getStatut() + ").");
        }

        // Une fois un contenu créé à partir de ce consentement, on ne le change plus.
        if (contenuRepository.existsByDemandeOrigineIdDemande(idDemande)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Un contenu a déjà été préparé à partir de cette demande.");
        }

        ConsentementPartage consentement = consentementRepository.findByDemandeIdDemande(idDemande)
                .orElseGet(ConsentementPartage::new);

        consentement.setDemande(demande);
        consentement.setAgriculteur(demande.getAgriculteur());
        consentement.setAccepte(accepte);
        consentement.setDateDecision(LocalDateTime.now());
        consentementRepository.save(consentement);

        if (accepte) {
            affectationRepository.findFirstByDemandeIdDemandeAndDecision(idDemande, DecisionAffectation.CONFIRMEE)
                    .ifPresent(a -> notificationService.notifier(a.getExpert().getIdUtilisateur(), "VALIDATION",
                            "L'agriculteur accepte le partage de sa demande #" + idDemande
                                    + " dans la bibliothèque."));
        }

        return ConsentementResponse.from(consentement);
    }

    @Transactional(readOnly = true)
    public ConsentementResponse consulter(Long idDemande, String emailAgriculteur) {

        accesDemandeService.autoriserAgriculteurProprietaire(idDemande, emailAgriculteur);

        return consentementRepository.findByDemandeIdDemande(idDemande)
                .map(ConsentementResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Aucune décision enregistrée pour cette demande."));
    }
}
