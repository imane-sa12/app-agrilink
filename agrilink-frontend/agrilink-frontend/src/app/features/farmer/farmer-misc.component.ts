import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Demande } from '../../core/models/demande.model';
import { DemandeService } from '../../core/services/demande.service';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { Recommandation } from '../../core/models/diagnostic.model';
import { DiagnosticService } from '../../core/services/diagnostic.service';
import { DOSSIER_UI } from '../../shared/components/dossier.components';
import { UI } from '../../shared/components/ui.components';
import { ArDatePipe, RefDemandePipe } from '../../shared/pipes/format.pipes';
import { FormsModule } from '@angular/forms';
import {
  AgriculteurProfile,
  UpdateAgriculteurProfileRequest,
} from '../../core/models/agriculteur-profile.model';
import { AgriculteurProfileService } from '../../core/services/agriculteur-profile.service';
import { ToastService } from '../../core/services/toast.service';
import { messageErreur } from '../../core/services/api-error';

@Component({
  selector: 'app-farmer-recommendations',
  imports: [RouterLink, ArDatePipe, RefDemandePipe, ...UI, ...DOSSIER_UI],
  template: ` <div class="page" style="max-width:820px">
    <app-page-header
      title="توصياتي"
      subtitle="توصيات الخبراء على طلباتك التي تلقّت إجابة أو أُغلقت."
    />
    @if (loading()) {
      <app-loading />
    } @else if (!groupes().length) {
      <app-empty title="لا توجد توصيات بعد" text="ستظهر هنا توصيات الخبير فور إرسالها." />
    } @else {
      <div class="stack">
        @for (g of groupes(); track g.demande.idDemande) {
          <div class="card">
            <a
              [routerLink]="['../demandes', g.demande.idDemande]"
              class="row-between"
              style="color:inherit;margin-bottom:.6rem"
            >
              <span
                ><span class="small muted ltr">{{ g.demande | refDemande }}</span
                ><br /><strong>{{ g.demande.culture }} — {{ g.demande.typeProbleme }}</strong></span
              >
              <span
                ><app-status-badge [statut]="g.demande.statut" /><br /><span class="small muted">{{
                  g.demande.dateCreation | arDate
                }}</span></span
              >
            </a>
            <app-recommandations-list [items]="g.recos" />
          </div>
        }
      </div>
    }
  </div>`,
})
export class FarmerRecommendationsComponent implements OnInit {
  private svc = inject(DemandeService);
  private diag = inject(DiagnosticService);
  groupes = signal<{ demande: Demande; recos: Recommandation[] }[]>([]);
  loading = signal(true);

  ngOnInit() {
    this.svc.lister().subscribe({
      next: (r) => {
        const cibles = r.filter((d) => ['ADVICE_PROVIDED', 'CLOSED'].includes(d.statut));
        if (!cibles.length) {
          this.loading.set(false);
          return;
        }
        forkJoin(
          cibles.map((d) =>
            this.diag.recommandations(d.idDemande).pipe(
              map((recos) => ({ demande: d, recos })),
              catchError(() => of({ demande: d, recos: [] as Recommandation[] })),
            ),
          ),
        ).subscribe((g) => {
          this.groupes.set(g.filter((x) => x.recos.length));
          this.loading.set(false);
        });
      },
      error: () => this.loading.set(false),
    });
  }
}

