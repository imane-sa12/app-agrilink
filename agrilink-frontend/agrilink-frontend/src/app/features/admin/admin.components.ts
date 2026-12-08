import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { forkJoin, of, switchMap } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ExpertEnAttente } from '../../core/models/misc.model';
import { StatutDemande } from '../../core/models/demande.model';
import { DemandeSupervision } from '../../core/models/diagnostic.model';
import { ContenuService } from '../../core/services/contenu.service';
import { ArDatePipe } from '../../shared/pipes/format.pipes';
import { messageErreur } from '../../core/services/api-error';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { UI } from '../../shared/components/ui.components';
import {
  UtilisateurAdmin,
  UtilisateurDetailAdmin,
} from '../../core/models/utilisateur-admin.model';
import { DatePipe } from '@angular/common';
import { ExpertAdmin } from '../../core/models/expert-admin.model';
import { AdminStatistiques } from '../../core/models/admin-statistiques.model';

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, ArDatePipe, ...UI],
  template: ` <div class="page">
    <app-page-header title="نظرة عامة على المنصة" subtitle="النشاط والمهام التي تتطلب تدخلك." />
    @if (loading()) {
      <app-loading />
    } @else {
      <div class="grid grid-4">
        <app-stat-card
          label="خبراء بانتظار المصادقة"
          [value]="stats()?.expertsEnAttente ?? 0"
          hint="مهمة تتطلب تدخلك"
        />
        <app-stat-card label="إجمالي الطلبات" [value]="stats()?.totalDemandes ?? 0" />
        <app-stat-card
          label="طلبات بانتظار الإسناد"
          [value]="stats()?.demandesEnAttenteAttribution ?? 0"
          hint="تتطلب إسناداً يدوياً"
        />

        <app-stat-card
          label="منشورات بانتظار المراجعة"
          [value]="stats()?.contenusEnAttenteRevision ?? 0"
        />
      </div>
      <div class="split" style="margin-top:1rem">
        <div class="card">
          <div class="row-between">
            <h3>طلبات تسجيل الخبراء</h3>
            <a routerLink="../experts" class="small">إدارة</a>
          </div>
          @if (!pending().length) {
            <p class="muted small" style="margin-top:.6rem">لا توجد طلبات تسجيل معلّقة.</p>
          }
          @for (e of pending().slice(0, 5); track e.idUtilisateur) {
            <div class="row-between" style="padding:.6rem 0;border-top:1px solid #edf3ee">
              <span
                ><strong>{{ e.prenom }} {{ e.nom }}</strong
                ><br /><span class="small muted ltr">{{ e.email }}</span></span
              >
              <app-badge text="بانتظار المصادقة" tone="warn" />
            </div>
          }
        </div>
        <div class="card">
          <div class="row-between">
            <h3>طلبات بلا خبير</h3>
            <a routerLink="../demandes" class="small">الكل</a>
          </div>
          @if (!aAttribuer().length) {
            <p class="muted small" style="margin-top:.6rem">لا يوجد طلب بانتظار الإسناد.</p>
          }
          @for (d of aAttribuer().slice(0, 5); track d.idDemande) {
            <a
              [routerLink]="['../demandes', d.idDemande]"
              class="row-between"
              style="padding:.6rem 0;border-top:1px solid #edf3ee;color:inherit"
            >
              <span
                ><strong>{{ d.culture }}</strong
                ><br /><span class="small muted"
                  >{{ d.typeProbleme }} · {{ d.dateCreation | arDate }}</span
                ></span
              >
              <span class="small">إسناد ←</span>
            </a>
          }
        </div>
      </div>
      <div class="card" style="margin-top:1rem">
        <h3>الطلبات حسب الحالة</h3>
        <div class="row" style="margin-top:.6rem">
          @for (s of parStatut(); track s.statut) {
            <span class="row" style="gap:.3rem"
              ><app-status-badge [statut]="s.statut" /> <strong>{{ s.n }}</strong></span
            >
          }
          @if (!parStatut().length) {
            <span class="muted small">لا توجد طلبات بعد.</span>
          }
        </div>
      </div>
    }
  </div>`,
})
export class AdminDashboardComponent implements OnInit {
  private svc = inject(AdminService);
  private contenus = inject(ContenuService);
  pending = signal<ExpertEnAttente[]>([]);
  demandes = signal<DemandeSupervision[]>([]);
  nbContenus = signal(0);
  loading = signal(true);
  stats = signal<AdminStatistiques | null>(null);

