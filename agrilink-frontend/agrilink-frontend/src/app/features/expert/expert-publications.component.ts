import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Categorie, ContenuGestion, StatutContenu, TypeContenu } from '../../core/models/library.model';
import { messageErreur } from '../../core/services/api-error';
import { ContenuService } from '../../core/services/contenu.service';
import { LibraryService } from '../../core/services/library.service';
import { ToastService } from '../../core/services/toast.service';
import { UI } from '../../shared/components/ui.components';
import { ArDatePipe } from '../../shared/pipes/format.pipes';
import { STATUT_CONTENU_LABELS, TYPES_CONTENU_EXPERT, TYPE_CONTENU_LABELS } from '../../shared/util/labels';

/** Publications de l'expert : DRAFT → PENDING_REVIEW → PUBLISHED / REJECTED / ARCHIVED (RG9, RG10). */
@Component({
  selector: 'app-expert-publications',
  imports: [FormsModule, ArDatePipe, ...UI],
  template: `
    <div class="page">
      <app-page-header title="منشوراتي" subtitle="مقالات ونصائح وأدلة وتنبيهات. لا تظهر للفلاحين إلا بعد مراجعة الإدارة.">
        <button class="btn btn-primary" (click)="nouveau()">+ منشور جديد</button>
      </app-page-header>

      @if (formOuvert()) {
        <div class="card" style="margin-bottom:1rem">
          <h3 style="margin-bottom:.8rem">{{ editId() ? 'تعديل المنشور' : 'منشور جديد' }}</h3>
          @if (editStatut() === 'PUBLISHED') {
            <div class="alert alert-warn small" style="margin-bottom:.8rem">تعديل منشور منشور يُرجعه إلى المراجعة ويُسحب من المكتبة العامة إلى حين الموافقة عليه من جديد.</div>
          }
          <div class="form-grid">
            <div class="field full"><label for="t">العنوان</label>
              <input id="t" maxlength="200" [(ngModel)]="titre" name="titre"></div>
            <div class="field"><label for="ty">النوع</label>
              @if (typeFixe()) { <input id="ty" disabled [value]="typeLabel(type)"> }
              @else {
                <select id="ty" [(ngModel)]="type" name="type">
                  @for (t of types; track t) { <option [ngValue]="t">{{ typeLabel(t) }}</option> }
                </select>
              }</div>
            <div class="field"><label for="c">التصنيف</label>
              <select id="c" [(ngModel)]="categorieId" name="categorieId">
                <option [ngValue]="null">— اختر —</option>
                @for (c of categories(); track c.idCategorie) { <option [ngValue]="c.idCategorie">{{ c.libelle }}</option> }
              </select></div>
            <div class="field full"><label for="b">المحتوى</label>
              <textarea id="b" rows="10" maxlength="20000" [(ngModel)]="corps" name="corps"></textarea>
              <span class="hint">{{ corps.length }} / 20000</span></div>
          </div>
          @if (formError()) { <div class="alert alert-error" style="margin-top:.8rem" role="alert">{{ formError() }}</div> }
          <div class="row" style="justify-content:flex-end;margin-top:1rem">
            <button class="btn btn-outline" (click)="formOuvert.set(false)">إلغاء</button>
            <button class="btn btn-primary" [disabled]="saving()" (click)="enregistrer()">{{ saving() ? 'جارٍ الحفظ…' : 'حفظ' }}</button>
          </div>
        </div>
      }

      @if (loading()) { <app-loading /> }
      @else if (error()) { <app-error [message]="error()" /> }
      @else if (!items().length) { <app-empty title="لا توجد منشورات" text="ابدأ بكتابة مقال أو نصيحة لمشاركة خبرتك مع الفلاحين." /> }
      @else {
        <div class="stack">
          @for (c of items(); track c.idContenu) {
            <div class="card">
              <div class="row-between">
                <div>
                  <div class="small muted">{{ typeLabel(c.type) }} · {{ c.categorie }} · {{ c.dateCreation | arDate }}
                    @if (c.idDemandeOrigine) { · مشكل محلول من الطلب {{ c.idDemandeOrigine }} }</div>
                  <h3>{{ c.titre }}</h3>
                </div>
                <app-badge [text]="st(c.statut).label" [tone]="st(c.statut).tone" />
              </div>
              <details style="margin:.5rem 0"><summary class="small" style="cursor:pointer">عرض النص</summary>
                <p style="white-space:pre-line;margin-top:.5rem;line-height:1.9">{{ c.corps }}</p></details>
              <div class="row">
                @if (peutModifier(c)) { <button class="btn btn-outline btn-sm" (click)="modifier(c)">تعديل</button> }
                @if (c.statut === 'DRAFT') { <button class="btn btn-primary btn-sm" [disabled]="busy() === c.idContenu" (click)="soumettre(c)">تقديم للمراجعة</button> }
                @if (c.statut !== 'ARCHIVED') { <button class="btn btn-danger btn-sm" (click)="suppr.set(c)">حذف</button> }
                @if (c.statut === 'PENDING_REVIEW') { <span class="small muted">قيد مراجعة الإدارة، لا يمكن تعديله الآن.</span> }
              </div>
            </div>
          }
        </div>
      }
    </div>

    @if (suppr(); as c) {
      <app-modal title="تأكيد الحذف" (closed)="suppr.set(null)">
        <p>سيُسحب «{{ c.titre }}» من النشر ويُؤرشف (يُحتفظ بسجلّه). هل تريد المتابعة؟</p>
        <div class="row" style="justify-content:flex-end;margin-top:1rem">
          <button class="btn btn-outline" (click)="suppr.set(null)">رجوع</button>
          <button class="btn btn-danger" [disabled]="busy() === c.idContenu" (click)="supprimer(c)">نعم، حذف</button>
        </div>
      </app-modal>
    }`,
})
export class ExpertPublicationsComponent implements OnInit {
  private svc = inject(ContenuService);
  private lib = inject(LibraryService);
  private toast = inject(ToastService);