@Component({
  selector: 'app-farmer-farm',
  imports: [FormsModule, ...UI],
  template: `
    <div class="page" style="max-width:820px">
      <app-page-header title="استغلاليتي" subtitle="معطيات استغلاليتك الفلاحية وموقعها." />

      @if (loading()) {
        <app-loading />
      } @else if (error()) {
        <app-error [message]="error()" />
        <button class="btn btn-outline" (click)="charger()">إعادة المحاولة</button>
      } @else if (form; as f) {
        <div class="card">
          <h3 style="margin-bottom:1rem">معلومات الاستغلالية</h3>

          <div class="grid grid-2">
            <div class="field">
              <label>اسم الاستغلالية</label>
              <input [(ngModel)]="f.nomExploitation" name="nomExploitation" />
            </div>

            <div class="field">
              <label>المساحة (هكتار)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                [(ngModel)]="f.superficie"
                name="superficie"
              />
            </div>
          </div>

          <h3 style="margin:1.5rem 0 1rem">معلومات الموقع</h3>

          <div class="field">
            <label>طريقة تحديد الموقع</label>
            <select [(ngModel)]="f.modeLocalisation" name="modeLocalisation">
              <option [ngValue]="null">غير محدد</option>
              <option value="GPS">GPS</option>
              <option value="CARTE">Carte</option>
              <option value="RECHERCHE">Recherche</option>
              <option value="SAISIE_MANUELLE">Saisie manuelle</option>
            </select>
          </div>

          <div class="grid grid-2" style="margin-top:1rem">
            <div class="field">
              <label>الجهة</label>
              <input [(ngModel)]="f.region" name="region" />
            </div>
            <div class="field">
              <label>الإقليم أو العمالة</label>
              <input [(ngModel)]="f.province" name="province" />
            </div>
            <div class="field">
              <label>الجماعة</label>
              <input [(ngModel)]="f.commune" name="commune" />
            </div>
            <div class="field">
              <label>الدوار</label>
              <input [(ngModel)]="f.douar" name="douar" />
            </div>
            <div class="field">
              <label>Latitude</label>
              <input type="number" step="any" [(ngModel)]="f.latitude" name="latitude" />
            </div>
            <div class="field">
              <label>Longitude</label>
              <input type="number" step="any" [(ngModel)]="f.longitude" name="longitude" />
            </div>
          </div>

          <div class="field" style="margin-top:1rem">
            <label>دقة الموقع</label>
            <input [(ngModel)]="f.precisionLocalisation" name="precisionLocalisation" />
          </div>

          <div class="row" style="justify-content:flex-end;margin-top:1.5rem">
            <button class="btn btn-primary" [disabled]="saving()" (click)="save()">
              {{ saving() ? 'جارٍ الحفظ…' : 'حفظ التغييرات' }}
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class FarmerFarmComponent implements OnInit {
  private svc = inject(AgriculteurProfileService);
  private toast = inject(ToastService);

  form: AgriculteurProfile | null = null;
  loading = signal(true);
  saving = signal(false);
  error = signal('');

  ngOnInit() {
    this.charger();
  }

  charger() {
    this.loading.set(true);
    this.error.set('');

    this.svc.consulter().subscribe({
      next: (p) => {
        this.form = { ...p };
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(messageErreur(e));
        this.loading.set(false);
      },
    });
  }

  save() {
    if (!this.form) return;

    this.saving.set(true);

    const f = this.form;
    const request: UpdateAgriculteurProfileRequest = {
      nom: f.nom,
      prenom: f.prenom,
      telephone: f.telephone,
      nomExploitation: f.nomExploitation,
      superficie: f.superficie,
      modeLocalisation: f.modeLocalisation,
      region: f.region,
      province: f.province,
      commune: f.commune,
      douar: f.douar,
      latitude: f.latitude,
      longitude: f.longitude,
      precisionLocalisation: f.precisionLocalisation,
    };

    this.svc.modifier(request).subscribe({
      next: (p) => {
        this.form = { ...p };
        this.saving.set(false);
        this.toast.success('تم حفظ معلومات الاستغلالية بنجاح.');
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(messageErreur(e));
      },
    });
  }
}


@Component({
  selector: 'app-farmer-profile',
  imports: [FormsModule, ...UI],
  template: `
    <div class="page" style="max-width:820px">
      <app-page-header title="ملفي الشخصي"
        subtitle="عرض وتعديل معلومات حسابك." />

      @if (loading()) {
        <app-loading />
      }
      @else if (error()) {
        <app-error [message]="error()" />
        <button class="btn btn-outline" (click)="charger()">إعادة المحاولة</button>
      }
      @else if (form; as f) {
        <div class="card">
          <h3 style="margin-bottom:1rem">المعلومات الشخصية</h3>

          <div class="grid grid-2">
            <div class="field">
              <label>الاسم</label>
              <input [(ngModel)]="f.nom" name="nom">
            </div>

            <div class="field">
              <label>النسب</label>
              <input [(ngModel)]="f.prenom" name="prenom">
            </div>

            <div class="field">
              <label>البريد الإلكتروني</label>
              <input [value]="f.email" disabled>
              <span class="hint">لا يمكن تعديل البريد الإلكتروني من هذه الصفحة.</span>
            </div>

            <div class="field">
              <label>رقم الهاتف</label>
              <input type="tel" [(ngModel)]="f.telephone" name="telephone">
            </div>
          </div>

          <div class="row" style="justify-content:flex-end;margin-top:1.5rem">
            <button class="btn btn-primary"
              [disabled]="saving()" (click)="save()">
              {{ saving() ? 'جارٍ الحفظ…' : 'حفظ التغييرات' }}
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class FarmerProfileComponent implements OnInit {
  private svc = inject(AgriculteurProfileService);
  private toast = inject(ToastService);

  form: AgriculteurProfile | null = null;
  loading = signal(true);
  saving = signal(false);
  error = signal('');

  ngOnInit() {
    this.charger();
  }

  charger() {
    this.loading.set(true);
    this.error.set('');

    this.svc.consulter().subscribe({
      next: (p) => {
        this.form = { ...p };
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(messageErreur(e));
        this.loading.set(false);
      },
    });
  }

  save() {
    if (!this.form) return;

    this.saving.set(true);

    const f = this.form;
    const request: UpdateAgriculteurProfileRequest = {
      nom: f.nom,
      prenom: f.prenom,
      telephone: f.telephone,
      nomExploitation: f.nomExploitation,
      superficie: f.superficie,
      modeLocalisation: f.modeLocalisation,
      region: f.region,
      province: f.province,
      commune: f.commune,
      douar: f.douar,
      latitude: f.latitude,
      longitude: f.longitude,
      precisionLocalisation: f.precisionLocalisation,
    };

    this.svc.modifier(request).subscribe({
      next: (p) => {
        this.form = { ...p };
        this.saving.set(false);
        this.toast.success('تم حفظ معلوماتك الشخصية بنجاح.');
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(messageErreur(e));
      },
    });
  }
}
