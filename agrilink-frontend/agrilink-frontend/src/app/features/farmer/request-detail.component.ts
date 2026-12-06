import { Component, OnDestroy, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Router } from '@angular/router';
import {
  Demande,
  DonneesMeteo,
  HistoriqueStatut,
  PieceJointe,
} from '../../core/models/demande.model';
import { messageErreur } from '../../core/services/api-error';
import { DemandeService } from '../../core/services/demande.service';
import { ToastService } from '../../core/services/toast.service';
import { UI } from '../../shared/components/ui.components';
import { ArDatePipe, FileSizePipe, RefDemandePipe } from '../../shared/pipes/format.pipes';
import { compresser, TAILLE_MAX, verifierImage } from '../../shared/util/image';
import { STATUT_LABELS } from '../../shared/util/labels';
import { ConsentCardComponent, FarmerExchangesComponent } from './farmer-exchanges.component';

@Component({
  selector: 'app-request-detail',
  imports: [
    RouterLink,
    ArDatePipe,
    FileSizePipe,
    RefDemandePipe,
    FarmerExchangesComponent,
    ConsentCardComponent,
    ...UI,
  ],
  template: ` <div class="page">
      <a routerLink="../" class="small">← العودة إلى طلباتي</a>

      @if (loading()) {
        <app-loading />
      } @else if (error()) {
        <div style="margin-top:1rem"><app-error [message]="error()" /></div>
      } @else if (d(); as d) {
        <div class="page-head" style="margin-top:.8rem">
          <div>
            <div class="small muted ltr">{{ d | refDemande }}</div>
            <h1 style="font-size:clamp(1.5rem,3vw,2.1rem)">
              {{ d.culture }} — {{ d.typeProbleme }}
            </h1>
          </div>

          <div class="row">
            <app-status-badge [statut]="d.statut" />

            @if (d.statut === 'ADVICE_PROVIDED') {
              <button
                class="btn btn-primary btn-sm"
                (click)="confirmClose.set(true)"
                [disabled]="closing()"
              >
                Clôturer la demande
              </button>
            }

            @if (d.statut === 'CLOSED') {
              <a routerLink="../../nouvelle-demande" class="btn btn-outline btn-sm">
                طلب جديد مرتبط
              </a>
            }

            @if (canCancel(d)) {
              <button class="btn btn-danger btn-sm" (click)="confirmCancel.set(true)">
                إلغاء الطلب
              </button>
            }
          </div>
        </div>

        <div class="split">
          <div class="stack">
            <div class="card">
              <h3 style="margin-bottom:.6rem">المشكل المُلاحَظ</h3>
              <div class="grid grid-3 small" style="margin-bottom:.8rem">
                <div>
                  <span class="muted">تاريخ الظهور</span><br /><strong>{{
                    d.dateApparition | arDate
                  }}</strong>
                </div>
                <div>
                  <span class="muted">تاريخ التفاقم</span><br /><strong>{{
                    d.dateAggravation | arDate
                  }}</strong>
                </div>
                <div>
                  <span class="muted">الموقع</span><br /><strong>{{ d.localisation }}</strong>
                </div>
              </div>
              <p style="white-space:pre-line">{{ d.description }}</p>
              @if (d.idDemandePrecedente) {
                <p class="small muted" style="margin-top:.6rem">
                  مرتبط بالطلب السابق رقم {{ d.idDemandePrecedente }}.
                </p>
              }
            </div>

            <div class="card">
              <div class="row-between" style="margin-bottom:.6rem">
                <h3>الصور</h3>
                @if (canUpload(d)) {
                  <label class="btn btn-outline btn-sm" style="cursor:pointer"
                    >إضافة صور
                    <input
                      type="file"
                      class="sr-only"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      (change)="upload($event, d.idDemande)"
                  /></label>
                }
              </div>
              @if (uploading()) {
                <app-loading text="جارٍ رفع الصور…" />
              }
              @if (photoError()) {
                <div class="alert alert-error small" style="margin-bottom:.6rem">
                  {{ photoError() }}
                </div>
              }
              @if (!pieces().length) {
                <p class="muted small">لا توجد صور مرفقة.</p>
              }
              <div class="photos">
                @for (p of pieces(); track p.idPieceJointe) {
                  <figure>
                    @if (urls()[p.idPieceJointe]) {
                      <a [href]="urls()[p.idPieceJointe]" target="_blank" rel="noopener"
                        ><img [src]="urls()[p.idPieceJointe]" [alt]="p.nomOriginal"
                      /></a>
                    } @else {
                      <div class="ph">…</div>
                    }
                    <figcaption class="small muted">
                      {{ p.nomOriginal }} · {{ p.taille | fileSize }}
                    </figcaption>
                    @if (urls()[p.idPieceJointe]) {
                      <a class="small" [href]="urls()[p.idPieceJointe]" [download]="p.nomOriginal"
                        >تنزيل</a
                      >
                    }
                  </figure>
                }
              </div>
            </div>

            <div class="card">
              <div class="row-between" style="margin-bottom:.6rem">
                <h3>الطقس المرتبط بالمشكل</h3>
                <span class="small muted">قبل وبعد تاريخ الظهور</span>
              </div>
              @if (!meteo().length) {
                <p class="muted small">
                  لا تتوفر بيانات الطقس لهذا الطلب حالياً (قد تكون خدمة الطقس غير متاحة أو أن
                  إحداثيات الاستغلالية غير مسجلة). هذا لا يمنع معالجة الطلب.
                </p>
              } @else {
                <div class="table-wrap" style="max-height:320px">
                  <table style="min-width:480px">
                    <thead>
                      <tr>
                        <th>التاريخ</th>
                        <th>الحرارة °م</th>
                        <th>التساقطات ملم</th>
                        <th>الرطوبة %</th>
                        <th>الرياح كم/س</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (m of meteo(); track m.date) {
                        <tr>
                          <td>{{ m.date | arDate }}</td>
                          <td>{{ m.temperature ?? '—' }}</td>
                          <td>{{ m.precipitations ?? '—' }}</td>
                          <td>{{ m.humidite ?? '—' }}</td>
                          <td>{{ m.vent ?? '—' }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>

            <div class="card">
              <h3 style="margin-bottom:.6rem">المراسلات مع الخبير والتوصيات</h3>
              <app-farmer-exchanges
                [idDemande]="d.idDemande"
                [statut]="d.statut"
                (changed)="recharger()"
              />
            </div>
          </div>

          <div class="stack">
            <div class="card">
              <h3 style="margin-bottom:.6rem">تتبّع الحالة</h3>
              @if (!histo().length) {
                <p class="muted small">لا يوجد سجل.</p>
              }
              <ol class="timeline">
                @for (h of histo(); track h.idHistorique) {
                  <li>
                    <strong>{{ label(h.nouveauStatut) }}</strong>
                    <div class="small muted">
                      {{ h.dateChangement | arDate: 'datetime' }} —
                      {{ h.auteurNom === 'Système' ? 'النظام' : h.auteurNom }}
                    </div>
                  </li>
                }
              </ol>
            </div>
            <div class="card">
              <h3 style="margin-bottom:.4rem">الخبير المكلّف</h3>
              <p class="muted small">
                يتولّى الخبير المكلّف تحليل طلبك وتظهر مراسلاته وتوصياته في قسم المراسلات. ستصلك
                إشعارات عند كل تطوّر.
              </p>
            </div>
            @if (d.statut === 'ADVICE_PROVIDED' || d.statut === 'CLOSED') {
              <app-consent-card [idDemande]="d.idDemande" />
            }
            <div class="card-dark small">
              التشخيص والتوصيات من مسؤولية الخبير وحده؛ لا يُجري النظام أي تشخيص آلي.
            </div>
          </div>
        </div>
      }
    </div>

    @if (confirmCancel()) {
      <app-modal title="تأكيد إلغاء الطلب" (closed)="confirmCancel.set(false)">
        <p>هل أنت متأكد من إلغاء هذا الطلب؟ لا يمكن التراجع عن هذه العملية.</p>
        <div class="row" style="justify-content:flex-end;margin-top:1rem">
          <button class="btn btn-outline" (click)="confirmCancel.set(false)">رجوع</button>
          <button class="btn btn-danger" (click)="cancel()" [disabled]="cancelling()">
            {{ cancelling() ? 'جارٍ الإلغاء…' : 'نعم، إلغاء الطلب' }}
          </button>
        </div>
      </app-modal>
    }

    @if (confirmClose()) {
      <app-modal title="تأكيد إغلاق الطلب" (closed)="confirmClose.set(false)">
        <p>هل أنت متأكد أنك توصلت بالتوصية وبغيتي تسد هذا الطلب؟</p>

        <div class="row" style="justify-content:flex-end;margin-top:1rem">
          <button class="btn btn-outline" (click)="confirmClose.set(false)">رجوع</button>

          <button class="btn btn-primary" (click)="closeDemand()" [disabled]="closing()">
            {{ closing() ? 'جارٍ الإغلاق…' : 'تأكيد الإغلاق' }}
          </button>
        </div>
      </app-modal>
    }`,
  styles: [
    `
      .photos {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: 0.8rem;
      }
      figure {
        margin: 0;
      }
      figure img,
      .ph {
        width: 100%;
        aspect-ratio: 4/3;
        object-fit: cover;
        border-radius: 10px;
        border: 1px solid var(--line);
        background: var(--mint-2);
        display: grid;
        place-items: center;
      }
      .timeline {
        list-style: none;
        margin: 0;
        padding: 0;
        border-inline-start: 2px solid var(--mint-2);
      }
      .timeline li {
        position: relative;
        padding: 0 1rem 0.9rem 0;
        padding-inline: 1rem 0;
      }
      .timeline li::before {
        content: '';
        position: absolute;
        inset-inline-start: -7px;
        top: 0.45rem;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: var(--primary);
      }
    `,
  ],
})
export class RequestDetailComponent implements OnInit, OnDestroy {
  private svc = inject(DemandeService);
  private router = inject(Router);
  private toast = inject(ToastService);
  id = input.required<string>(); // paramètre de route :id

