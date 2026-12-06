import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Categorie, ContenuGestion, HistoriqueContenu, StatutContenu } from '../../core/models/library.model';
import { messageErreur } from '../../core/services/api-error';
import { ContenuService } from '../../core/services/contenu.service';
import { ToastService } from '../../core/services/toast.service';
import { UI } from '../../shared/components/ui.components';
import { ArDatePipe } from '../../shared/pipes/format.pipes';
import { STATUT_CONTENU_LABELS, TYPE_CONTENU_LABELS } from '../../shared/util/labels';

type Action = 'approuver' | 'refuser' | 'modification' | 'archiver';

const ACTIONS: Record<Action, { titre: string; bouton: string; motifObligatoire: boolean; ton: string }> = {
  approuver: { titre: 'نشر المحتوى', bouton: 'نشر', motifObligatoire: false, ton: 'btn-primary' },
  refuser: { titre: 'رفض المحتوى', bouton: 'رفض', motifObligatoire: true, ton: 'btn-danger' },
  modification: { titre: 'طلب تعديل من الخبير', bouton: 'إرسال الطلب', motifObligatoire: true, ton: 'btn-primary' },
  archiver: { titre: 'أرشفة المحتوى', bouton: 'أرشفة', motifObligatoire: false, ton: 'btn-danger' },
};

/** Modération des contenus : approuver, refuser, demander une modification, archiver (RG10, RG11, RG16–RG18). */
@Component({
  selector: 'app-admin-moderation',
  imports: [FormsModule, ArDatePipe, ...UI],
  template: `
    <div class="page">
      <app-page-header title="مراجعة المنشورات" subtitle="المقالات والمشاكل المحلولة التي يقترحها الخبراء. لا يظهر للفلاحين إلا المنشور." />
      <div class="chips" style="margin-bottom:1rem">
        @for (s of statuts; track s) {
          <button class="chip" [class.active]="statut() === s" (click)="statut.set(s); load()">{{ st(s).label }}</button>
        }
      </div>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <app-error [message]="error()" /> }
      @else if (!items().length) { <app-empty title="لا توجد منشورات" text="لا يوجد أي محتوى بهذه الحالة." /> }
      @else {
        <div class="stack">
          @for (c of items(); track c.idContenu) {
            <div class="card">
              <div class="row-between">
                <div>
                  <div class="small muted">{{ typeLabel(c) }} · {{ c.categorie }} · {{ c.auteurNom }} · {{ c.dateCreation | arDate }}
                    @if (c.idDemandeOrigine) { · من الطلب {{ c.idDemandeOrigine }} }</div>
                  <h3>{{ c.titre }}</h3>
                </div>
                <app-badge [text]="st(c.statut).label" [tone]="st(c.statut).tone" />
              </div>
              <details style="margin:.5rem 0"><summary class="small" style="cursor:pointer">قراءة المحتوى</summary>
                <p style="white-space:pre-line;margin-top:.5rem;line-height:1.9">{{ c.corps }}</p>
                @if (c.type === 'PROBLEME_RESOLU') {
                  <p class="small" style="color:var(--amber)">تأكّد من خلوّ النص من أي معلومة شخصية قبل النشر (RG18).</p>
                }
              </details>
              <div class="row">
                @if (c.statut === 'PENDING_REVIEW') {
                  <button class="btn btn-primary btn-sm" (click)="ouvrir('approuver', c)">نشر</button>
                  <button class="btn btn-outline btn-sm" (click)="ouvrir('modification', c)">طلب تعديل</button>
                  <button class="btn btn-danger btn-sm" (click)="ouvrir('refuser', c)">رفض</button>
                }
                @if (c.statut !== 'ARCHIVED') { <button class="btn btn-danger btn-sm" (click)="ouvrir('archiver', c)">أرشفة</button> }
                <button class="btn btn-outline btn-sm" (click)="voirHistorique(c)">السجل</button>
              </div>
            </div>
          }
        </div>
      }
    </div>

    @if (action(); as a) {
      <app-modal [title]="cfg[a].titre" (closed)="action.set(null)">
        <p class="small" style="margin-bottom:.6rem">«{{ cible()?.titre }}»</p>
        <div class="field"><label for="mo">السبب {{ cfg[a].motifObligatoire ? '(إجباري)' : '(اختياري)' }}</label>
          <textarea id="mo" rows="3" maxlength="1000" [(ngModel)]="motif"></textarea></div>
        <div class="row" style="justify-content:flex-end;margin-top:1rem">
          <button class="btn btn-outline" (click)="action.set(null)">رجوع</button>
          <button [class]="'btn ' + cfg[a].ton" [disabled]="busy() || (cfg[a].motifObligatoire && !motif.trim())" (click)="confirmer(a)">{{ cfg[a].bouton }}</button>
        </div>
      </app-modal>
    }

    @if (histo(); as h) {
      <app-modal title="سجل قرارات المحتوى" (closed)="histo.set(null)">
        @if (!h.length) { <p class="muted small">لا يوجد سجل.</p> }
        <ol style="margin:0;padding-inline-start:1.2rem" class="small">
          @for (x of h; track $index) {
            <li style="margin-bottom:.5rem"><strong>{{ x.ancienStatut ? st(x.ancienStatut).label + ' ← ' : '' }}{{ st(x.nouveauStatut).label }}</strong>
              <div class="muted">{{ x.dateChangement | arDate: 'datetime' }} — {{ x.auteurNom }}</div>
              @if (x.motif) { <div>{{ x.motif }}</div> }</li>
          }
        </ol>
        <div class="row" style="justify-content:flex-end;margin-top:1rem"><button class="btn btn-outline" (click)="histo.set(null)">إغلاق</button></div>
      </app-modal>
    }`,
})
export class AdminModerationComponent implements OnInit {
  private svc = inject(ContenuService);
  private toast = inject(ToastService);

