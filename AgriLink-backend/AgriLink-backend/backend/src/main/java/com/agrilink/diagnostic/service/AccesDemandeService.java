package com.agrilink.diagnostic.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.affectation.entity.DecisionAffectation;
import com.agrilink.affectation.repository.AffectationRepository;
import com.agrilink.auth.repository.PersonneRepository;
import com.agrilink.demande.entity.DemandeConsultation;
import com.agrilink.demande.repository.DemandeConsultationRepository;

/**
 * Contrôle d'accès à une demande / un dossier (RG5) :
 *  - un agriculteur ne voit que SES demandes ;
 *  - un expert ne voit que les dossiers dont il a CONFIRMÉ l'affectation ;
 *  - l'administrateur voit tout.
 *
 * Toutes les règles d'accès sont ici, pour ne pas les disperser dans les controllers.
 * Les méthodes sont appelées depuis des services @Transactional.
 */
@Service
public class AccesDemandeService {

    private final DemandeConsultationRepository demandeRepository;
    private final AffectationRepository affectationRepository;
    private final PersonneRepository personneRepository;

    public AccesDemandeService(DemandeConsultationRepository demandeRepository,
            AffectationRepository affectationRepository,
            PersonneRepository personneRepository) {
        this.demandeRepository = demandeRepository;
        this.affectationRepository = affectationRepository;
        this.personneRepository = personneRepository;
    }

    /** Extrait le rôle (EXPERT, AGRICULTEUR, ADMIN) de l'utilisateur connecté. */
    public static String roleDe(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .filter(a -> a.startsWith("ROLE_"))
                .map(a -> a.substring("ROLE_".length()))
                .findFirst()
                .orElse("");
    }

    public DemandeConsultation autoriserLecture(Long idDemande, String email, String role) {

        DemandeConsultation demande = trouver(idDemande);

        boolean autorise = switch (role) {
            case "ADMIN" -> true;
            case "AGRICULTEUR" -> demande.getAgriculteur().getEmail().equalsIgnoreCase(email);
            case "EXPERT" -> affectationRepository.existsByDemandeIdDemandeAndExpertEmailAndDecision(
                    idDemande, email, DecisionAffectation.CONFIRMEE);
            default -> false;
        };

        if (!autorise) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Accès refusé à cette demande.");
        }
        return demande;
    }

    public DemandeConsultation autoriserExpertAffecte(Long idDemande, String emailExpert) {

        DemandeConsultation demande = trouver(idDemande);

        if (!affectationRepository.existsByDemandeIdDemandeAndExpertEmailAndDecision(
                idDemande, emailExpert, DecisionAffectation.CONFIRMEE)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Cette demande ne vous est pas attribuée (ou vous ne l'avez pas confirmée).");
        }
        return demande;
    }

    public DemandeConsultation autoriserAgriculteurProprietaire(Long idDemande, String emailAgriculteur) {

        DemandeConsultation demande = trouver(idDemande);

        if (!demande.getAgriculteur().getEmail().equalsIgnoreCase(emailAgriculteur)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette demande ne vous appartient pas.");
        }
        return demande;
    }

    public Long idPersonne(String email) {
        return personneRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Utilisateur inconnu."))
                .getIdUtilisateur();
    }

    private DemandeConsultation trouver(Long idDemande) {
        return demandeRepository.findById(idDemande)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Demande introuvable."));
    }
}
