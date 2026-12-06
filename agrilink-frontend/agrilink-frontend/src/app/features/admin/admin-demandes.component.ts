import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HistoriqueStatut, StatutDemande } from '../../core/models/demande.model';
import { Affectation, DemandeSupervision, Dossier, ExpertCandidat } from '../../core/models/diagnostic.model';
import { AdminService } from '../../core/services/admin.service';
import { messageErreur } from '../../core/services/api-error';
import { ToastService } from '../../core/services/toast.service';
import { DOSSIER_UI } from '../../shared/components/dossier.components';
import { UI } from '../../shared/components/ui.components';
import { ArDatePipe } from '../../shared/pipes/format.pipes';
import { DECISION_LABELS, STATUT_LABELS } from '../../shared/util/labels';

/** Supervision de toutes les demandes (RG5 : l'admin voit tout). */
@Component({
  selector: 'app-admin-demandes',
  imports: [FormsModule, RouterLink, ArDatePipe, ...UI],
  template: `
    <div class="page">
      <app-page-header title="الطلبات" subtitle="الإشراف على كل الطلبات، والإسناد اليدوي للطلبات التي لم يجد لها النظام خبيراً." />
      <div class="row" style="margin-bottom:1rem">
        <div class="field" style="min-width:240px"><label for="st">تصفية حسب الحالة</label>
          <select id="st" [(ngModel)]="statut" (ngModelChange)="load()">
            <option value="">كل الحالات</option>
            @for (s of statuts; track s) { <option [value]="s">{{ label(s) }}</option> }
          </select></div>
      </div>
      @if (loading()) { <app-loading /> }
      @else if (error()) { <app-error [message]="error()" /> }
      @else if (!items().length) { <app-empty title="لا توجد طلبات" text="لا يوجد أي طلب مطابق لهذه التصفية." /> }
      @else {
        <div class="table-wrap"><table>
          <thead><tr><th>#</th><th>الطلب</th><th>الفلاح</th><th>الحالة</th><th>الخبير الحالي</th><th>التاريخ</th><th></th></tr></thead>
          <tbody>
            @for (d of items(); track d.idDemande) {
              <tr>
                <td>{{ d.idDemande }}</td>
                <td><strong>{{ d.culture }}</strong><div class="small muted">{{ d.typeProbleme }}@if (d.specialite) { · {{ d.specialite }} }</div></td>
                <td>{{ d.agriculteurNom }}</td>
                <td><app-status-badge [statut]="d.statut" /></td>
                <td class="small">{{ d.expertActuelNom || '—' }}</td>
                <td class="small">{{ d.dateCreation | arDate }}</td>
                <td><a [routerLink]="[d.idDemande]" class="btn btn-outline btn-sm">
                  {{ d.statut === 'EN_ATTENTE_D_ATTRIBUTION' ? 'إسناد' : 'التفاصيل' }}</a></td>
              </tr>
            }
          </tbody></table></div>
      }
    </div>`,
})
export class AdminDemandesComponent implements OnInit {
  private svc = inject(AdminService);
  statuts = Object.keys(STATUT_LABELS) as StatutDemande[];
  statut: StatutDemande | '' = '';
  items = signal<DemandeSupervision[]>([]);
  loading = signal(true);
  error = signal('');

  label(s: StatutDemande) { return STATUT_LABELS[s].label; }
  ngOnInit() { this.load(); }
  load() {
    this.loading.set(true); this.error.set('');
    this.svc.demandes(this.statut).subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: (e) => { this.error.set(messageErreur(e)); this.loading.set(false); },
    });
  }
}

