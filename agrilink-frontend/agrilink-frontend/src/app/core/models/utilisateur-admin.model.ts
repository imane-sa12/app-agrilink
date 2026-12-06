export interface UtilisateurAdmin {
  idUtilisateur: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  role: 'ADMIN' | 'EXPERT' | 'AGRICULTEUR';
  statutCompte:
    | 'ACTIF'
    | 'INACTIF'
    | 'EN_ATTENTE_VALIDATION'
    | 'SUSPENDU';
  dateCreation: string;
}

export interface UtilisateurDetailAdmin extends UtilisateurAdmin {
  nomExploitation: string | null;
  superficie: number | null;
  modeLocalisation: string | null;
  region: string | null;
  province: string | null;
  commune: string | null;
  douar: string | null;
  latitude: number | null;
  longitude: number | null;
  precisionLocalisation: string | null;

  bio: string | null;
  statutValidation: string | null;
  disponible: boolean | null;
  chargeActuelle: number | null;
  specialites: string[];
}