  types = TYPES_CONTENU_EXPERT;
  items = signal<ContenuGestion[]>([]);
  categories = signal<Categorie[]>([]);
  loading = signal(true);
  error = signal('');
  busy = signal<number | null>(null);
  suppr = signal<ContenuGestion | null>(null);

  formOuvert = signal(false);
  editId = signal<number | null>(null);
  editStatut = signal<StatutContenu | null>(null);
  typeFixe = signal(false);
  saving = signal(false);
  formError = signal('');
  titre = ''; corps = ''; type: TypeContenu = 'ARTICLE'; categorieId: number | null = null;

  st(s: StatutContenu) { return STATUT_CONTENU_LABELS[s]; }
  typeLabel(t: TypeContenu) { return TYPE_CONTENU_LABELS[t]; }
  peutModifier(c: ContenuGestion) { return c.statut === 'DRAFT' || c.statut === 'PUBLISHED' || c.statut === 'REJECTED'; }

  ngOnInit() {
    this.charger();
    this.lib.categories().subscribe({ next: (c) => this.categories.set(c), error: () => {} });
  }

  private charger() {
    this.svc.mesContenus().subscribe({
      next: (r) => { this.items.set([...r].sort((a, b) => b.dateCreation.localeCompare(a.dateCreation))); this.loading.set(false); },
      error: (e) => { this.error.set(messageErreur(e)); this.loading.set(false); },
    });
  }

  nouveau() {
    this.editId.set(null); this.editStatut.set(null); this.typeFixe.set(false); this.formError.set('');
    this.titre = ''; this.corps = ''; this.type = 'ARTICLE'; this.categorieId = null;
    this.formOuvert.set(true);
  }

  modifier(c: ContenuGestion) {
    this.editId.set(c.idContenu); this.editStatut.set(c.statut); this.formError.set('');
    this.typeFixe.set(c.type === 'PROBLEME_RESOLU');
    this.titre = c.titre; this.corps = c.corps; this.type = c.type; this.categorieId = c.idCategorie;
    this.formOuvert.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  enregistrer() {
    this.formError.set('');
    if (!this.titre.trim() || !this.corps.trim() || !this.categorieId) {
      this.formError.set('العنوان والمحتوى والتصنيف حقول إجبارية.');
      return;
    }
    const req = { titre: this.titre.trim(), corps: this.corps.trim(), type: this.type, categorieId: this.categorieId };
    const id = this.editId();
    this.saving.set(true);
    (id ? this.svc.modifier(id, req) : this.svc.creer(req)).subscribe({
      next: () => {
        this.toast.success(id ? 'تم تحديث المنشور.' : 'تم حفظ المنشور كمسودة.');
        this.saving.set(false); this.formOuvert.set(false); this.charger();
      },
      error: (e) => { this.formError.set(messageErreur(e)); this.saving.set(false); },
    });
  }

  soumettre(c: ContenuGestion) {
    this.busy.set(c.idContenu);
    this.svc.soumettre(c.idContenu).subscribe({
      next: () => { this.toast.success('تم تقديم المنشور لمراجعة الإدارة.'); this.busy.set(null); this.charger(); },
      error: (e) => { this.toast.error(messageErreur(e)); this.busy.set(null); },
    });
  }

  supprimer(c: ContenuGestion) {
    this.busy.set(c.idContenu);
    this.svc.supprimer(c.idContenu).subscribe({
      next: () => { this.toast.success('تم سحب المنشور وأرشفته.'); this.busy.set(null); this.suppr.set(null); this.charger(); },
      error: (e) => { this.toast.error(messageErreur(e)); this.busy.set(null); this.suppr.set(null); },
    });
  }
}
