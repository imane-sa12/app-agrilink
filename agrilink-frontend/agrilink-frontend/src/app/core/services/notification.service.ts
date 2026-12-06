import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Notification } from '../models/misc.model';

/** Endpoints réels : /api/notifications/** (tout utilisateur authentifié) */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/notifications`;

  /** Compteur partagé (pastille dans la barre latérale / l'en-tête). */
  readonly nonLues = signal(0);

  lister(): Observable<Notification[]> {
    return this.http.get<Notification[]>(this.base);
  }
  compterNonLues(): Observable<{ nonLues: number }> {
    return this.http
      .get<{ nonLues: number }>(`${this.base}/non-lues/nombre`)
      .pipe(tap((r) => this.nonLues.set(r.nonLues)));
  }
  marquerLue(id: number): Observable<Notification> {
    return this.http.put<Notification>(`${this.base}/${id}/lue`, null);
  }
  marquerToutesLues(): Observable<{ marquees: number }> {
    return this.http.put<{ marquees: number }>(`${this.base}/lire-tout`, null);
  }
}
