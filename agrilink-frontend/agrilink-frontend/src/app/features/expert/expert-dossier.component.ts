import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { Dossier } from '../../core/models/diagnostic.model';
import { Categorie } from '../../core/models/library.model';
import { messageErreur } from '../../core/services/api-error';
import { ContenuService } from '../../core/services/contenu.service';
import { DiagnosticService } from '../../core/services/diagnostic.service';
import { LibraryService } from '../../core/services/library.service';
import { ToastService } from '../../core/services/toast.service';
import { DOSSIER_UI } from '../../shared/components/dossier.components';
import { UI } from '../../shared/components/ui.components';
import { ArDatePipe } from '../../shared/pipes/format.pipes';

/**
 * Dossier de diagnostic côté expert : analyse, synthèse, demande d'information,
 * recommandation, proposition d'un problème résolu. Le système ne diagnostique pas : l'expert reste responsable.
 */
@Component({
  selector: 'app-expert-dossier',
  imports: [FormsModule, RouterLink, ArDatePipe, ...UI, ...DOSSIER_UI],
  template: `
    <div class="page">
      <a routerLink="../" class="small">← العودة إلى الطلبات المسندة</a>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <div style="margin-top:1rem"><app-error [message]="error()" /></div> }
      @else if (d(); as d) {
        <div class="page-head" style="margin-top:.8rem">
          <div>
            <div class="small muted">طلب رقم {{ d.idDemande }} · فُتح الملف في {{ d.dateOuverture | arDate }}</div>
            <h1 style="font-size:clamp(1.5rem,3vw,2.1rem)">{{ d.probleme.culture }} — {{ d.probleme.typeProbleme }}</h1>
          </div>
          <div class="row">
            <app-status-badge [statut]="d.statutDemande" />
            @if (d.statutDemande === 'ASSIGNED') {
              <button class="btn btn-primary btn-sm" [disabled]="busy()" (click)="demarrer()">بدء التحليل</button>
            }
          </div>
        </div>

        <div class="split">
          <div class="stack">
            <app-dossier-view [d]="d" />

            <div class="card">
              <h3 style="margin-bottom:.6rem">المراسلات مع الفلاح</h3>
              <app-echanges-list [items]="d.echanges" />
            </div>

            <div class="card">
              <h3 style="margin-bottom:.6rem">التوصيات المُرسَلة</h3>
              <app-recommandations-list [items]="d.recommandations" />
            </div>
          </div>

          <div class="stack">
            @if (d.statutDemande === 'ASSIGNED') {
              <div class="alert alert-info">اطّلع على الملف ثم اضغط «بدء التحليل» لتبدأ المعالجة.</div>
            }
            @if (d.statutDemande === 'WAITING_FOR_FARMER') {
              <div class="alert alert-warn">بانتظار ردّ الفلاح على سؤالك. سيعود الطلب إلى «قيد التحليل» فور ردّه.</div>
            }

            @if (d.statutDemande === 'IN_ANALYSIS' || d.statutDemande === 'WAITING_FOR_FARMER') {
              <div class="card">
                <h3 style="margin-bottom:.4rem">ملخّص التشخيص</h3>
                <p class="small muted" style="margin-bottom:.6rem">ملاحظاتك التحليلية داخل الملف (ملخّص خاص بالمعالجة).</p>
                <div class="field"><textarea rows="5" maxlength="10000" [(ngModel)]="synthese" aria-label="ملخّص التشخيص"></textarea></div>
                <button class="btn btn-outline btn-sm" style="margin-top:.6rem" [disabled]="busy() || !synthese.trim()" (click)="enregistrerSynthese()">حفظ الملخّص</button>
              </div>
            }

            @if (d.statutDemande === 'IN_ANALYSIS') {
              <div class="card">
                <h3 style="margin-bottom:.4rem">طلب معلومات إضافية</h3>
                <p class="small muted" style="margin-bottom:.6rem">يمرّ الطلب إلى «بانتظار ردّ الفلاح» ويتلقى الفلاح إشعاراً.</p>
                <div class="field"><textarea rows="3" maxlength="5000" [(ngModel)]="question" placeholder="مثال: هل يمكنك إرسال صورة أقرب لأوراق الشجرة؟" aria-label="سؤال للفلاح"></textarea></div>
                <button class="btn btn-primary btn-sm" style="margin-top:.6rem" [disabled]="busy() || !question.trim()" (click)="poserQuestion()">إرسال السؤال</button>
              </div>

              <div class="card">
                <h3 style="margin-bottom:.4rem">صياغة التوصية</h3>
                <p class="small muted" style="margin-bottom:.6rem">بعد إرسال التوصية تنتقل الحالة إلى «تم تقديم التوصية».</p>
                <div class="field"><textarea rows="6" maxlength="10000" [(ngModel)]="reco" aria-label="نص التوصية"></textarea></div>
                <button class="btn btn-primary btn-sm" style="margin-top:.6rem" [disabled]="busy() || !reco.trim()" (click)="confirmReco.set(true)">إرسال التوصية</button>
              </div>
            }

            @if (d.statutDemande === 'ADVICE_PROVIDED' || d.statutDemande === 'CLOSED') {
              <div class="card">
                <h3 style="margin-bottom:.4rem">اقتراح مشكل محلول للمكتبة</h3>
                <p class="small muted" style="margin-bottom:.6rem">يتطلب موافقة الفلاح الصريحة ثم مراجعة الإدارة. لا تُنشر أي معلومات شخصية.</p>
                <div class="field"><label for="pt">عنوان المنشور</label>
                  <input id="pt" maxlength="200" [(ngModel)]="pbTitre"></div>
                <div class="field" style="margin-top:.6rem"><label for="pc">التصنيف</label>
                  <select id="pc" [(ngModel)]="pbCat">
                    <option [ngValue]="null">— اختر —</option>
                    @for (c of categories(); track c.idCategorie) { <option [ngValue]="c.idCategorie">{{ c.libelle }}</option> }
                  </select></div>
                <button class="btn btn-outline btn-sm" style="margin-top:.7rem" [disabled]="busy() || !pbTitre.trim() || !pbCat" (click)="proposer()">اقتراح للنشر</button>
              </div>
            }

            <div class="card-dark small">التشخيص والتوصيات من مسؤوليتك وحدك؛ لا يُجري النظام أي تشخيص آلي.</div>
          </div>
        </div>
      }
    </div>

    @if (confirmReco()) {
      <app-modal title="تأكيد إرسال التوصية" (closed)="confirmReco.set(false)">
        <p>سيتلقى الفلاح هذه التوصية فوراً ولن تتمكن من تعديلها. هل تريد المتابعة؟</p>
        <div class="row" style="justify-content:flex-end;margin-top:1rem">
          <button class="btn btn-outline" (click)="confirmReco.set(false)">رجوع</button>
          <button class="btn btn-primary" [disabled]="busy()" (click)="envoyerReco()">نعم، إرسال</button>
        </div>
      </app-modal>
    }`,
})
export class ExpertDossierComponent implements OnInit {
  private diag = inject(DiagnosticService);
  private contenus = inject(ContenuService);
  private lib = inject(LibraryService);
  private toast = inject(ToastService);

