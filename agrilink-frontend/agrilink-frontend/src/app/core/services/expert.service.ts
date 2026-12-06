import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ExpertProfile, Specialite, UpdateExpertProfileRequest } from '../models/misc.model';

/** Endpoints réels : /api/expert/** (rôle EXPERT) et /api/specialites (authentifié) */
@Injectable({ providedIn: 'root' })
export class ExpertService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/expert`;

  profil(): Observable<ExpertProfile> {
    return this.http.get<ExpertProfile>(`${this.base}/profile`);
  }
  modifierProfil(req: UpdateExpertProfileRequest): Observable<ExpertProfile> {
    return this.http.put<ExpertProfile>(`${this.base}/profile`, req);
  }
  mesSpecialites(): Observable<Specialite[]> {
    return this.http.get<Specialite[]>(`${this.base}/specialites`);
  }
  ajouterSpecialite(id: number): Observable<Specialite> {
    return this.http.post<Specialite>(`${this.base}/specialites/${id}`, null);
  }
  retirerSpecialite(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/specialites/${id}`);
  }
  toutesSpecialites(): Observable<Specialite[]> {
    return this.http.get<Specialite[]>(`${environment.apiUrl}/specialites`);
  }
}
