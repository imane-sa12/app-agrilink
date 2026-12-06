import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StatutDemande } from '../models/demande.model';
import { Dossier, Echange, Recommandation } from '../models/diagnostic.model';

/**
 * Dossier de diagnostic, échanges et recommandations.
 * Lecture : EXPERT, AGRICULTEUR et ADMIN (/api/dossiers/**, contrôle RG5 côté serveur).
 */
@Injectable({ providedIn: 'root' })
export class DiagnosticService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  dossier(idDemande: number): Observable<Dossier> {
    return this.http.get<Dossier>(`${this.api}/dossiers/demandes/${idDemande}`);
  }
  echanges(idDemande: number): Observable<Echange[]> {
    return this.http.get<Echange[]>(`${this.api}/dossiers/demandes/${idDemande}/echanges`);
  }
  recommandations(idDemande: number): Observable<Recommandation[]> {
    return this.http.get<Recommandation[]>(`${this.api}/dossiers/demandes/${idDemande}/recommandations`);
  }

  // --- Expert ---
  demarrerAnalyse(idDemande: number): Observable<{ idDemande: number; statut: StatutDemande }> {
    return this.http.put<{ idDemande: number; statut: StatutDemande }>(
      `${this.api}/expert/demandes/${idDemande}/demarrer-analyse`, null);
  }
  modifierSynthese(idDemande: number, synthese: string): Observable<Dossier> {
    return this.http.put<Dossier>(`${this.api}/expert/demandes/${idDemande}/synthese`, { synthese });
  }
  demanderInformation(idDemande: number, message: string): Observable<Echange> {
    return this.http.post<Echange>(`${this.api}/expert/demandes/${idDemande}/echanges`, { message });
  }
  ajouterRecommandation(idDemande: number, contenu: string): Observable<Recommandation> {
    return this.http.post<Recommandation>(`${this.api}/expert/demandes/${idDemande}/recommandations`, { contenu });
  }

  // --- Agriculteur ---
  repondre(idDemande: number, message: string): Observable<Echange> {
    return this.http.post<Echange>(`${this.api}/agriculteur/demandes/${idDemande}/echanges`, { message });
  }
}
