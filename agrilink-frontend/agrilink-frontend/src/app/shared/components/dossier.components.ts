import { Component, input } from '@angular/core';
import { Dossier, Echange, Recommandation } from '../../core/models/diagnostic.model';
import { ArDatePipe, FileSizePipe } from '../pipes/format.pipes';

/** Fil des échanges expert ↔ agriculteur (lecture seule). */
@Component({
  selector: 'app-echanges-list',
  imports: [ArDatePipe],
  template: `
    @if (!items().length) { <p class="muted small">{{ emptyText() }}</p> }
    <div class="thread">
      @for (e of items(); track e.idEchange) {
        <div class="msg" [class.expert]="e.typeAuteur === 'EXPERT'">
          <div class="small muted">
            <strong>{{ e.auteurNom }}</strong> · {{ e.typeAuteur === 'EXPERT' ? 'خبير' : 'فلاح' }} · {{ e.dateEnvoi | arDate: 'datetime' }}
          </div>
          <p style="white-space:pre-line;margin-top:.25rem">{{ e.message }}</p>
        </div>
      }
    </div>`,
  styles: [`
    .thread { display: flex; flex-direction: column; gap: .6rem; }
    .msg { border: 1px solid var(--line); background: #fff; border-radius: 12px; padding: .7rem .9rem; max-width: 92%; align-self: flex-start; }
    .msg.expert { background: var(--mint); border-color: var(--mint-2); align-self: flex-end; }
  `],
})
export class EchangesListComponent {
  items = input.required<Echange[]>();
  emptyText = input('لا توجد مراسلات بعد.');
}

/** Liste des recommandations de l'expert. */
@Component({
  selector: 'app-recommandations-list',
  imports: [ArDatePipe],
  template: `
    @if (!items().length) { <p class="muted small">{{ emptyText() }}</p> }
    @for (r of items(); track r.idRecommandation) {
      <div class="reco">
        <div class="small muted"><strong>{{ r.expertNom }}</strong> · {{ r.dateEnvoi | arDate: 'datetime' }}</div>
        <p style="white-space:pre-line;margin-top:.3rem;line-height:1.9">{{ r.contenu }}</p>
      </div>
    }`,
  styles: [`.reco { border-inline-start: 4px solid var(--primary); background: var(--mint); border-radius: 10px; padding: .75rem 1rem; margin-bottom: .7rem; }`],
})
export class RecommandationsListComponent {
  items = input.required<Recommandation[]>();
  emptyText = input('لا توجد توصية بعد.');
}

/**
 * Vue du dossier de diagnostic pour l'expert et l'administrateur :
 * informations du problème, exploitation, météo, photos (métadonnées).
 * Le backend ne permet pas à l'expert de télécharger les images (PieceJointeController réservé à l'AGRICULTEUR).
 */
@Component({
  selector: 'app-dossier-view',
  imports: [ArDatePipe, FileSizePipe],
  template: `
    @if (d(); as d) {
      <div class="stack">
        <div class="card">
          <h3 style="margin-bottom:.6rem">المشكل المُلاحَظ</h3>
          <div class="grid grid-3 small" style="margin-bottom:.8rem">
            <div><span class="muted">تاريخ الظهور</span><br><strong>{{ d.probleme.dateApparition | arDate }}</strong></div>
            <div><span class="muted">تاريخ التفاقم</span><br><strong>{{ d.probleme.dateAggravation | arDate }}</strong></div>
            <div><span class="muted">الموقع</span><br><strong>{{ d.probleme.localisation }}</strong></div>
          </div>
          <p style="white-space:pre-line">{{ d.probleme.description }}</p>
        </div>

        <div class="card">
          <h3 style="margin-bottom:.6rem">الفلاح والاستغلالية</h3>
          <div class="grid grid-3 small">
            <div><span class="muted">الفلاح</span><br><strong>{{ d.agriculteur.prenom }} {{ d.agriculteur.nom }}</strong></div>
            <div><span class="muted">الاستغلالية</span><br><strong>{{ d.agriculteur.nomExploitation || '—' }}</strong></div>
            <div><span class="muted">المساحة (هكتار)</span><br><strong>{{ d.agriculteur.superficie ?? '—' }}</strong></div>
            <div><span class="muted">الجهة / الإقليم</span><br><strong>{{ d.agriculteur.region || '—' }} / {{ d.agriculteur.province || '—' }}</strong></div>
            <div><span class="muted">الجماعة / الدوار</span><br><strong>{{ d.agriculteur.commune || '—' }} / {{ d.agriculteur.douar || '—' }}</strong></div>
            <div><span class="muted">الإحداثيات</span><br>
              <strong class="ltr">{{ d.agriculteur.latitude != null ? d.agriculteur.latitude + ', ' + d.agriculteur.longitude : '—' }}</strong></div>
          </div>
          @if (d.agriculteur.precisionLocalisation) {
            <p class="small" style="margin-top:.6rem;color:var(--amber)">دقة الموقع: {{ d.agriculteur.precisionLocalisation }}</p>
          }
        </div>

        <div class="card">
          <div class="row-between" style="margin-bottom:.6rem"><h3>الطقس المرتبط بالمشكل</h3><span class="small muted">قبل وبعد تاريخ الظهور</span></div>
          @if (!d.meteo.length) {
            <p class="muted small">لا تتوفر بيانات الطقس لهذا الطلب (لا يمنع ذلك المعالجة).</p>
          } @else {
            <div class="table-wrap" style="max-height:320px"><table style="min-width:480px">
              <thead><tr><th>التاريخ</th><th>الحرارة °م</th><th>التساقطات ملم</th><th>الرطوبة %</th><th>الرياح كم/س</th></tr></thead>
              <tbody>@for (m of d.meteo; track m.date) {
                <tr><td>{{ m.date | arDate }}</td><td>{{ m.temperature ?? '—' }}</td><td>{{ m.precipitations ?? '—' }}</td><td>{{ m.humidite ?? '—' }}</td><td>{{ m.vent ?? '—' }}</td></tr>
              }</tbody></table></div>
          }
        </div>

        <div class="card">
          <h3 style="margin-bottom:.6rem">الصور المرفقة</h3>
          @if (!d.photos.length) { <p class="muted small">لا توجد صور مرفقة.</p> }
          @else {
            <ul class="small" style="margin:0;padding-inline-start:1.2rem">
              @for (p of d.photos; track p.idPieceJointe) { <li>{{ p.nomOriginal }} · {{ p.taille | fileSize }} · {{ p.dateAjout | arDate }}</li> }
            </ul>
            <p class="small muted" style="margin-top:.6rem">عرض محتوى الصور غير متاح للخبير والإدارة في الخادم حالياً (تنزيل الصور مخصص للفلاح صاحب الطلب).</p>
          }
        </div>
      </div>
    }`,
})
export class DossierViewComponent {
  d = input.required<Dossier | null>();
}

export const DOSSIER_UI = [EchangesListComponent, RecommandationsListComponent, DossierViewComponent];
