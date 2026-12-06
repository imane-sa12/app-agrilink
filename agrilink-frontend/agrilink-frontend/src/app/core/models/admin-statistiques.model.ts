import { StatutDemande } from './demande.model';

export interface AdminStatistiques {
  expertsEnAttente: number;
  totalDemandes: number;
  demandesEnAttenteAttribution: number;
  contenusEnAttenteRevision: number;
  demandesParStatut: Partial<Record<StatutDemande, number>>;
}