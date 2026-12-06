/**
 * Configuration centralisée du Frontend.
 * apiUrl : en développement, "/api" est redirigé vers le Backend Spring Boot
 * (http://localhost:8085) par proxy.conf.json, ce qui évite le problème CORS
 * (le Backend ne déclare aucune configuration CORS).
 * En production, mettre l'URL complète du Backend (ex. https://api.exemple.ma/api)
 * ou garder "/api" derrière un reverse proxy.
 */
export const environment = {
  production: false,
  apiUrl: '/api',
  /**
   * Fonctionnalités qui n'ont toujours PAS d'endpoint dans le Backend
   * (voir BACKEND_GAPS.md). Tant qu'elles sont à `false`, l'interface affiche
   * un message explicite au lieu d'appeler une API inexistante.
   */
  features: {
    farmerProfile: true, // aucun endpoint de profil/exploitation agriculteur dans le backend
    adminDirectory: false, // aucun annuaire des utilisateurs dans le backend
  },
};