  aAttribuer = computed(() =>
    this.demandes().filter((d) => d.statut === 'EN_ATTENTE_D_ATTRIBUTION'),
  );
  parStatut = computed(() => {
    const stats = this.stats();
    if (!stats) return [];

    return Object.entries(stats.demandesParStatut).map(([statut, n]) => ({
      statut: statut as StatutDemande,
      n: n ?? 0,
    }));
  });

  ngOnInit() {
    forkJoin({
      experts: this.svc.expertsEnAttente().pipe(catchError(() => of([] as ExpertEnAttente[]))),
      demandes: this.svc.demandes('').pipe(catchError(() => of([] as DemandeSupervision[]))),
      contenus: this.contenus.contenusAdmin('PENDING_REVIEW').pipe(catchError(() => of([]))),
      statistiques: this.svc.statistiques().pipe(catchError(() => of(null))),
    }).subscribe((r) => {
      this.pending.set(r.experts);
      this.demandes.set(r.demandes);
      this.nbContenus.set(r.contenus.length);
      this.stats.set(r.statistiques);
      this.loading.set(false);
    });
  }
}

@Component({
  selector: 'app-admin-experts',
  imports: [FormsModule, ArDatePipe, ...UI],
  template: ` <div class="page">
      <app-page-header
  title="دليل الخبراء"
  subtitle="استعراض ملفات الخبراء الزراعيين وتخصصاتهم ومدى توفرهم وعدد الطلبات المسندة إليهم."
/>
    <div class="page">
      <!-- Experts en attente de validation -->
      <div class="card" style="margin-bottom:1rem">
        <h3>طلبات تسجيل الخبراء</h3>

        @if (pendingLoading()) {
          <app-loading />
        } @else if (!pending().length) {
          <p class="muted small">لا توجد طلبات تسجيل معلّقة.</p>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الخبير</th>
                  <th>البريد الإلكتروني</th>
                  <th>الهاتف</th>
                  <th>الإجراء</th>
                </tr>
              </thead>
              <tbody>
                @for (e of pending(); track e.idUtilisateur) {
                  <tr>
                    <td>{{ e.prenom }} {{ e.nom }}</td>
                    <td class="ltr">{{ e.email }}</td>
                    <td>{{ e.telephone || '—' }}</td>
                    <td>
                      <div class="row">
                        <button
                          class="btn btn-primary btn-sm"
                          (click)="act(e, 'valider')"
                          [disabled]="busy() === e.idUtilisateur"
                        >
                          مصادقة
                        </button>
                        <button
                          class="btn btn-danger btn-sm"
                          (click)="act(e, 'refuser')"
                          [disabled]="busy() === e.idUtilisateur"
                        >
                          رفض
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Tous les experts -->
      <div class="card">
        <h3>جميع الخبراء</h3>

        <div class="grid grid-3" style="margin:1rem 0">
          <div class="field">
            <label>البحث</label>
            <input
              type="text"
              placeholder="الاسم أو البريد الإلكتروني..."
              [ngModel]="query()"
              (ngModelChange)="query.set($event)"
            />
          </div>

          <div class="field">
            <label>حالة الحساب</label>
            <select [ngModel]="statut()" (ngModelChange)="statut.set($event)">
              <option value="">جميع الحالات</option>
              <option value="ACTIF">ACTIF</option>
              <option value="INACTIF">INACTIF</option>
              <option value="SUSPENDU">SUSPENDU</option>
            </select>
          </div>

          <div class="field">
            <label>التوفر</label>
            <select [ngModel]="disponibilite()" (ngModelChange)="disponibilite.set($event)">
              <option value="">الكل</option>
              <option value="true">متاح</option>
              <option value="false">غير متاح</option>
            </select>
          </div>
        </div>

        @if (loading()) {
          <app-loading />
        } @else if (error()) {
          <app-error [message]="error()" />
        } @else if (!filteredExperts().length) {
          <app-empty title="لا يوجد خبراء" text="لم يتم العثور على خبراء بهذه المعايير." />
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الخبير</th>
                  <th>التخصصات</th>
                  <th>حالة الحساب</th>
                  <th>التوفر</th>
                  <th>الطلبات النشطة</th>
                  <th>تاريخ التسجيل</th>
                </tr>
              </thead>

              <tbody>
                @for (e of filteredExperts(); track e.idUtilisateur) {
                  <tr>
                    <td>
                      <strong>{{ e.prenom }} {{ e.nom }}</strong>
                      <div class="small muted ltr">{{ e.email }}</div>
                      <div class="small muted">{{ e.telephone || '—' }}</div>
                    </td>

                    <td>
                      @if (e.specialites?.length) {
                        @for (s of e.specialites; track s) {
                          <span class="badge">{{ s }}</span>
                        }
                      } @else {
                        —
                      }
                    </td>

                    <td>{{ e.statutCompte }}</td>

                    <td>
                      @if (e.disponible) {
                        <app-badge text="متاح" tone="success" />
                      } @else {
                        <app-badge text="غير متاح" tone="warn" />
                      }
                    </td>

                    <td>{{ e.chargeActuelle ?? 0 }}</td>

                    <td>{{ e.dateCreation | arDate }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

        <p class="muted small" style="margin-top:1rem">
          عدد الخبراء المعروضين: {{ filteredExperts().length }}
        </p>
      </div>
    </div>`,
})
export class AdminExpertsComponent implements OnInit {
  private svc = inject(AdminService);
  private toast = inject(ToastService);

