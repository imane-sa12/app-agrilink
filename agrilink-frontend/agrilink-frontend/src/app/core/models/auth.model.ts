export type Role = 'AGRICULTEUR' | 'EXPERT' | 'ADMIN';

export type ModeLocalisation = 'GPS' | 'CARTE' | 'RECHERCHE' | 'SAISIE_MANUELLE';

/** Réponse de POST /api/auth/connexion (ConnexionResponse). */
export interface Session {
  idUtilisateur: number;
  nom: string;
  prenom: string;
  email: string;
  role: Role;
  token: string;
}

export interface ConnexionRequest {
  email: string;
  motDePasse: string;
}

/** InscriptionAgriculteurRequest */
export interface InscriptionAgriculteurRequest {
  nom: string;
  prenom: string;
  email: string;
  motDePasse: string;
  telephone: string;
  nomExploitation: string;
  superficie: number | null;
  modeLocalisation: ModeLocalisation | null;
  region: string | null;
  province: string | null;
  commune: string | null;
  douar: string | null;
  latitude: number | null;
  longitude: number | null;
  precisionLocalisation: string | null;
}

/** InscriptionExpertRequest */
export interface InscriptionExpertRequest {
  nom: string;
  prenom: string;
  email: string;
  motDePasse: string;
  telephone: string;
  bio: string;
}
