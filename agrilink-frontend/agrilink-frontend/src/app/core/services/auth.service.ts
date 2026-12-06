import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ConnexionRequest,
  InscriptionAgriculteurRequest,
  InscriptionExpertRequest,
  Role,
  Session,
} from '../models/auth.model';

const STORAGE_KEY = 'agrilink.session';

/** Décode la date d'expiration (claim "exp") d'un JWT, en millisecondes. */
function expirationDuToken(token: string): number | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(payload)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    const exp = JSON.parse(json).exp;
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly base = `${environment.apiUrl}/auth`;

  private readonly _session = signal<Session | null>(this.charger());
  readonly session = this._session.asReadonly();
  readonly isAuthenticated = computed(() => this._session() !== null);
  readonly role = computed<Role | null>(() => this._session()?.role ?? null);
  readonly fullName = computed(() => {
    const s = this._session();
    return s ? `${s.prenom} ${s.nom}`.trim() : '';
  });

  get token(): string | null {
    return this._session()?.token ?? null;
  }

  /** Le Backend renvoie 403 (et non 401) pour un jeton expiré : on contrôle donc l'expiration côté client. */
  isTokenExpired(): boolean {
    const t = this.token;
    if (!t) return true;
    const exp = expirationDuToken(t);
    return exp !== null && exp <= Date.now();
  }

  connexion(req: ConnexionRequest): Observable<Session> {
    return this.http.post<Session>(`${this.base}/connexion`, req).pipe(
      tap((s) => {
        this._session.set(s);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      }),
    );
  }

  inscrireAgriculteur(req: InscriptionAgriculteurRequest): Observable<string> {
    return this.http.post(`${this.base}/inscription/agriculteur`, req, { responseType: 'text' });
  }

  inscrireExpert(req: InscriptionExpertRequest): Observable<string> {
    return this.http.post(`${this.base}/inscription/expert`, req, { responseType: 'text' });
  }

  deconnexion(redirect = true): void {
    this._session.set(null);
    localStorage.removeItem(STORAGE_KEY);
    if (redirect) this.router.navigate(['/connexion']);
  }

  /** Espace d'accueil selon le rôle. */
  homeFor(role: Role | null): string {
    switch (role) {
      case 'AGRICULTEUR':
        return '/agriculteur/tableau-de-bord';
      case 'EXPERT':
        return '/expert/tableau-de-bord';
      case 'ADMIN':
        return '/admin/tableau-de-bord';
      default:
        return '/connexion';
    }
  }

  private charger(): Session | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw) as Session;
      const exp = s?.token ? expirationDuToken(s.token) : null;
      if (!s?.token || (exp !== null && exp <= Date.now())) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return s;
    } catch {
      return null;
    }
  }
}