  pending = signal<ExpertEnAttente[]>([]);
  experts = signal<ExpertAdmin[]>([]);

  loading = signal(true);
  pendingLoading = signal(true);
  error = signal('');

  busy = signal<number | null>(null);

  query = signal('');
  statut = signal('');
  disponibilite = signal('');

  filteredExperts = computed(() => {
    const q = this.query().trim().toLowerCase();

    return this.experts().filter((e) => {
      const matchQuery = !q || `${e.nom} ${e.prenom} ${e.email}`.toLowerCase().includes(q);

      const matchStatut = !this.statut() || e.statutCompte === this.statut();

      const matchDisponibilite =
        !this.disponibilite() || String(e.disponible) === this.disponibilite();

      return matchQuery && matchStatut && matchDisponibilite;
    });
  });

  ngOnInit(): void {
    this.chargerExperts();
    this.chargerExpertsEnAttente();
  }

  chargerExperts(): void {
    this.loading.set(true);
    this.error.set('');

    this.svc.listerExperts().subscribe({
      next: (r) => {
        this.experts.set(r);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(messageErreur(e));
        this.loading.set(false);
      },
    });
  }

  chargerExpertsEnAttente(): void {
    this.svc.expertsEnAttente().subscribe({
      next: (r) => {
        this.pending.set(r);
        this.pendingLoading.set(false);
      },
      error: (e) => {
        this.toast.error(messageErreur(e));
        this.pendingLoading.set(false);
      },
    });
  }

