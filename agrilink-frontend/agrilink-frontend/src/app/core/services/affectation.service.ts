import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Affectation } from '../models/diagnostic.model';

/** Endpoints réels : /api/expert/affectations (rôle EXPERT). */
@Injectable({ providedIn: 'root' })
export class AffectationService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/expert/affectations`;

  mesAffectations(): Observable<Affectation[]> {
    return this.http.get<Affectation[]>(this.base);
  }
  confirmer(id: number): Observable<Affectation> {
    return this.http.put<Affectation>(`${this.base}/${id}/confirmer`, null);
  }
  refuser(id: number, motif: string | null): Observable<Affectation> {
    return this.http.put<Affectation>(`${this.base}/${id}/refuser`, { motif: motif || null });
  }
}
