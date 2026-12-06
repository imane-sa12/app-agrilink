import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Consentement } from '../../core/models/library.model';
import { Echange, Recommandation } from '../../core/models/diagnostic.model';
import { StatutDemande } from '../../core/models/demande.model';
import { messageErreur } from '../../core/services/api-error';
import { ContenuService } from '../../core/services/contenu.service';
import { DiagnosticService } from '../../core/services/diagnostic.service';
import { ToastService } from '../../core/services/toast.service';
import { DOSSIER_UI } from '../../shared/components/dossier.components';
import { UI } from '../../shared/components/ui.components';
import { ArDatePipe } from '../../shared/pipes/format.pipes';

/** Échanges avec l'expert et recommandations d'une demande (côté agriculteur). */
@Component({
  selector: 'app-farmer-exchanges',
  imports: [FormsModule, ...UI, ...DOSSIER_UI],
  template: `
    @if (loading()) { <app-loading /> }
    @else {
      <h4 style="margin-bottom:.5rem">التوصيات</h4>
      <app-recommandations-list [items]="recos()" emptyText="لم يُرسل الخبير أي توصية بعد." />

      <h4 style="margin:1rem 0 .5rem">المراسلات مع الخبير</h4>
      <app-echanges-list [items]="echanges()" emptyText="لا توجد مراسلات بعد." />

      @if (statut() === 'WAITING_FOR_FARMER') {
        <div class="alert alert-warn" style="margin:1rem 0 .6rem">الخبير ينتظر ردّك لمتابعة التحليل.</div>
        <div class="field"><textarea rows="3" maxlength="5000" [(ngModel)]="reponse" aria-label="ردّك على الخبير" placeholder="اكتب ردّك هنا…"></textarea></div>
        @if (err()) { <div class="alert alert-error small" style="margin-top:.5rem" role="alert">{{ err() }}</div> }
        <button class="btn btn-primary btn-sm" style="margin-top:.6rem" [disabled]="sending() || !reponse.trim()" (click)="repondre()">
          {{ sending() ? 'جارٍ الإرسال…' : 'إرسال الردّ' }}</button>
      }
    }`,
})
export class FarmerExchangesComponent implements OnInit {
  private svc = inject(DiagnosticService);
  private toast = inject(ToastService);

  idDemande = input.required<number>();
  statut = input.required<StatutDemande>();
  /** Émis après un ردّ : le parent recharge la demande (le statut a changé). */
  changed = output<void>();

  echanges = signal<Echange[]>([]);
  recos = signal<Recommandation[]>([]);
  loading = signal(true);
  sending = signal(false);
  err = signal('');
  reponse = '';

  ngOnInit() { this.charger(); }

  charger() {
    let restant = 2;
    const fin = () => { if (--restant === 0) this.loading.set(false); };
    this.svc.echanges(this.idDemande()).subscribe({ next: (r) => { this.echanges.set(r); fin(); }, error: () => fin() });
    this.svc.recommandations(this.idDemande()).subscribe({ next: (r) => { this.recos.set(r); fin(); }, error: () => fin() });
  }

  repondre() {
    this.err.set(''); this.sending.set(true);
    this.svc.repondre(this.idDemande(), this.reponse.trim()).subscribe({
      next: () => {
        this.toast.success('تم إرسال ردّك إلى الخبير.');
        this.reponse = ''; this.sending.set(false); this.charger(); this.changed.emit();
      },
      error: (e) => { this.err.set(messageErreur(e)); this.sending.set(false); },
    });
  }
}

/** Consentement de l'agriculteur au partage anonymisé de son problème résolu (RG16, RG18). */
@Component({
  selector: 'app-consent-card',
  imports: [ArDatePipe, ...UI],
  template: `
    <div class="card">
      <h3 style="margin-bottom:.4rem">مشاركة المشكل المحلول</h3>
      <p class="muted small">يمكنك الموافقة على نشر مشكلك وحلّه في المكتبة الفلاحية دون أي معلومات شخصية، بعد مراجعة الإدارة.</p>
      @if (loading()) { <app-loading /> }
      @else {
        @if (c(); as c) {
          <p class="small" style="margin-top:.6rem">
            قرارك الحالي: <app-badge [text]="c.accepte ? 'موافق' : 'غير موافق'" [tone]="c.accepte ? 'success' : 'neutral'" />
            <span class="muted"> · {{ c.dateDecision | arDate: 'datetime' }}</span></p>
        } @else {
          <p class="small muted" style="margin-top:.6rem">لم تتخذ أي قرار بعد.</p>
        }
        @if (err()) { <div class="alert alert-error small" style="margin-top:.6rem" role="alert">{{ err() }}</div> }
        <div class="row" style="margin-top:.7rem">
          <button class="btn btn-primary btn-sm" [disabled]="saving() || c()?.accepte === true" (click)="demander(true)">أوافق على النشر</button>
          <button class="btn btn-outline btn-sm" [disabled]="saving() || c()?.accepte === false" (click)="demander(false)">لا أوافق</button>
        </div>
      }
    </div>
    @if (confirm()) {
      <app-modal title="تأكيد الموافقة" (closed)="confirm.set(false)">
        <p>سيُقترح مشكلك وتوصية الخبير للنشر في المكتبة بشكل مجهول بعد مراجعة الإدارة. هل تؤكد؟</p>
        <div class="row" style="justify-content:flex-end;margin-top:1rem">
          <button class="btn btn-outline" (click)="confirm.set(false)">رجوع</button>
          <button class="btn btn-primary" (click)="enregistrer(true)">نعم، أوافق</button>
        </div>
      </app-modal>
    }`,
})
export class ConsentCardComponent implements OnInit {
  private svc = inject(ContenuService);
  private toast = inject(ToastService);
  idDemande = input.required<number>();

  c = signal<Consentement | null>(null);
  loading = signal(true);
  saving = signal(false);
  err = signal('');
  confirm = signal(false);

  ngOnInit() {
    this.svc.consentement(this.idDemande()).subscribe({
      next: (r) => { this.c.set(r); this.loading.set(false); },
      error: () => this.loading.set(false), // 404 = aucune décision enregistrée
    });
  }

  demander(accepte: boolean) { accepte ? this.confirm.set(true) : this.enregistrer(false); }

  enregistrer(accepte: boolean) {
    this.confirm.set(false); this.err.set(''); this.saving.set(true);
    this.svc.enregistrerConsentement(this.idDemande(), accepte).subscribe({
      next: (r) => { this.c.set(r); this.saving.set(false); this.toast.success('تم تسجيل قرارك.'); },
      error: (e) => { this.err.set(messageErreur(e)); this.saving.set(false); },
    });
  }
}
