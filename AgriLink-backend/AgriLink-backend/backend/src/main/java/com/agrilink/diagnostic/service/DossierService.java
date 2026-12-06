package com.agrilink.diagnostic.service;

import java.util.EnumSet;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.agrilink.auth.entity.Agriculteur;
import com.agrilink.demande.entity.DemandeConsultation;
import com.agrilink.demande.enums.StatutDemande;
import com.agrilink.demande.repository.DemandeConsultationRepository;
import com.agrilink.diagnostic.dto.DossierResponse;
import com.agrilink.diagnostic.dto.DossierResponse.AgriculteurInfo;
import com.agrilink.diagnostic.dto.DossierResponse.ProblemeInfo;
import com.agrilink.diagnostic.dto.EchangeResponse;
import com.agrilink.diagnostic.dto.RecommandationResponse;
import com.agrilink.diagnostic.entity.DossierDiagnostic;
import com.agrilink.diagnostic.repository.DossierDiagnosticRepository;
import com.agrilink.diagnostic.repository.EchangeRepository;
import com.agrilink.diagnostic.repository.RecommandationRepository;
import com.agrilink.meteo.dto.DonneesMeteoResponse;
import com.agrilink.meteo.repository.DonneesMeteoRepository;
import com.agrilink.piecejointe.dto.PieceJointeResponse;
import com.agrilink.piecejointe.repository.PieceJointeRepository;

/**
 * Dossier de diagnostic : création (à la demande ou via l'événement) et consultation.
 */
@Service
public class DossierService {

    // Statuts pendant lesquels l'expert peut rédiger/modifier sa synthèse (RG8 : pas après clôture).
    private static final Set<StatutDemande> STATUTS_SYNTHESE_MODIFIABLE = EnumSet.of(
            StatutDemande.IN_ANALYSIS, StatutDemande.WAITING_FOR_FARMER, StatutDemande.ADVICE_PROVIDED);

    private final DossierDiagnosticRepository dossierRepository;
    private final DemandeConsultationRepository demandeRepository;
    private final DonneesMeteoRepository meteoRepository;
    private final PieceJointeRepository pieceJointeRepository;
    private final EchangeRepository echangeRepository;
    private final RecommandationRepository recommandationRepository;
    private final AccesDemandeService accesDemandeService;

    public DossierService(DossierDiagnosticRepository dossierRepository,
            DemandeConsultationRepository demandeRepository,
            DonneesMeteoRepository meteoRepository,
            PieceJointeRepository pieceJointeRepository,
            EchangeRepository echangeRepository,
            RecommandationRepository recommandationRepository,
            AccesDemandeService accesDemandeService) {
        this.dossierRepository = dossierRepository;
        this.demandeRepository = demandeRepository;
        this.meteoRepository = meteoRepository;
        this.pieceJointeRepository = pieceJointeRepository;
        this.echangeRepository = echangeRepository;
        this.recommandationRepository = recommandationRepository;
        this.accesDemandeService = accesDemandeService;
    }

    /**
     * Appelée par le listener de DemandeCreeeEvent (nouvelle transaction obligatoire).
     * Sans effet si le dossier existe déjà (le module météo peut l'avoir créé).
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void creerPourDemande(Long idDemande) {

        if (dossierRepository.findByDemandeIdDemande(idDemande).isPresent()) {
            return;
        }

        demandeRepository.findById(idDemande).ifPresent(this::creer);
    }

    /** Retourne le dossier de la demande, en le créant s'il n'existe pas encore. */
    @Transactional
    public DossierDiagnostic obtenirOuCreer(DemandeConsultation demande) {
        return dossierRepository.findByDemandeIdDemande(demande.getIdDemande())
                .orElseGet(() -> creer(demande));
    }

    @Transactional
    public DossierResponse consulter(Long idDemande, String email, String role) {

        DemandeConsultation demande = accesDemandeService.autoriserLecture(idDemande, email, role);
        DossierDiagnostic dossier = obtenirOuCreer(demande);

        return construire(dossier, demande);
    }

    @Transactional
    public DossierResponse mettreAJourSynthese(Long idDemande, String emailExpert, String synthese) {

        DemandeConsultation demande = accesDemandeService.autoriserExpertAffecte(idDemande, emailExpert);

        if (!STATUTS_SYNTHESE_MODIFIABLE.contains(demande.getStatut())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "La synthèse ne peut pas être modifiée à ce stade (statut : " + demande.getStatut() + ").");
        }

        DossierDiagnostic dossier = obtenirOuCreer(demande);
        dossier.setSynthese(synthese.trim());
        dossierRepository.save(dossier);

        return construire(dossier, demande);
    }

    // ---------------------------------------------------------------------

    private DossierDiagnostic creer(DemandeConsultation demande) {
        DossierDiagnostic dossier = new DossierDiagnostic();
        dossier.setDemande(demande);
        return dossierRepository.save(dossier);
    }

    private DossierResponse construire(DossierDiagnostic dossier, DemandeConsultation demande) {

        Long idDemande = demande.getIdDemande();
        Agriculteur a = demande.getAgriculteur();
        Long idAgriculteur = a.getIdUtilisateur();

        AgriculteurInfo agriculteur = new AgriculteurInfo(a.getNom(), a.getPrenom(), a.getNomExploitation(),
                a.getSuperficie(), a.getRegion(), a.getProvince(), a.getCommune(), a.getDouar(),
                a.getLatitude(), a.getLongitude(), a.getPrecisionLocalisation());

        ProblemeInfo probleme = new ProblemeInfo(demande.getCulture(), demande.getTypeProbleme(),
                demande.getDescription(), demande.getDateApparition(), demande.getDateAggravation(),
                demande.getLocalisation());

        List<DonneesMeteoResponse> meteo = meteoRepository.findByDemandeIdDemandeOrderByDateAsc(idDemande)
                .stream().map(DonneesMeteoResponse::from).toList();

        List<PieceJointeResponse> photos = pieceJointeRepository
                .findByDemande_IdDemandeOrderByDateAjoutDesc(idDemande)
                .stream().map(PieceJointeResponse::from).toList();

        List<EchangeResponse> echanges = echangeRepository
                .findByDossierDemandeIdDemandeOrderByDateEnvoiAscIdEchangeAsc(idDemande)
                .stream().map(e -> EchangeResponse.from(e, idAgriculteur)).toList();

        List<RecommandationResponse> recommandations = recommandationRepository
                .findByDossierDemandeIdDemandeOrderByDateEnvoiAscIdRecommandationAsc(idDemande)
                .stream().map(RecommandationResponse::from).toList();

        return new DossierResponse(dossier.getIdDossier(), idDemande, dossier.getDateOuverture(),
                dossier.getSynthese(), demande.getStatut(), agriculteur, probleme, meteo, photos,
                echanges, recommandations);
    }
}
