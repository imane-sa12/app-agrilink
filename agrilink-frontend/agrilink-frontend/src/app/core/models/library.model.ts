/** DTO du module Connaissances (backend : com.agrilink.connaissance). */
export type StatutContenu = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'REJECTED' | 'ARCHIVED';
export type TypeContenu = 'ARTICLE' | 'RECOMMANDATION' | 'GUIDE' | 'ALERTE' | 'PROBLEME_RESOLU';

/** CategorieResponse */
export interface Categorie { idCategorie: number; libelle: string; }

/** ContenuResumeResponse (liste publique) */
export interface ContenuResume {
  idContenu: number;
  titre: string;
  extrait: string;
  type: TypeContenu;
  categorie: string;
  auteurNom: string;
  dateCreation: string;
}

/** ContenuDetailResponse (détail public, PUBLISHED uniquement) */
export interface ContenuDetail {
  idContenu: number;
  titre: string;
  corps: string;
  type: TypeContenu;
  idCategorie: number;
  categorie: string;
  auteurNom: string;
  dateCreation: string;
}

/** ContenuGestionResponse (expert et admin) */
export interface ContenuGestion {
  idContenu: number;
  titre: string;
  corps: string;
  type: TypeContenu;
  statut: StatutContenu;
  idCategorie: number;
  categorie: string;
  idAuteur: number;
  auteurNom: string;
  dateCreation: string;
  idDemandeOrigine: number | null;
}

/** HistoriqueContenuResponse */
export interface HistoriqueContenu {
  ancienStatut: StatutContenu | null;
  nouveauStatut: StatutContenu;
  dateChangement: string;
  idAuteur: number;
  auteurNom: string;
  motif: string | null;
}

/** ContenuRequest */
export interface ContenuRequest { titre: string; corps: string; type: TypeContenu; categorieId: number; }

/** ProblemeResoluRequest */
export interface ProblemeResoluRequest { demandeId: number; titre: string; categorieId: number; }

/** ConsentementResponse */
export interface Consentement { idDemande: number; accepte: boolean; dateDecision: string; }
