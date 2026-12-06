import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Categorie, ContenuDetail, ContenuResume, TypeContenu } from '../models/library.model';

/** Endpoints réels PUBLICS (sans jeton) : /api/public/connaissances (contenus PUBLISHED uniquement, RG10). */
@Injectable({ providedIn: 'root' })
export class LibraryService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/public/connaissances`;

  categories(): Observable<Categorie[]> {
    return this.http.get<Categorie[]>(`${this.base}/categories`);
  }
  lister(q: string, categorieId: number | null, type: TypeContenu | ''): Observable<ContenuResume[]> {
    let params = new HttpParams();
    if (q) params = params.set('q', q);
    if (categorieId) params = params.set('categorieId', categorieId);
    if (type) params = params.set('type', type);
    return this.http.get<ContenuResume[]>(this.base, { params });
  }
  detail(id: number): Observable<ContenuDetail> {
    return this.http.get<ContenuDetail>(`${this.base}/${id}`);
  }
}