  act(e: ExpertEnAttente, action: 'valider' | 'refuser'): void {
    this.busy.set(e.idUtilisateur);

    const call =
      action === 'valider'
        ? this.svc.validerExpert(e.idUtilisateur)
        : this.svc.refuserExpert(e.idUtilisateur);

    call.subscribe({
      next: () => {
        this.toast.success(
          action === 'valider' ? 'تمت المصادقة على حساب الخبير.' : 'تم رفض حساب الخبير.',
        );

        this.busy.set(null);
        this.chargerExperts();
        this.chargerExpertsEnAttente();
      },
      error: (er) => {
        this.toast.error(messageErreur(er));
        this.busy.set(null);
      },
    });
  }
}

type Action = 'desactiver' | 'reactiver' | 'suspendre' | 'leverSuspension';

@Component({
  selector: 'app-admin-users',
  imports: [FormsModule, DatePipe, ...UI],
  template: `
    <div class="page">
      <app-page-header
        title="إدارة المستخدمين"
        subtitle="عرض الحسابات والبحث عنها وإدارة حالتها."
      />

      <!-- Recherche et filtres -->
      <div class="card" style="margin-bottom:1rem">
        <h3 style="margin-bottom:1rem">البحث والتصفية</h3>

        <div class="grid grid-3">
          <div class="field">
            <label>البحث عن مستخدم</label>
            <input
              [(ngModel)]="recherche"
              name="recherche"
              placeholder="الاسم أو البريد الإلكتروني أو الهاتف..."
              (keyup.enter)="charger()"
            />
          </div>

          <div class="field">
            <label>الدور</label>
            <select [(ngModel)]="role" name="role">
              <option value="">جميع الأدوار</option>
              <option value="ADMIN">Administrateur</option>
              <option value="EXPERT">Expert</option>
              <option value="AGRICULTEUR">Agriculteur</option>
            </select>
          </div>

          <div class="field">
            <label>حالة الحساب</label>
            <select [(ngModel)]="statut" name="statut">
              <option value="">جميع الحالات</option>
              <option value="ACTIF">ACTIF</option>
              <option value="INACTIF">INACTIF</option>
              <option value="EN_ATTENTE_VALIDATION">EN_ATTENTE_VALIDATION</option>
              <option value="SUSPENDU">SUSPENDU</option>
            </select>
          </div>
        </div>

        <div class="row" style="margin-top:1rem">
          <button class="btn btn-primary" (click)="charger()">بحث</button>

          <button class="btn btn-outline" (click)="reinitialiser()">Réinitialiser</button>
        </div>
      </div>

      <!-- Liste des utilisateurs -->
      <div class="card">
        <div class="row-between" style="margin-bottom:1rem">
          <h3>قائمة المستخدمين</h3>
          <span class="small muted"> {{ items().length }} مستخدم </span>
        </div>

        @if (loading()) {
          <app-loading />
        } @else if (error()) {
          <app-error [message]="error()" />
          <button class="btn btn-outline" (click)="charger()">إعادة المحاولة</button>
        } @else if (!items().length) {
          <app-empty title="لا يوجد مستخدمون" text="لم يتم العثور على أي حساب بهذه المعايير." />
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>المستخدم</th>
                  <th>الدور</th>
                  <th>الحالة</th>
                  <th>تاريخ الإنشاء</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>

              <tbody>
                @for (u of items(); track u.idUtilisateur) {
                  <tr>
                    <td>{{ u.idUtilisateur }}</td>

                    <td>
                      <strong>{{ u.prenom }} {{ u.nom }}</strong>
                      <div class="small muted ltr">
                        {{ u.email }}
                      </div>
                      <div class="small muted ltr">
                        {{ u.telephone || '—' }}
                      </div>
                    </td>

                    <td>{{ u.role }}</td>

                    <td>
                      <app-badge
                        [text]="u.statutCompte"
                        [tone]="u.statutCompte === 'ACTIF' ? 'success' : 'warn'"
                      />
                    </td>

                    <td>
                      {{ u.dateCreation | date: 'dd/MM/yyyy' }}
                    </td>

                    <td>
                      <div class="row">
                        <button class="btn btn-outline btn-sm" (click)="voirDetails(u)">
                          التفاصيل
                        </button>

                        @if (u.statutCompte === 'ACTIF') {
                          <button
                            class="btn btn-outline btn-sm"
                            (click)="ask('desactiver', u)"
                            [disabled]="busy()"
                          >
                            تعطيل
                          </button>

                          <button
                            class="btn btn-danger btn-sm"
                            (click)="ask('suspendre', u)"
                            [disabled]="busy()"
                          >
                            إيقاف
                          </button>
                        }

                        @if (u.statutCompte === 'INACTIF') {
                          <button
                            class="btn btn-primary btn-sm"
                            (click)="ask('reactiver', u)"
                            [disabled]="busy()"
                          >
                            إعادة تفعيل
                          </button>
                        }

                        @if (u.statutCompte === 'SUSPENDU') {
                          <button
                            class="btn btn-primary btn-sm"
                            (click)="ask('leverSuspension', u)"
                            [disabled]="busy()"
                          >
                            رفع الإيقاف
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>

    <!-- Modal détails -->
    @if (detailsOuverts()) {
      <app-modal title="تفاصيل المستخدم" (closed)="fermerDetails()">
        @if (detailsLoading()) {
          <app-loading />
        } @else if (detailsError()) {
          <app-error [message]="detailsError()" />
        } @else if (detail(); as d) {
          <div class="stack">
            <div>
              <strong>{{ d.prenom }} {{ d.nom }}</strong>
              <div class="small muted ltr">{{ d.email }}</div>
            </div>

            <div class="grid grid-2">
              <div>
                <span class="small muted">ID</span>
                <div>{{ d.idUtilisateur }}</div>
              </div>

              <div>
                <span class="small muted">Téléphone</span>
                <div>{{ d.telephone || '—' }}</div>
              </div>

              <div>
                <span class="small muted">Rôle</span>
                <div>{{ d.role }}</div>
              </div>

              <div>
                <span class="small muted">Statut</span>
                <div>{{ d.statutCompte }}</div>
              </div>

              <div>
                <span class="small muted">Date de création</span>
                <div>{{ d.dateCreation | date: 'dd/MM/yyyy' }}</div>
              </div>
            </div>

            @if (d.role === 'AGRICULTEUR') {
              <hr />
              <h4>Informations de l'exploitation</h4>

              <p>Exploitation : {{ d.nomExploitation || '—' }}</p>
              <p>Superficie : {{ d.superficie ?? '—' }}</p>
              <p>Mode de localisation : {{ d.modeLocalisation || '—' }}</p>
              <p>Région : {{ d.region || '—' }}</p>
              <p>Province : {{ d.province || '—' }}</p>
              <p>Commune : {{ d.commune || '—' }}</p>
              <p>Douar : {{ d.douar || '—' }}</p>
              <p>Latitude : {{ d.latitude ?? '—' }}</p>
              <p>Longitude : {{ d.longitude ?? '—' }}</p>
              <p>Précision : {{ d.precisionLocalisation || '—' }}</p>
            }

            @if (d.role === 'EXPERT') {
              <hr />
              <h4>Informations de l'expert</h4>

              <p>Biographie : {{ d.bio || '—' }}</p>
              <p>Validation : {{ d.statutValidation || '—' }}</p>
              <p>
                Disponibilité :
                {{ d.disponible === null ? '—' : d.disponible ? 'Oui' : 'Non' }}
              </p>
              <p>Charge actuelle : {{ d.chargeActuelle ?? '—' }}</p>
              <p>
                Spécialités :
                {{ d.specialites?.join(', ') || '—' }}
              </p>
            }
          </div>
        }
      </app-modal>
    }

    <!-- Modal confirmation -->
    @if (pending(); as action) {
      <app-modal title="تأكيد الإجراء" (closed)="annulerAction()">
        <p>هل تريد فعلاً {{ labels[action] }} الحساب:</p>

        <strong> {{ target()?.prenom }} {{ target()?.nom }} </strong>

        <div class="row" style="justify-content:flex-end;margin-top:1rem">
          <button class="btn btn-outline" (click)="annulerAction()" [disabled]="busy()">
            رجوع
          </button>

          <button class="btn btn-primary" (click)="run()" [disabled]="busy()">
            {{ busy() ? 'جارٍ التنفيذ...' : 'تأكيد' }}
          </button>
        </div>
      </app-modal>
    }
  `,
})
export class AdminUsersComponent implements OnInit {
  private svc = inject(AdminService);
  private toast = inject(ToastService);

