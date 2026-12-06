export type StatutDemande =
  | 'SUBMITTED'
  | 'EN_ATTENTE_D_ATTRIBUTION'
  | 'EN_ATTENTE_CONFIRMATION'
  | 'ASSIGNED'
  | 'IN_ANALYSIS'
  | 'WAITING_FOR_FARMER'
  | 'ADVICE_PROVIDED'
  | 'CLOSED'
  | 'CANCELLED';

/** DemandeRequest (POST /api/demandes) */
export interface DemandeRequest {
  typeProbleme: string;
  culture: string;
  description: string;
  dateApparition: string; // yyyy-MM-dd
  dateAggravation?: string | null;
  localisation: string;
  idDemandePrecedente?: number | null;
}

/** DemandeResponse */
export interface Demande {
  idDemande: number;
  dateCreation: string;
  typeProbleme: string;
  culture: string;
  description: string;
  dateApparition: string;
  dateAggravation: string | null;
  localisation: string;
  statut: StatutDemande;
  idDemandePrecedente: number | null;
}

/** HistoriqueResponse */
export interface HistoriqueStatut {
  idHistorique: number;
  ancienStatut: StatutDemande | null;
  nouveauStatut: StatutDemande;
  dateChangement: string;
  auteurId: number | null;
  auteurNom: string;
}

/** PieceJointeResponse */
export interface PieceJointe {
  idPieceJointe: number;
  nomOriginal: string;
  typeMime: string;
  taille: number;
  dateAjout: string;
}

/** DonneesMeteoResponse */
export interface DonneesMeteo {
  date: string;
  temperature: number | null;
  precipitations: number | null;
  humidite: number | null;
  vent: number | null;
}
