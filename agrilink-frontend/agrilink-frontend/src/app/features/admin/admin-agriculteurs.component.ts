
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { AgriculteurAdmin } from '../../core/models/agriculteur-admin.model';
import { AdminService } from '../../core/services/admin.service';
import { messageErreur } from '../../core/services/api-error';
import { ArDatePipe } from '../../shared/pipes/format.pipes';
import { UI } from '../../shared/components/ui.components';

@Component({
  selector: 'app-admin-agriculteurs',
  standalone: true,
  imports: [FormsModule, ArDatePipe, ...UI],
  template: `
    <div class="page">
      <app-page-header
        title="إدارة الفلاحين"
        subtitle="عرض حسابات الفلاحين ومعلومات استغلالياتهم."
      />

      <!-- Recherche et filtres -->
      <div class="card" style="margin-bottom:1rem">
        <div class="grid grid-2">
          <div class="field">
            <label for="recherche">البحث</label>
            <input
              id="recherche"
              type="text"
              [(ngModel)]="recherche"
              placeholder="الاسم، البريد، الهاتف، الاستغلالية أو المنطقة..."
              (keyup.enter)="charger()"
            />
          </div>

          <div class="field">
            <label for="statut">حالة الحساب</label>
            <select id="statut" [(ngModel)]="statut">
              <option value="">جميع الحالات</option>
              <option value="ACTIF">نشط</option>
              <option value="INACTIF">غير نشط</option>
              <option value="SUSPENDU">موقوف</option>
            </select>
          </div>
        </div>

        <div class="row" style="margin-top:1rem">
          <button class="btn btn-primary" (click)="charger()">
            بحث
          </button>
          <button class="btn btn-outline" (click)="reinitialiser()">
            إعادة ضبط
          </button>
        </div>
      </div>

      <!-- Chargement -->
      @if (loading()) {
        <app-loading text="جارٍ تحميل قائمة الفلاحين..." />
      }

      <!-- Erreur -->
      @else if (error()) {
        <app-error [message]="error()">
          <button
            class="btn btn-outline btn-sm"
            style="margin-top:.7rem"
            (click)="charger()"
          >
            إعادة المحاولة
          </button>
        </app-error>
      }

      <!-- Liste vide -->
      @else if (!items().length) {
        <app-empty
          title="لا يوجد فلاحون"
          text="لم يتم العثور على أي فلاح بهذه المعايير."
        />
      }

      <!-- Tableau -->
      @else {
        <div class="row-between" style="margin-bottom:.7rem">
          <strong>قائمة الفلاحين</strong>
          <span class="small muted">
            العدد: {{ items().length }}
          </span>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>الفلاح</th>
                <th>الهاتف</th>
                <th>الاستغلالية</th>
                <th>المساحة</th>
                <th>الموقع</th>
                <th>حالة الحساب</th>
                <th>تاريخ التسجيل</th>
              </tr>
            </thead>

            <tbody>
              @for (a of items(); track a.idUtilisateur) {
                <tr>
                  <td>
                    <strong>{{ a.prenom }} {{ a.nom }}</strong>
                    <div class="small muted ltr">{{ a.email }}</div>
                    <div class="small muted">ID: {{ a.idUtilisateur }}</div>
                  </td>

                  <td class="ltr">{{ a.telephone || '—' }}</td>

                  <td>{{ a.nomExploitation || '—' }}</td>

                  <td>
                    {{ a.superficie != null ? a.superficie + ' هكتار' : '—' }}
                  </td>

                  <td>
                    <div>{{ a.commune || '—' }}</div>
                    <div class="small muted">
                      {{ a.province || a.region || '' }}
                    </div>
                    @if (a.douar) {
                      <div class="small muted">{{ a.douar }}</div>
                    }
                  </td>

                  <td>
                    <app-badge
                      [text]="statutLabel(a.statutCompte)"
                      [tone]="statutTone(a.statutCompte)"
                    />
                  </td>

                  <td>{{ a.dateCreation | arDate }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class AdminAgriculteursComponent implements OnInit {
  private readonly svc = inject(AdminService);

  items = signal<AgriculteurAdmin[]>([]);
  loading = signal(false);
  error = signal('');

  recherche = '';
  statut = '';

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.loading.set(true);
    this.error.set('');

    this.svc.listerAgriculteurs(this.recherche, this.statut).subscribe({
      next: (resultat) => {
        this.items.set(resultat);
        this.loading.set(false);
      },
      error: (erreur) => {
        this.error.set(messageErreur(erreur));
        this.loading.set(false);
      },
    });
  }

  reinitialiser(): void {
    this.recherche = '';
    this.statut = '';
    this.charger();
  }

  statutLabel(statut: string): string {
    const labels: Record<string, string> = {
      ACTIF: 'نشط',
      INACTIF: 'غير نشط',
      EN_ATTENTE_VALIDATION: 'في انتظار المصادقة',
      SUSPENDU: 'موقوف',
    };

    return labels[statut] ?? statut;
  }

  statutTone(statut: string): 'success' | 'warn' | 'danger' | 'neutral' {
    switch (statut) {
      case 'ACTIF':
        return 'success';
      case 'EN_ATTENTE_VALIDATION':
        return 'warn';
      case 'SUSPENDU':
        return 'danger';
      default:
        return 'neutral';
    }
  }
}