  d = signal<Demande | null>(null);
  histo = signal<HistoriqueStatut[]>([]);
  pieces = signal<PieceJointe[]>([]);
  meteo = signal<DonneesMeteo[]>([]);
  urls = signal<Record<number, string>>({});
  loading = signal(true);
  error = signal('');
  photoError = signal('');
  uploading = signal(false);
  confirmCancel = signal(false);
  cancelling = signal(false);
  confirmClose = signal(false);
  closing = signal(false);

  /** Après une réponse à l'expert, le statut a changé : on recharge la demande et son historique. */
  recharger() {
    const id = +this.id();
    this.svc.detail(id).subscribe({ next: (d) => this.d.set(d), error: () => {} });
    this.svc.historique(id).subscribe({ next: (h) => this.histo.set(h), error: () => {} });
  }

  label(s: keyof typeof STATUT_LABELS) {
    return STATUT_LABELS[s]?.label ?? s;
  }
  canCancel(d: Demande) {
    return !['CLOSED', 'CANCELLED', 'ADVICE_PROVIDED'].includes(d.statut);
  }
  canUpload(d: Demande) {
    return !['CLOSED', 'CANCELLED'].includes(d.statut);
  }

  ngOnInit() {
    const id = +this.id();
    this.svc.detail(id).subscribe({
      next: (d) => {
        this.d.set(d);
        this.loading.set(false);
        this.svc.historique(id).subscribe({ next: (h) => this.histo.set(h), error: () => {} });
        this.svc.meteo(id).subscribe({ next: (m) => this.meteo.set(m), error: () => {} });
        this.loadPieces(id);
      },
      error: (e) => {
        this.error.set(
          messageErreur(e, { 404: 'الطلب غير موجود أو لا تملك صلاحية الاطلاع عليه.' }),
        );
        this.loading.set(false);
      },
    });
  }