  cfg = ACTIONS;
  statuts: StatutContenu[] = ['PENDING_REVIEW', 'PUBLISHED', 'DRAFT', 'REJECTED', 'ARCHIVED'];
  statut = signal<StatutContenu>('PENDING_REVIEW');
  items = signal<ContenuGestion[]>([]);
  loading = signal(true);
  error = signal('');
  busy = signal(false);
  action = signal<Action | null>(null);
  cible = signal<ContenuGestion | null>(null);
  histo = signal<HistoriqueContenu[] | null>(null);
  motif = '';

  st(s: StatutContenu) { return STATUT_CONTENU_LABELS[s]; }
  typeLabel(c: ContenuGestion) { return TYPE_CONTENU_LABELS[c.type]; }

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true); this.error.set('');
    this.svc.contenusAdmin(this.statut()).subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: (e) => { this.error.set(messageErreur(e)); this.loading.set(false); },
    });
  }

  ouvrir(a: Action, c: ContenuGestion) { this.motif = ''; this.cible.set(c); this.action.set(a); }

  voirHistorique(c: ContenuGestion) {
    this.svc.historique(c.idContenu).subscribe({
      next: (h) => this.histo.set(h),
      error: (e) => this.toast.error(messageErreur(e)),
    });
  }

  confirmer(a: Action) {
    const c = this.cible(); if (!c) return;
    const m = this.motif.trim();
    const call = a === 'approuver' ? this.svc.approuver(c.idContenu, m || null)
      : a === 'refuser' ? this.svc.refuser(c.idContenu, m)
      : a === 'modification' ? this.svc.demanderModification(c.idContenu, m)
      : this.svc.archiver(c.idContenu, m || null);
    this.busy.set(true);
    call.subscribe({
      next: () => {
        this.toast.success({ approuver: 'تم نشر المحتوى.', refuser: 'تم رفض المحتوى.', modification: 'تم إرجاع المحتوى إلى الخبير للتعديل.', archiver: 'تمت أرشفة المحتوى.' }[a]);
        this.busy.set(false); this.action.set(null); this.load();
      },
      error: (e) => { this.toast.error(messageErreur(e)); this.busy.set(false); this.action.set(null); },
    });
  }
}