  id = input.required<string>(); // paramètre de route :id = idDemande

  d = signal<Dossier | null>(null);
  categories = signal<Categorie[]>([]);
  loading = signal(true);
  error = signal('');
  busy = signal(false);
  confirmReco = signal(false);

  synthese = '';
  question = '';
  reco = '';
  pbTitre = '';
  pbCat: number | null = null;

  ngOnInit() {
    this.charger();
    this.lib.categories().subscribe({ next: (c) => this.categories.set(c), error: () => {} });
  }

  private charger() {
    this.diag.dossier(+this.id()).subscribe({
      next: (d) => { this.d.set(d); this.synthese = d.synthese ?? ''; this.loading.set(false); },
      error: (e) => {
        this.error.set(messageErreur(e, { 403: 'هذا الملف غير مسند إليك.', 404: 'الطلب غير موجود.' }));
        this.loading.set(false);
      },
    });
  }

  /** Exécute une action, affiche le résultat, puis recharge le dossier. */
  private agir<T>(call: Observable<T>, succes: string, apres?: () => void) {
    this.busy.set(true);
    call.subscribe({
      next: () => { this.toast.success(succes); this.busy.set(false); apres?.(); this.charger(); },
      error: (e) => { this.toast.error(messageErreur(e)); this.busy.set(false); this.confirmReco.set(false); },
    });
  }

  demarrer() { this.agir(this.diag.demarrerAnalyse(+this.id()), 'بدأت مرحلة التحليل.'); }
  enregistrerSynthese() { this.agir(this.diag.modifierSynthese(+this.id(), this.synthese.trim()), 'تم حفظ الملخّص.'); }
  poserQuestion() {
    this.agir(this.diag.demanderInformation(+this.id(), this.question.trim()), 'تم إرسال سؤالك إلى الفلاح.', () => (this.question = ''));
  }
  envoyerReco() {
    this.agir(this.diag.ajouterRecommandation(+this.id(), this.reco.trim()), 'تم إرسال التوصية إلى الفلاح.',
      () => { this.reco = ''; this.confirmReco.set(false); });
  }
  proposer() {
    this.agir(
      this.contenus.proposerProblemeResolu({ demandeId: +this.id(), titre: this.pbTitre.trim(), categorieId: this.pbCat! }),
      'تم إنشاء المشكل المحلول، وهو الآن في مسودات منشوراتك.',
      () => { this.pbTitre = ''; this.pbCat = null; },
    );
  }
}
