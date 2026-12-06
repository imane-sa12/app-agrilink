
export interface AgriculteurAdmin {
  idUtilisateur: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  statutCompte: 'ACTIF' | 'INACTIF' | 'EN_ATTENTE_VALIDATION' | 'SUSPENDU';
  dateCreation: string;

  nomExploitation: string | null;
  superficie: number | null;
  modeLocalisation: string | null;
  region: string | null;
  province: string | null;
  commune: string | null;
  douar: string | null;
  latitude: number | null;
  longitude: number | null;
}
