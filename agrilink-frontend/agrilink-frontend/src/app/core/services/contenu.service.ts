import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Categorie, Consentement, ContenuGestion, ContenuRequest, HistoriqueContenu, ProblemeResoluRequest, StatutContenu,
} from '../models/library.model';

/**
 * Gestion des contenus :
 *  - expert    : /api/expert/contenus
 *  - admin     : /api/admin/contenus (modération) et /api/admin/categories
 *  - agriculteur : /api/agriculteur/demandes/{id}/consentement-partage
 */
@Injectable({ providedIn: 'root' })
export class ContenuService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  // ----- Expert -----
  mesContenus(): Observable<ContenuGestion[]> {
    return this.http.get<ContenuGestion[]>(`${this.api}/expert/contenus`);
  }
  creer(req: ContenuRequest): Observable<ContenuGestion> {
    return this.http.post<ContenuGestion>(`${this.api}/expert/contenus`, req);
  }
  modifier(id: number, req: ContenuRequest): Observable<ContenuGestion> {
    return this.http.put<ContenuGestion>(`${this.api}/expert/contenus/${id}`, req);
  }
  /** « Supprimer » = archiver (le backend conserve l'historique). */
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/expert/contenus/${id}`);
  }
  soumettre(id: number): Observable<ContenuGestion> {
    return this.http.post<ContenuGestion>(`${this.api}/expert/contenus/${id}/soumettre`, null);
  }
  proposerProblemeResolu(req: ProblemeResoluRequest): Observable<ContenuGestion> {
    return this.http.post<ContenuGestion>(`${this.api}/expert/contenus/problemes-resolus`, req);
  }

  // ----- Admin : modération -----
  contenusAdmin(statut: StatutContenu): Observable<ContenuGestion[]> {
    return this.http.get<ContenuGestion[]>(`${this.api}/admin/contenus`, { params: new HttpParams().set('statut', statut) });
  }
  historique(id: number): Observable<HistoriqueContenu[]> {
    return this.http.get<HistoriqueContenu[]>(`${this.api}/admin/contenus/${id}/historique`);
  }
  approuver(id: number, motif: string | null): Observable<ContenuGestion> {
    return this.http.put<ContenuGestion>(`${this.api}/admin/contenus/${id}/approuver`, motif ? { motif } : null);
  }
  refuser(id: number, motif: string): Observable<ContenuGestion> {
    return this.http.put<ContenuGestion>(`${this.api}/admin/contenus/${id}/refuser`, { motif });
  }
  demanderModification(id: number, motif: string): Observable<ContenuGestion> {
    return this.http.put<ContenuGestion>(`${this.api}/admin/contenus/${id}/demander-modification`, { motif });
  }
  archiver(id: number, motif: string | null): Observable<ContenuGestion> {
    return this.http.put<ContenuGestion>(`${this.api}/admin/contenus/${id}/archiver`, motif ? { motif } : null);
  }

  // ----- Admin : catégories -----
  categories(): Observable<Categorie[]> {
    return this.http.get<Categorie[]>(`${this.api}/admin/categories`);
  }
  creerCategorie(libelle: string): Observable<Categorie> {
    return this.http.post<Categorie>(`${this.api}/admin/categories`, { libelle });
  }
  renommerCategorie(id: number, libelle: string): Observable<Categorie> {
    return this.http.put<Categorie>(`${this.api}/admin/categories/${id}`, { libelle });
  }
  supprimerCategorie(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/admin/categories/${id}`);
  }

  // ----- Agriculteur : consentement (RG16) -----
  consentement(idDemande: number): Observable<Consentement> {
    return this.http.get<Consentement>(`${this.api}/agriculteur/demandes/${idDemande}/consentement-partage`);
  }
  enregistrerConsentement(idDemande: number, accepte: boolean): Observable<Consentement> {
    return this.http.put<Consentement>(`${this.api}/agriculteur/demandes/${idDemande}/consentement-partage`, { accepte });
  }
}
