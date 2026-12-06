export interface ExpertAdmin {
  idUtilisateur: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  bio: string | null;
  statutCompte: 'ACTIF' | 'INACTIF' | 'EN_ATTENTE_VALIDATION' | 'SUSPENDU';
  statutValidation: 'EN_ATTENTE' | 'VALIDE' | 'REFUSE';
  disponible: boolean;
  chargeActuelle: number | null;
  specialites: string[];
  dateCreation: string;
}
