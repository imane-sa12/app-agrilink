package com.agrilink.affectation.scheduler;

import java.time.LocalDateTime;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.agrilink.affectation.entity.DecisionAffectation;
import com.agrilink.affectation.repository.AffectationRepository;
import com.agrilink.affectation.service.AffectationService;

/**
 * Expire les affectations restées sans réponse trop longtemps.
 * (@EnableScheduling est déjà actif dans BackendApplication.)
 *
 * Les valeurs par défaut évitent de toucher application.properties (fichier de P1) :
 *   app.affectation.delai-confirmation-heures (24 par défaut)
 *   app.affectation.expiration-verification-ms (600000 = 10 min)
 */
@Component
public class AffectationExpirationScheduler {

    private static final Logger log = LoggerFactory.getLogger(AffectationExpirationScheduler.class);

    private final AffectationRepository affectationRepository;
    private final AffectationService affectationService;
    private final long delaiHeures;

    public AffectationExpirationScheduler(AffectationRepository affectationRepository,
            AffectationService affectationService,
            @Value("${app.affectation.delai-confirmation-heures:24}") long delaiHeures) {
        this.affectationRepository = affectationRepository;
        this.affectationService = affectationService;
        this.delaiHeures = delaiHeures;
    }

    @Scheduled(fixedDelayString = "${app.affectation.expiration-verification-ms:600000}",
            initialDelayString = "${app.affectation.expiration-initial-ms:120000}")
    public void expirerAffectationsSansReponse() {

        LocalDateTime limite = LocalDateTime.now().minusHours(delaiHeures);

        affectationRepository.findByDecisionAndDateAffectationBefore(DecisionAffectation.EN_ATTENTE, limite)
                .forEach(a -> {
                    try {
                        affectationService.expirer(a.getIdAffectation());
                    } catch (Exception e) {
                        // Une affectation en erreur ne doit pas bloquer les suivantes.
                        log.error("Expiration impossible pour l'affectation {}", a.getIdAffectation(), e);
                    }
                });
    }
}
