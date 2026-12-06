export interface AgriculteurProfile {
  idUtilisateur: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;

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
}

export interface UpdateAgriculteurProfileRequest {
  nom: string | null;
  prenom: string | null;
  telephone: string | null;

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
}