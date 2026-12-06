/**
 * Configuration centralisée du Frontend.
 * apiUrl : en développement, "/api" est redirigé vers le Backend Spring Boot
 * (http://localhost:8085) par proxy.conf.json, ce qui évite le problème CORS
 * (le Backend ne déclare aucune configuration CORS).
 * En production, mettre l'URL complète du Backend (ex. https://api.exemple.ma/api)
 * ou garder "/api" derrière un reverse proxy.
 */
export const environment = {
  production: true,
  apiUrl: '/api',
  /**
   * Fonctionnalités du cahier de conception qui n'ont PAS encore d'endpoint
   * dans le Backend. Tant qu'elles sont à `false`, l'interface affiche un
   * message explicite au lieu d'appeler une API inexistante.
   * Passer à `true` uniquement après implémentation des endpoints décrits
   * dans BACKEND_GAPS.md.
   */
  features: {
    farmerProfile: true,
    adminDirectory: false,
  },
};
