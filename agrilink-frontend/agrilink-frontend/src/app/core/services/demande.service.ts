import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Demande, DemandeRequest, DonneesMeteo, HistoriqueStatut, PieceJointe,
} from '../models/demande.model';

/** Endpoints réels : /api/demandes/** (rôle AGRICULTEUR) */
@Injectable({ providedIn: 'root' })
export class DemandeService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/demandes`;

  creer(req: DemandeRequest): Observable<Demande> {
    return this.http.post<Demande>(this.base, req);
  }
  lister(): Observable<Demande[]> {
    return this.http.get<Demande[]>(this.base);
  }
  detail(id: number): Observable<Demande> {
    return this.http.get<Demande>(`${this.base}/${id}`);
  }
  historique(id: number): Observable<HistoriqueStatut[]> {
    return this.http.get<HistoriqueStatut[]>(`${this.base}/${id}/historique`);
  }
  annuler(id: number): Observable<void> {
    return this.http.patch<void>(`${this.base}/${id}/annuler`, null);
  }

  cloturer(id: number): Observable<void> {
    return this.http.patch<void>(`${this.base}/${id}/cloturer`, null);
  }

  meteo(id: number): Observable<DonneesMeteo[]> {
    return this.http.get<DonneesMeteo[]>(`${this.base}/${id}/meteo`);
  }

  // --- Pièces jointes (multipart/form-data, champ "fichier") ---
  piecesJointes(id: number): Observable<PieceJointe[]> {
    return this.http.get<PieceJointe[]>(`${this.base}/${id}/pieces-jointes`);
  }
  ajouterPiece(id: number, fichier: File): Observable<PieceJointe> {
    const fd = new FormData();
    fd.append('fichier', fichier);
    return this.http.post<PieceJointe>(`${this.base}/${id}/pieces-jointes`, fd);
  }
  /** Téléchargement protégé par JWT : on récupère un Blob (pas de simple <img src>). */
  telechargerPiece(idDemande: number, idPiece: number): Observable<Blob> {
    return this.http.get(`${this.base}/${idDemande}/pieces-jointes/${idPiece}`, { responseType: 'blob' });
  }
}
