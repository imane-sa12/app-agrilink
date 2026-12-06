import { DonneesMeteo, PieceJointe, StatutDemande } from './demande.model';

export type DecisionAffectation = 'EN_ATTENTE' | 'CONFIRMEE' | 'REFUSEE' | 'EXPIREE';
export type ModeAffectation = 'AUTOMATIQUE' | 'MANUELLE';

/** AffectationResponse (GET /api/expert/affectations, historique admin, PUT affecter). */
export interface Affectation {
  idAffectation: number;
  idDemande: number;
  idExpert: number;
  expertNom: string;
  dateAffectation: string;
  dateReponse: string | null;
  decision: DecisionAffectation;
  motifRefus: string | null;
  mode: ModeAffectation;
  culture: string;
  typeProbleme: string;
  description: string;
  dateApparition: string;
  statutDemande: StatutDemande;
}

/** EchangeResponse */
export interface Echange {
  idEchange: number;
  message: string;
  dateEnvoi: string;
  idAuteur: number;
  auteurNom: string;
  typeAuteur: 'AGRICULTEUR' | 'EXPERT';
}

/** RecommandationResponse */
export interface Recommandation {
  idRecommandation: number;
  contenu: string;
  dateEnvoi: string;
  idExpert: number;
  expertNom: string;
}

/** DossierResponse */
export interface Dossier {
  idDossier: number;
  idDemande: number;
  dateOuverture: string;
  synthese: string | null;
  statutDemande: StatutDemande;
  agriculteur: {
    nom: string; prenom: string; nomExploitation: string | null; superficie: number | null;
    region: string | null; province: string | null; commune: string | null; douar: string | null;
    latitude: number | null; longitude: number | null; precisionLocalisation: string | null;
  };
  probleme: {
    culture: string; typeProbleme: string; description: string;
    dateApparition: string; dateAggravation: string | null; localisation: string;
  };
  meteo: DonneesMeteo[];
  photos: PieceJointe[];
  echanges: Echange[];
  recommandations: Recommandation[];
}

/** DemandeSupervisionResponse (GET /api/admin/demandes) */
export interface DemandeSupervision {
  idDemande: number;
  dateCreation: string;
  culture: string;
  typeProbleme: string;
  statut: StatutDemande;
  specialite: string | null;
  idAgriculteur: number;
  agriculteurNom: string;
  idExpertActuel: number | null;
  expertActuelNom: string | null;
  decisionActuelle: DecisionAffectation | null;
}

/** ExpertCandidatResponse */
export interface ExpertCandidat {
  idExpert: number;
  nom: string;
  prenom: string;
  disponible: boolean;
  chargeReelle: number;
}
