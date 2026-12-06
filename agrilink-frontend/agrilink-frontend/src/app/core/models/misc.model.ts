export type TypeNotification =
  | 'AFFECTATION'
  | 'REFUS'
  | 'RECOMMANDATION'
  | 'VALIDATION'
  | 'CLOTURE'
  | 'DEMANDE_INFO';

/** NotificationResponse */
export interface Notification {
  idNotification: number;
  message: string;
  typeNotification: TypeNotification;
  dateEnvoi: string;
  lue: boolean;
}

/** SpecialiteResponse */
export interface Specialite {
  idSpecialite: number;
  libelle: string;
  description: string | null;
}

/** ExpertProfileResponse */
export interface ExpertProfile {
  idUtilisateur: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  bio: string | null;
  statutValidation: string;
  disponible: boolean;
  chargeActuelle: number;
}

/** UpdateExpertProfileRequest */
export interface UpdateExpertProfileRequest {
  bio?: string | null;
  disponible?: boolean | null;
}

/** ExpertEnAttenteDTO */
export interface ExpertEnAttente {
  idUtilisateur: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  bio: string | null;
}
