import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AgriculteurProfile,
  UpdateAgriculteurProfileRequest
} from '../models/agriculteur-profile.model';

@Injectable({ providedIn: 'root' })
export class AgriculteurProfileService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/agriculteur/profil`;

  consulter(): Observable<AgriculteurProfile> {
    return this.http.get<AgriculteurProfile>(this.url);
  }

  modifier(
    request: UpdateAgriculteurProfileRequest
  ): Observable<AgriculteurProfile> {
    return this.http.put<AgriculteurProfile>(this.url, request);
  }
}