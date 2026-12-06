package com.agrilink.affectation.listener;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.agrilink.affectation.dto.AiSpecialiteResponse;
import com.agrilink.affectation.service.AffectationService;
import com.agrilink.affectation.service.SpecialiteAiService;
import com.agrilink.demande.entity.DemandeConsultation;
import com.agrilink.demande.event.DemandeCreeeEvent;
import com.agrilink.demande.repository.DemandeConsultationRepository;
import com.agrilink.diagnostic.service.DossierService;

/**
 * Écoute DemandeCreeeEvent (publié par P1) : crée le dossier de diagnostic puis
 * lance l'affectation automatique.
 *
 * Ce listener n'est volontairement PAS transactionnel : l'appel à l'IA est un appel
 * réseau lent et ne doit pas garder une transaction (donc des verrous) ouverte.
 * Les écritures se font dans des méthodes de service REQUIRES_NEW (piège connu :
 * après AFTER_COMMIT, sans nouvelle transaction les écritures seraient perdues).
 */
@Component
public class DemandeCreeeEventListener {

    private static final Logger log = LoggerFactory.getLogger(DemandeCreeeEventListener.class);

    private final DemandeConsultationRepository demandeRepository;
    private final SpecialiteAiService specialiteAiService;
    private final AffectationService affectationService;
    private final DossierService dossierService;

    public DemandeCreeeEventListener(DemandeConsultationRepository demandeRepository,
            SpecialiteAiService specialiteAiService,
            AffectationService affectationService,
            DossierService dossierService) {
        this.demandeRepository = demandeRepository;
        this.specialiteAiService = specialiteAiService;
        this.affectationService = affectationService;
        this.dossierService = dossierService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void traiterDemande(DemandeCreeeEvent event) {

        Long idDemande = event.idDemande();

        // 1. Dossier de diagnostic (RG19 : une erreur ici ne doit rien bloquer).
        try {
            dossierService.creerPourDemande(idDemande);
        } catch (Exception e) {
            log.warn("Création du dossier impossible pour la demande {}", idDemande, e);
        }

        DemandeConsultation demande = demandeRepository.findById(idDemande).orElse(null);
        if (demande == null) {
            return;
        }

        // 2. Spécialité (IA). En cas d'erreur, resultat reste null -> l'admin décidera.
        AiSpecialiteResponse resultat = null;
        try {
            resultat = specialiteAiService.determinerSpecialite(demande);
        } catch (Exception e) {
            log.warn("Détermination IA impossible pour la demande {}", idDemande, e);
        }

        // 3. Affectation. Si tout plante, la demande passe en attente + alerte admin (RG15).
        try {
            affectationService.orienterDemande(idDemande, resultat);
        } catch (Exception e) {
            log.error("Orientation impossible pour la demande {}", idDemande, e);
            try {
                affectationService.mettreEnAttenteApresEchec(idDemande);
            } catch (Exception secours) {
                log.error("Mise en attente impossible pour la demande {}", idDemande, secours);
            }
        }
    }
}