  // Liste
  items = signal<UtilisateurAdmin[]>([]);
  loading = signal(true);
  error = signal('');

  // Filtres
  recherche = '';
  role = '';
  statut = '';

  // Détails
  detail = signal<UtilisateurDetailAdmin | null>(null);
  detailsOuverts = signal(false);
  detailsLoading = signal(false);
  detailsError = signal('');

  // Actions
  target = signal<UtilisateurAdmin | null>(null);
  pending = signal<Action | null>(null);
  busy = signal(false);

  labels: Record<Action, string> = {
    desactiver: 'تعطيل',
    reactiver: 'إعادة تفعيل',
    suspendre: 'إيقاف',
    leverSuspension: 'رفع الإيقاف عن',
  };

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.loading.set(true);
    this.error.set('');

    this.svc
      .listerUtilisateurs(
        this.role || undefined,
        this.statut || undefined,
        this.recherche || undefined,
      )
      .subscribe({
        next: (r) => {
          this.items.set(r);
          this.loading.set(false);
        },
        error: (e) => {
          this.error.set(messageErreur(e));
          this.loading.set(false);
        },
      });
  }

  reinitialiser(): void {
    this.recherche = '';
    this.role = '';
    this.statut = '';
    this.charger();
  }

  voirDetails(u: UtilisateurAdmin): void {
    this.detailsOuverts.set(true);
    this.detailsLoading.set(true);
    this.detailsError.set('');
    this.detail.set(null);

    this.svc.detailsUtilisateur(u.idUtilisateur).subscribe({
      next: (r) => {
        this.detail.set(r);
        this.detailsLoading.set(false);
      },
      error: (e) => {
        this.detailsError.set(messageErreur(e));
        this.detailsLoading.set(false);
      },
    });
  }

  fermerDetails(): void {
    this.detailsOuverts.set(false);
    this.detail.set(null);
  }

  ask(action: Action, u: UtilisateurAdmin): void {
    this.target.set(u);
    this.pending.set(action);
  }

  annulerAction(): void {
    if (this.busy()) return;

    this.pending.set(null);
    this.target.set(null);
  }


  run(): void {
    const action = this.pending();
    const utilisateur = this.target();

    if (!action || !utilisateur || this.busy()) return;

    this.busy.set(true);

    // Cas spécial : réactivation d'un compte
    const requete$ =
      action === 'reactiver'
        ? this.svc.detailsUtilisateur(utilisateur.idUtilisateur).pipe(
          switchMap((detail) => {
            // Expert refusé : réexamen et validation
            if (
              detail.role === 'EXPERT' &&
              detail.statutValidation === 'REFUSE'
            ) {
              return this.svc.reexaminerEtValider(
                utilisateur.idUtilisateur
              );
            }

            // Autres comptes : réactivation normale
            return this.svc.reactiver(utilisateur.idUtilisateur);
          })
        )
        : this.svc[action](utilisateur.idUtilisateur);

    requete$.subscribe({
      next: () => {
        this.toast.success('تم تنفيذ العملية بنجاح.');

        this.pending.set(null);
        this.target.set(null);
        this.busy.set(false);

        this.charger();
      },
      error: (e) => {
        this.toast.error(
          messageErreur(e, {
            404: 'الحساب غير موجود.',
            409: 'لا يمكن تنفيذ العملية بسبب حالة الحساب الحالية.',
          })
        );

        this.busy.set(false);
      },
    });
  }

}