/** Détail d'une demande : dossier, historiques, affectation manuelle (RG13 : l'expert confirmera ensuite). */
@Component({
  selector: 'app-admin-demande-detail',
  imports: [RouterLink, ArDatePipe, ...UI, ...DOSSIER_UI],
  template: `
    <div class="page">
      <a routerLink="../" class="small">← العودة إلى الطلبات</a>
      @if (loading()) { <app-loading /> }
      @else if (error()) { <div style="margin-top:1rem"><app-error [message]="error()" /></div> }
      @else if (d(); as d) {
        <div class="page-head" style="margin-top:.8rem">
          <div>
            <div class="small muted">طلب رقم {{ d.idDemande }}</div>
            <h1 style="font-size:clamp(1.5rem,3vw,2.1rem)">{{ d.probleme.culture }} — {{ d.probleme.typeProbleme }}</h1>
          </div>
          <app-status-badge [statut]="d.statutDemande" />
        </div>

        <div class="split">
          <div class="stack">
            <app-dossier-view [d]="d" />
            <div class="card"><h3 style="margin-bottom:.6rem">المراسلات</h3><app-echanges-list [items]="d.echanges" /></div>
            <div class="card"><h3 style="margin-bottom:.6rem">التوصيات</h3><app-recommandations-list [items]="d.recommandations" /></div>
          </div>

          <div class="stack">
            @if (peutAffecter()) {
              <div class="card">
                <h3 style="margin-bottom:.4rem">إسناد يدوي</h3>
                <p class="small muted" style="margin-bottom:.6rem">الخبراء المؤهلون (باستثناء من رفض الطلب). سيؤكد الخبير المختار الطلب قبل معالجته.</p>
                @if (!candidats().length) { <div class="alert alert-warn small">لا يوجد خبير مؤهّل حالياً.</div> }
                @for (c of candidats(); track c.idExpert) {
                  <div class="row-between" style="padding:.55rem 0;border-top:1px solid #edf3ee">
                    <span><strong>{{ c.prenom }} {{ c.nom }}</strong><br>
                      <span class="small muted">{{ c.disponible ? 'متاح' : 'غير متاح' }} · الحمل الحالي: {{ c.chargeReelle }}</span></span>
                    <button class="btn btn-primary btn-sm" [disabled]="busy()" (click)="choix.set(c)">إسناد</button>
                  </div>
                }
              </div>
            }

            <div class="card">
              <h3 style="margin-bottom:.6rem">سجل الإسنادات</h3>
              @if (!affectations().length) { <p class="muted small">لا توجد محاولات إسناد.</p> }
              @for (a of affectations(); track a.idAffectation) {
                <div style="padding:.5rem 0;border-top:1px solid #edf3ee" class="small">
                  <strong>{{ a.expertNom }}</strong> <app-badge [text]="deci(a).label" [tone]="deci(a).tone" />
                  <div class="muted">{{ a.dateAffectation | arDate: 'datetime' }} · {{ a.mode === 'MANUELLE' ? 'يدوي' : 'تلقائي' }}</div>
                  @if (a.motifRefus) { <div class="muted">السبب: {{ a.motifRefus }}</div> }
                </div>
              }
            </div>

            <div class="card">
              <h3 style="margin-bottom:.6rem">تتبّع الحالة</h3>
              @if (!histo().length) { <p class="muted small">لا يوجد سجل.</p> }
              <ol class="timeline">
                @for (h of histo(); track h.idHistorique) {
                  <li><strong>{{ lab(h.nouveauStatut) }}</strong>
                    <div class="small muted">{{ h.dateChangement | arDate: 'datetime' }} — {{ h.auteurNom === 'Système' ? 'النظام' : h.auteurNom }}</div></li>
                }
              </ol>
            </div>
          </div>
        </div>
      }
    </div>

    @if (choix(); as c) {
      <app-modal title="تأكيد الإسناد" (closed)="choix.set(null)">
        <p>إسناد الطلب رقم {{ id() }} إلى <strong>{{ c.prenom }} {{ c.nom }}</strong>؟</p>
        <div class="row" style="justify-content:flex-end;margin-top:1rem">
          <button class="btn btn-outline" (click)="choix.set(null)">رجوع</button>
          <button class="btn btn-primary" [disabled]="busy()" (click)="affecter(c)">تأكيد الإسناد</button>
        </div>
      </app-modal>
    }`,
  styles: [`
    .timeline { list-style: none; margin: 0; padding: 0; border-inline-start: 2px solid var(--mint-2); }
    .timeline li { position: relative; padding: 0 1rem .9rem; }
    .timeline li::before { content: ''; position: absolute; inset-inline-start: -7px; top: .45rem; width: 12px; height: 12px; border-radius: 50%; background: var(--primary); }
  `],
})
export class AdminDemandeDetailComponent implements OnInit {
  private svc = inject(AdminService);
  private toast = inject(ToastService);
  id = input.required<string>();

  d = signal<Dossier | null>(null);
  histo = signal<HistoriqueStatut[]>([]);
  affectations = signal<Affectation[]>([]);
  candidats = signal<ExpertCandidat[]>([]);
  loading = signal(true);
  error = signal('');
  busy = signal(false);
  choix = signal<ExpertCandidat | null>(null);

  peutAffecter = computed(() => ['EN_ATTENTE_D_ATTRIBUTION', 'SUBMITTED'].includes(this.d()?.statutDemande ?? ''));
  deci(a: Affectation) { return DECISION_LABELS[a.decision]; }
  lab(s: StatutDemande) { return STATUT_LABELS[s]?.label ?? s; }

  ngOnInit() { this.charger(); }

  charger() {
    const id = +this.id();
    this.svc.dossier(id).subscribe({
      next: (d) => {
        this.d.set(d); this.loading.set(false);
        this.svc.historiqueStatuts(id).subscribe({ next: (h) => this.histo.set(h), error: () => {} });
        this.svc.affectations(id).subscribe({ next: (a) => this.affectations.set(a), error: () => {} });
        if (['EN_ATTENTE_D_ATTRIBUTION', 'SUBMITTED'].includes(d.statutDemande)) {
          this.svc.expertsCandidats(id).subscribe({ next: (c) => this.candidats.set(c), error: () => {} });
        } else { this.candidats.set([]); }
      },
      error: (e) => { this.error.set(messageErreur(e, { 404: 'الطلب غير موجود.' })); this.loading.set(false); },
    });
  }

  affecter(c: ExpertCandidat) {
    this.busy.set(true);
    this.svc.affecter(+this.id(), c.idExpert).subscribe({
      next: () => { this.toast.success('تم إسناد الطلب. بانتظار تأكيد الخبير.'); this.choix.set(null); this.busy.set(false); this.charger(); },
      error: (e) => { this.toast.error(messageErreur(e)); this.choix.set(null); this.busy.set(false); },
    });
  }
}