  ngOnDestroy() {
    Object.values(this.urls()).forEach((u) => URL.revokeObjectURL(u));
  }

  private loadPieces(id: number) {
    this.svc.piecesJointes(id).subscribe({
      next: (list) => {
        this.pieces.set(list);
        list.forEach((p) => {
          if (this.urls()[p.idPieceJointe]) return;
          this.svc.telechargerPiece(id, p.idPieceJointe).subscribe({
            next: (b) =>
              this.urls.update((u) => ({ ...u, [p.idPieceJointe]: URL.createObjectURL(b) })),
            error: () => {},
          });
        });
      },
      error: () => {},
    });
  }

  async upload(ev: Event, id: number) {
    const input = ev.target as HTMLInputElement;
    const chosen = Array.from(input.files ?? []);
    input.value = '';
    this.photoError.set('');
    if (!chosen.length) return;
    this.uploading.set(true);
    for (const f of chosen) {
      const err = verifierImage(f);
      if (err) {
        this.photoError.set(err);
        continue;
      }
      const c = await compresser(f);
      if (c.size > TAILLE_MAX) {
        this.photoError.set(`«${f.name}» يتجاوز 5 ميغابايت.`);
        continue;
      }
      try {
        await new Promise((ok, ko) =>
          this.svc.ajouterPiece(id, c).subscribe({ next: ok, error: ko }),
        );
      } catch (e) {
        this.photoError.set(messageErreur(e));
      }
    }
    this.uploading.set(false);
    this.loadPieces(id);
  }

  cancel() {
    this.cancelling.set(true);
    this.svc.annuler(+this.id()).subscribe({
      next: () => {
        this.toast.success('تم إلغاء الطلب.');
        this.confirmCancel.set(false);
        this.cancelling.set(false);
        this.router.navigate(['/agriculteur/demandes']);
      },
      error: (e) => {
        this.toast.error(messageErreur(e));
        this.cancelling.set(false);
        this.confirmCancel.set(false);
      },
    });
  }

  closeDemand() {
    this.closing.set(true);

    this.svc.cloturer(+this.id()).subscribe({
      next: () => {
        this.toast.success('تم إغلاق الطلب بنجاح.');
        this.confirmClose.set(false);
        this.closing.set(false);
        this.recharger();
      },
      error: (e) => {
        this.toast.error(messageErreur(e));
        this.closing.set(false);
        this.confirmClose.set(false);
      },
    });
  }
}
