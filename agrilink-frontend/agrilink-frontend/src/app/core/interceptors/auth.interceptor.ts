import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

const ROUTES_PUBLIQUES = ['/auth/connexion', '/auth/inscription/'];

/**
 * - Ajoute "Authorization: Bearer <jwt>" aux requêtes vers l'API protégée.
 * - Déconnecte l'utilisateur si le jeton est expiré ou refusé (401).
 *   (Le Backend renvoie 403 pour un jeton invalide : on vérifie donc aussi l'expiration locale.)
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const versApi = req.url.startsWith(environment.apiUrl);
  const publique = ROUTES_PUBLIQUES.some((r) => req.url.includes(r));

  if (!versApi || publique) return next(req);

  if (auth.token && auth.isTokenExpired()) {
    auth.deconnexion();
    return throwError(
      () => new HttpErrorResponse({ status: 401, statusText: 'Session expirée', url: req.url }),
    );
  }

  const requete = auth.token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${auth.token}` } })
    : req;

  return next(requete).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401) auth.deconnexion();
      return throwError(() => err);
    }),
  );
};