/** Gestion des catégories de la bibliothèque (admin). */
@Component({
  selector: 'app-admin-categories',
  imports: [FormsModule, ...UI],
  template: `
    <div class="page" style="max-width:760px">
      <app-page-header title="التصنيفات" subtitle="تصنيفات المكتبة الفلاحية (الزراعات، الأمراض، الري، التسميد…)." />
      <div class="card" style="margin-bottom:1rem">
        <div class="row">
          <div class="field" style="flex:1;min-width:200px"><label for="nv">تصنيف جديد</label>
            <input id="nv" maxlength="100" [(ngModel)]="nouveau" (keydown.enter)="creer()"></div>
          <button class="btn btn-primary" style="align-self:flex-end" [disabled]="busy() || !nouveau.trim()" (click)="creer()">إضافة</button>
        </div>
        @if (formError()) { <div class="alert alert-error small" style="margin-top:.7rem" role="alert">{{ formError() }}</div> }
      </div>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <app-error [message]="error()" /> }
      @else if (!items().length) { <app-empty title="لا توجد تصنيفات" text="أضف أول تصنيف ليتمكن الخبراء من نشر محتواهم." /> }
      @else {
        <div class="card">
          @for (c of items(); track c.idCategorie) {
            <div class="row-between" style="padding:.6rem 0;border-bottom:1px solid #edf3ee">
              @if (edition()?.idCategorie === c.idCategorie) {
                <input style="flex:1" maxlength="100" [(ngModel)]="libelle" (keydown.enter)="renommer(c)" [attr.aria-label]="'اسم التصنيف'">
                <div class="row">
                  <button class="btn btn-primary btn-sm" [disabled]="busy() || !libelle.trim()" (click)="renommer(c)">حفظ</button>
                  <button class="btn btn-outline btn-sm" (click)="edition.set(null)">إلغاء</button>
                </div>
              } @else {
                <strong>{{ c.libelle }}</strong>
                <div class="row">
                  <button class="btn btn-outline btn-sm" (click)="edition.set(c); libelle = c.libelle">إعادة تسمية</button>
                  <button class="btn btn-danger btn-sm" (click)="suppr.set(c)">حذف</button>
                </div>
              }
            </div>
          }
        </div>
      }
    </div>

    @if (suppr(); as c) {
      <app-modal title="تأكيد حذف التصنيف" (closed)="suppr.set(null)">
        <p>هل تريد حذف التصنيف «{{ c.libelle }}»؟ لا يمكن حذف تصنيف مرتبط بمحتويات.</p>
        <div class="row" style="justify-content:flex-end;margin-top:1rem">
          <button class="btn btn-outline" (click)="suppr.set(null)">رجوع</button>
          <button class="btn btn-danger" [disabled]="busy()" (click)="supprimer(c)">نعم، حذف</button>
        </div>
      </app-modal>
    }`,
})
export class AdminCategoriesComponent implements OnInit {
  private svc = inject(ContenuService);
  private toast = inject(ToastService);

  items = signal<Categorie[]>([]);
  loading = signal(true);
  error = signal('');
  busy = signal(false);
  formError = signal('');
  edition = signal<Categorie | null>(null);
  suppr = signal<Categorie | null>(null);
  nouveau = '';
  libelle = '';

  ngOnInit() { this.load(); }

  load() {
    this.svc.categories().subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: (e) => { this.error.set(messageErreur(e)); this.loading.set(false); },
    });
  }

  private fin(succes: string, apres?: () => void) {
    return {
      next: () => { this.toast.success(succes); this.busy.set(false); apres?.(); this.load(); },
      error: (e: unknown) => { this.formError.set(messageErreur(e, { 409: 'هذا التصنيف موجود أو مرتبط بمحتويات.' })); this.toast.error(this.formError()); this.busy.set(false); this.suppr.set(null); },
    };
  }

  creer() {
    this.formError.set(''); this.busy.set(true);
    this.svc.creerCategorie(this.nouveau.trim()).subscribe(this.fin('تمت إضافة التصنيف.', () => (this.nouveau = '')));
  }
  renommer(c: Categorie) {
    this.formError.set(''); this.busy.set(true);
    this.svc.renommerCategorie(c.idCategorie, this.libelle.trim()).subscribe(this.fin('تم تغيير اسم التصنيف.', () => this.edition.set(null)));
  }
  supprimer(c: Categorie) {
    this.formError.set(''); this.busy.set(true);
    this.svc.supprimerCategorie(c.idCategorie).subscribe(this.fin('تم حذف التصنيف.', () => this.suppr.set(null)));
  }
}
