import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ExpertEnAttente } from '../models/misc.model';
import { StatutDemande, HistoriqueStatut } from '../models/demande.model';
import { Affectation, DemandeSupervision, Dossier, ExpertCandidat } from '../models/diagnostic.model';
import {
  UtilisateurAdmin,
  UtilisateurDetailAdmin,
} from '../models/utilisateur-admin.model';
import { AgriculteurAdmin } from '../models/agriculteur-admin.model';
import { ExpertAdmin } from '../models/expert-admin.model';
import { AdminStatistiques } from '../models/admin-statistiques.model';

/** Endpoints réels : /api/admin/** (rôle ADMIN). Les réponses d'action sont du texte brut. */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/admin`;

  expertsEnAttente(): Observable<ExpertEnAttente[]> {
    return this.http.get<ExpertEnAttente[]>(`${this.base}/experts/en-attente`);
  }
  validerExpert(id: number) { return this.action(`experts/${id}/valider`); }
  refuserExpert(id: number) { return this.action(`experts/${id}/refuser`); }
  desactiver(id: number) { return this.action(`comptes/${id}/desactiver`); }
  reactiver(id: number) { return this.action(`comptes/${id}/reactiver`); }
  // Réexaminer un expert précédemment refusé
  reexaminerEtValider(id: number) {
    return this.action(`experts/${id}/reexaminer/valider`);
  }
  suspendre(id: number) { return this.action(`comptes/${id}/suspendre`); }
  leverSuspension(id: number) { return this.action(`comptes/${id}/lever-suspension`); }


  // --- Supervision des demandes : /api/admin/demandes ---
  demandes(statut?: StatutDemande | ''): Observable<DemandeSupervision[]> {
    const params = statut ? new HttpParams().set('statut', statut) : new HttpParams();
    return this.http.get<DemandeSupervision[]>(`${this.base}/demandes`, { params });
  }
  dossier(id: number): Observable<Dossier> {
    return this.http.get<Dossier>(`${this.base}/demandes/${id}/dossier`);
  }
  historiqueStatuts(id: number): Observable<HistoriqueStatut[]> {
    return this.http.get<HistoriqueStatut[]>(`${this.base}/demandes/${id}/historique-statuts`);
  }
  affectations(id: number): Observable<Affectation[]> {
    return this.http.get<Affectation[]>(`${this.base}/demandes/${id}/affectations`);
  }
  expertsCandidats(id: number): Observable<ExpertCandidat[]> {
    return this.http.get<ExpertCandidat[]>(`${this.base}/demandes/${id}/experts-candidats`);
  }
  affecter(id: number, idExpert: number): Observable<Affectation> {
    return this.http.put<Affectation>(`${this.base}/demandes/${id}/affecter`, { idExpert });
  }

  // --- Gestion des utilisateurs ---

  listerUtilisateurs(
    role?: string,
    statut?: string,
    recherche?: string
  ): Observable<UtilisateurAdmin[]> {
    let params = new HttpParams();

    if (role) {
      params = params.set('role', role);
    }

    if (statut) {
      params = params.set('statut', statut);
    }

    if (recherche?.trim()) {
      params = params.set('q', recherche.trim());
    }

    return this.http.get<UtilisateurAdmin[]>(
      `${this.base}/utilisateurs`,
      { params }
    );
  }

  detailsUtilisateur(id: number): Observable<UtilisateurDetailAdmin> {
    return this.http.get<UtilisateurDetailAdmin>(
      `${this.base}/utilisateurs/${id}`
    );
  }

  private action(chemin: string): Observable<string> {
    return this.http.put(`${this.base}/${chemin}`, null, { responseType: 'text' });
  }

  // --- Gestion des agriculteurs ---
  listerAgriculteurs(
    recherche?: string,
    statut?: string
  ): Observable<AgriculteurAdmin[]> {

    let params = new HttpParams();

    if (recherche?.trim()) {
      params = params.set('q', recherche.trim());
    }

    if (statut) {
      params = params.set('statut', statut);
    }

    return this.http.get<AgriculteurAdmin[]>(
      `${this.base}/agriculteurs`,
      { params }
    );
  }

  // --- Gestion de tous les experts ---
  listerExperts(
    statut?: string,
    disponible?: boolean,
    recherche?: string
  ): Observable<ExpertAdmin[]> {

    let params = new HttpParams();

    if (statut) {
      params = params.set('statut', statut);
    }

    if (disponible !== undefined) {
      params = params.set('disponible', String(disponible));
    }

    if (recherche?.trim()) {
      params = params.set('q', recherche.trim());
    }

    return this.http.get<ExpertAdmin[]>(
      `${this.base}/experts`,
      { params }
    );
  }
  statistiques(): Observable<AdminStatistiques> {
    return this.http.get<AdminStatistiques>(
      `${this.base}/statistiques`
    );
  }
}
