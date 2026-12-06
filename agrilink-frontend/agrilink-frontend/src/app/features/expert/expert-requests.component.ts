import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Affectation } from '../../core/models/diagnostic.model';
import { messageErreur } from '../../core/services/api-error';
import { AffectationService } from '../../core/services/affectation.service';
import { ToastService } from '../../core/services/toast.service';
import { UI } from '../../shared/components/ui.components';
import { ArDatePipe } from '../../shared/pipes/format.pipes';
import { DECISION_LABELS } from '../../shared/util/labels';

type Filtre = 'attente' | 'actives' | 'toutes';
const STATUTS_ACTIFS = ['ASSIGNED', 'IN_ANALYSIS', 'WAITING_FOR_FARMER'];

/** Demandes affectées à l'expert : confirmation / refus (RG13, RG14), accès au dossier. */
@Component({
  selector: 'app-expert-requests',
  imports: [FormsModule, RouterLink, ArDatePipe, ...UI],
  template: `
    <div class="page">
      <app-page-header title="الطلبات المسندة إليّ"
        subtitle="أكّد الطلب قبل بدء معالجته. عند الرفض يبحث النظام عن خبير آخر ولن يُعاد الطلب إليك." />

      <div class="chips" style="margin-bottom:1rem">
        <button class="chip" [class.active]="filtre() === 'attente'" (click)="filtre.set('attente')">بانتظار ردّي ({{ nbAttente() }})</button>
        <button class="chip" [class.active]="filtre() === 'actives'" (click)="filtre.set('actives')">قيد المعالجة ({{ nbActives() }})</button>
        <button class="chip" [class.active]="filtre() === 'toutes'" (click)="filtre.set('toutes')">الكل ({{ items().length }})</button>
      </div>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <app-error [message]="error()" /> }
      @else if (!visibles().length) {
        <app-empty title="لا توجد طلبات هنا" text="ستظهر هنا الطلبات التي يُسندها إليك النظام أو الإدارة." />
      } @else {
        <div class="stack">
          @for (a of visibles(); track a.idAffectation) {
            <div class="card">
              <div class="row-between">
                <div>
                  <div class="small muted">طلب رقم {{ a.idDemande }} · أُسند في {{ a.dateAffectation | arDate: 'datetime' }}
                    · {{ a.mode === 'MANUELLE' ? 'إسناد يدوي' : 'إسناد تلقائي' }}</div>
                  <h3>{{ a.culture }} — {{ a.typeProbleme }}</h3>
                </div>
                <div class="row">
                  <app-status-badge [statut]="a.statutDemande" />
                  <app-badge [text]="deci(a).label" [tone]="deci(a).tone" />
                </div>
              </div>
              <p class="small" style="margin:.6rem 0;white-space:pre-line">{{ a.description.length > 220 ? a.description.slice(0, 220) + '…' : a.description }}</p>
              <p class="small muted">تاريخ ظهور المشكل: {{ a.dateApparition | arDate }}</p>
              @if (a.motifRefus) { <p class="small muted">سبب الرفض: {{ a.motifRefus }}</p> }
              <div class="row" style="margin-top:.8rem">
                @if (a.decision === 'EN_ATTENTE') {
                  <button class="btn btn-primary btn-sm" [disabled]="busy() === a.idAffectation" (click)="confirmer(a)">تأكيد التكفّل بالطلب</button>
                  <button class="btn btn-danger btn-sm" [disabled]="busy() === a.idAffectation" (click)="refus.set(a); motif = ''">رفض</button>
                } @else if (a.decision === 'CONFIRMEE') {
                  <a [routerLink]="[a.idDemande]" class="btn btn-outline btn-sm">فتح ملف التشخيص</a>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>

    @if (refus(); as a) {
      <app-modal title="رفض الطلب" (closed)="refus.set(null)">
        <p class="small muted" style="margin-bottom:.7rem">سيُبحث عن خبير آخر لهذا الطلب. السبب اختياري.</p>
        <div class="field"><label for="motif">سبب الرفض (اختياري)</label>
          <textarea id="motif" rows="3" maxlength="500" [(ngModel)]="motif"></textarea></div>
        <div class="row" style="justify-content:flex-end;margin-top:1rem">
          <button class="btn btn-outline" (click)="refus.set(null)">رجوع</button>
          <button class="btn btn-danger" [disabled]="busy() === a.idAffectation" (click)="refuser(a)">تأكيد الرفض</button>
        </div>
      </app-modal>
    }`,
})
export class ExpertRequestsComponent implements OnInit {
  private svc = inject(AffectationService);
  private toast = inject(ToastService);

  items = signal<Affectation[]>([]);
  filtre = signal<Filtre>('attente');
  loading = signal(true);
  error = signal('');
  busy = signal<number | null>(null);
  refus = signal<Affectation | null>(null);
  motif = '';

  nbAttente = computed(() => this.items().filter((a) => a.decision === 'EN_ATTENTE').length);
  nbActives = computed(() => this.items().filter((a) => this.active(a)).length);
  visibles = computed(() => {
    const f = this.filtre();
    return this.items().filter((a) => f === 'toutes' || (f === 'attente' ? a.decision === 'EN_ATTENTE' : this.active(a)));
  });

  deci(a: Affectation) { return DECISION_LABELS[a.decision]; }
  private active(a: Affectation) { return a.decision === 'CONFIRMEE' && STATUTS_ACTIFS.includes(a.statutDemande); }

  ngOnInit() { this.load(); }

  load() {
    this.svc.mesAffectations().subscribe({
      next: (r) => {
        this.items.set([...r].sort((x, y) => y.dateAffectation.localeCompare(x.dateAffectation)));
        // Par défaut : si rien n'attend de réponse, on montre les demandes en cours.
        if (this.filtre() === 'attente' && !r.some((a) => a.decision === 'EN_ATTENTE')) this.filtre.set('actives');
        this.loading.set(false);
      },
      error: (e) => { this.error.set(messageErreur(e)); this.loading.set(false); },
    });
  }

  confirmer(a: Affectation) {
    this.busy.set(a.idAffectation);
    this.svc.confirmer(a.idAffectation).subscribe({
      next: () => { this.toast.success('تم تأكيد التكفّل بالطلب. يمكنك الآن بدء التحليل.'); this.busy.set(null); this.load(); },
      error: (e) => { this.toast.error(messageErreur(e)); this.busy.set(null); },
    });
  }

  refuser(a: Affectation) {
    this.busy.set(a.idAffectation);
    this.svc.refuser(a.idAffectation, this.motif.trim()).subscribe({
      next: () => { this.toast.success('تم رفض الطلب.'); this.refus.set(null); this.busy.set(null); this.load(); },
      error: (e) => { this.toast.error(messageErreur(e)); this.refus.set(null); this.busy.set(null); },
    });
  }
}
