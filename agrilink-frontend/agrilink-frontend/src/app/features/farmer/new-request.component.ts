import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Demande, DemandeRequest } from '../../core/models/demande.model';
import { messageErreur } from '../../core/services/api-error';
import { DemandeService } from '../../core/services/demande.service';
import { ToastService } from '../../core/services/toast.service';
import { UI } from '../../shared/components/ui.components';
import { FileSizePipe, RefDemandePipe } from '../../shared/pipes/format.pipes';
import { fieldError, today } from '../../shared/util/forms';
import { compresser, TAILLE_MAX, verifierImage } from '../../shared/util/image';
import { CULTURES, STADES_CROISSANCE, TYPES_PROBLEME } from '../../shared/util/labels';

@Component({
  selector: 'app-new-request',
  imports: [ReactiveFormsModule, RouterLink, FileSizePipe, RefDemandePipe, ...UI],
  template: `
    <div class="page" style="max-width:820px">
      <app-page-header title="إنشاء طلب استشارة" subtitle="املأ المعلومات التالية ليتمكن الخبير من تحليل مشكلتك بدقة." />
      @if (error()) { <div class="alert alert-error" role="alert" style="margin-bottom:1rem">{{ error() }}</div> }

      <form class="card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="form-grid">
          <div class="field"><label for="culture">الزراعة المعنية *</label>
            <select id="culture" formControlName="culture" [class.invalid]="m('culture')">
              <option value="">اختر الزراعة</option>
              @for (c of cultures; track c) { <option [value]="c">{{ c }}</option> }
            </select><span class="error-text">{{ m('culture', 'الزراعة') }}</span></div>
          <div class="field"><label for="type">نوع المشكل *</label>
            <select id="type" formControlName="typeProbleme" [class.invalid]="m('typeProbleme')">
              <option value="">اختر نوع المشكل</option>
              @for (t of types; track t) { <option [value]="t">{{ t }}</option> }
            </select><span class="error-text">{{ m('typeProbleme', 'نوع المشكل') }}</span></div>

          <div class="field full"><label for="desc">وصف المشكل *</label>
            <textarea id="desc" formControlName="description" [class.invalid]="m('description')" placeholder="صِف ما لاحظته بأكبر قدر من التفصيل…"></textarea>
            <span class="error-text">{{ m('description', 'وصف المشكل') }}</span></div>

          <div class="field"><label for="app">تاريخ ظهور المشكل *</label>
            <input id="app" type="date" [max]="max" formControlName="dateApparition" [class.invalid]="m('dateApparition')">
            <span class="error-text">{{ m('dateApparition', 'تاريخ الظهور') }}</span></div>
          <div class="field"><label for="agg">تاريخ التفاقم (اختياري)</label>
            <input id="agg" type="date" [max]="max" formControlName="dateAggravation" [class.invalid]="form.errors?.['dateOrder']">
            @if (form.errors?.['dateOrder']) { <span class="error-text">يجب أن يكون تاريخ التفاقم مساوياً لتاريخ الظهور أو لاحقاً له.</span> }</div>

          <div class="field"><label for="stade">مرحلة نمو النبتة</label>
            <select id="stade" formControlName="stade"><option value="">—</option>
              @for (s of stades; track s) { <option [value]="s">{{ s }}</option> }</select></div>
          <div class="field"><label for="loc">موقع الاستغلالية *</label>
            <input id="loc" formControlName="localisation" [class.invalid]="m('localisation')" placeholder="الجماعة، الإقليم، الدوار…">
            <span class="error-text">{{ m('localisation', 'الموقع') }}</span></div>

          <div class="field full"><label for="sym">الأعراض الملاحَظة</label>
            <textarea id="sym" style="min-height:80px" formControlName="symptomes" placeholder="بقع، اصفرار، ذبول، حشرات…"></textarea></div>
          <div class="field full"><label for="cond">ظروف الإنتاج</label>
            <input id="cond" formControlName="conditions" placeholder="نوع الري، التسميد، المعالجات السابقة…"></div>
          <div class="field full"><label for="comp">معلومات إضافية</label>
            <input id="comp" formControlName="complements"></div>

          @if (precedentes().length) {
            <div class="field full"><label for="prec">طلب سابق مرتبط (اختياري)</label>
              <select id="prec" formControlName="idDemandePrecedente"><option [ngValue]="null">—</option>
                @for (d of precedentes(); track d.idDemande) { <option [ngValue]="d.idDemande">{{ d | refDemande }} — {{ d.culture }}</option> }</select>
              <span class="hint">يمكن ربط الطلب الجديد بطلب سابق مغلق فقط.</span></div>
          }

          <div class="field full">
            <label>الصور (اختياري — JPEG أو PNG أو WEBP، 5 ميغابايت كحد أقصى)</label>
            <label class="drop">
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple (change)="pick($event)" class="sr-only">
              <strong>إضافة صور</strong><span class="small muted">تُضغط الصور تلقائياً قبل الإرسال</span>
            </label>
            @if (fileError()) { <span class="error-text">{{ fileError() }}</span> }
            @if (files().length) {
              <ul class="files">
                @for (f of files(); track f.name + f.size; let i = $index) {
                  <li><span>{{ f.name }} <small class="muted">({{ f.size | fileSize }})</small></span>
                    <button type="button" class="btn btn-sm btn-outline" (click)="remove(i)">إزالة</button></li>
                }
              </ul>
            }
          </div>
        </div>

        <div class="row" style="justify-content:flex-end;margin-top:1.25rem">
          <a routerLink="../demandes" class="btn btn-outline">إلغاء</a>
          <button class="btn btn-primary" [disabled]="loading()">{{ loading() ? progress() || 'جارٍ الإرسال…' : 'إرسال الطلب' }}</button>
        </div>
      </form>
    </div>`,
  styles: [`
    .drop { display: flex; flex-direction: column; align-items: center; gap: .2rem; border: 2px dashed #b9d3be; background: #f7fbf6; border-radius: 12px; padding: 1.25rem; cursor: pointer; }
    .drop:focus-within { outline: 3px solid #7fb894; }
    .files { list-style: none; padding: 0; margin: .5rem 0 0; display: flex; flex-direction: column; gap: .4rem; }
    .files li { display: flex; justify-content: space-between; align-items: center; gap: 1rem; border: 1px solid var(--line); border-radius: 10px; padding: .4rem .8rem; }
  `],
})
export class NewRequestComponent implements OnInit {
  private fb = inject(FormBuilder);
  private svc = inject(DemandeService);
  private router = inject(Router);
  private toast = inject(ToastService);

