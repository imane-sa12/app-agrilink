import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role } from '../models/auth.model';
import { AuthService } from '../services/auth.service';

/**
 * Protège une route : utilisateur connecté + rôle attendu (data.role).
 * ATTENTION : ceci n'est qu'un confort de navigation. Le contrôle réel des
 * autorisations reste assuré par le Backend (Spring Security).
 */
export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const attendu = route.data['role'] as Role;

  if (!auth.isAuthenticated() || auth.isTokenExpired()) {
    auth.deconnexion(false);
    return router.createUrlTree(['/connexion']);
  }
  if (auth.role() !== attendu) {
    return router.createUrlTree([auth.homeFor(auth.role())]);
  }
  return true;
};

/** Empêche un utilisateur déjà connecté de revenir sur connexion / inscription. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated() && !auth.isTokenExpired()) {
    return router.createUrlTree([auth.homeFor(auth.role())]);
  }
  return true;
};