  cultures = CULTURES; types = TYPES_PROBLEME; stades = STADES_CROISSANCE;
  max = today();
  files = signal<File[]>([]);
  fileError = signal('');
  loading = signal(false);
  progress = signal('');
  error = signal('');
  precedentes = signal<Demande[]>([]);

  form = this.fb.group(
    {
      culture: ['', Validators.required],
      typeProbleme: ['', Validators.required],
      description: ['', [Validators.required, Validators.minLength(10)]],
      dateApparition: ['', Validators.required],
      dateAggravation: [''],
      stade: [''],
      localisation: ['', [Validators.required, Validators.maxLength(255)]],
      symptomes: [''],
      conditions: [''],
      complements: [''],
      idDemandePrecedente: [null as number | null],
    },
    { validators: (g) => {
        const a = g.get('dateApparition')?.value, b = g.get('dateAggravation')?.value;
        return a && b && b < a ? { dateOrder: true } : null;
      } },
  );

  m(n: string, l = 'هذا الحقل') { return fieldError(this.form.get(n), l); }

  ngOnInit() {
    this.svc.lister().subscribe({ next: (r) => this.precedentes.set(r.filter((d) => d.statut === 'CLOSED')), error: () => {} });
  }

  async pick(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const chosen = Array.from(input.files ?? []);
    input.value = '';
    this.fileError.set('');
    const ok: File[] = [];
    for (const f of chosen) {
      const err = verifierImage(f);
      if (err) { this.fileError.set(err); continue; }
      const c = await compresser(f);
      if (c.size > TAILLE_MAX) { this.fileError.set(`«${f.name}» يتجاوز 5 ميغابايت.`); continue; }
      ok.push(c);
    }
    this.files.update((l) => [...l, ...ok]);
  }
  remove(i: number) { this.files.update((l) => l.filter((_, k) => k !== i)); }

  /**
   * Le Backend ne possède que les champs : typeProbleme, culture, description, dates, localisation.
   * Stade de croissance, symptômes, conditions de production et informations complémentaires
   * (cahier §5) sont donc ajoutés, étiquetés, au texte de la description.
   */
  private buildDescription(): string {
    const v = this.form.getRawValue();
    const parts = [v.description!.trim()];
    if (v.stade) parts.push(`مرحلة النمو: ${v.stade}`);
    if (v.symptomes?.trim()) parts.push(`الأعراض الملاحَظة: ${v.symptomes.trim()}`);
    if (v.conditions?.trim()) parts.push(`ظروف الإنتاج: ${v.conditions.trim()}`);
    if (v.complements?.trim()) parts.push(`معلومات إضافية: ${v.complements.trim()}`);
    return parts.join('\n');
  }

  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) { this.error.set('يرجى تصحيح الحقول المشار إليها.'); return; }
    this.error.set('');
    const v = this.form.getRawValue();
    const body: DemandeRequest = {
      typeProbleme: v.typeProbleme!, culture: v.culture!, description: this.buildDescription(),
      dateApparition: v.dateApparition!, dateAggravation: v.dateAggravation || null,
      localisation: v.localisation!.trim(), idDemandePrecedente: v.idDemandePrecedente,
    };
    this.loading.set(true);
    this.svc.creer(body).subscribe({
      next: (d) => this.uploadAll(d.idDemande),
      error: (e) => { this.loading.set(false); this.error.set(messageErreur(e)); },
    });
  }

  private async uploadAll(id: number) {
    const list = this.files();
    let failed = 0;
    for (let i = 0; i < list.length; i++) {
      this.progress.set(`رفع الصور ${i + 1}/${list.length}…`);
      try { await new Promise((ok, ko) => this.svc.ajouterPiece(id, list[i]).subscribe({ next: ok, error: ko })); }
      catch { failed++; }
    }
    this.loading.set(false);
    if (failed) this.toast.error(`تم إنشاء الطلب، لكن تعذّر رفع ${failed} صورة. يمكنك إعادة المحاولة من صفحة الطلب.`);
    else this.toast.success('تم إرسال طلبك بنجاح. سيتم إسناده إلى خبير مناسب.');
    this.router.navigate(['/agriculteur/demandes', id]);
  }
}
