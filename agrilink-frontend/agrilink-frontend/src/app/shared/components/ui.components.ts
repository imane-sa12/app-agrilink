import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StatutDemande } from '../../core/models/demande.model';
import { ToastService } from '../../core/services/toast.service';
import { STATUT_LABELS, Tone } from '../util/labels';

@Component({
  selector: 'app-status-badge',
  template: `<span class="badge tone-{{ info().tone }}">{{ info().label }}</span>`,
})
export class StatusBadgeComponent {
  statut = input.required<StatutDemande>();
  info = computed(() => STATUT_LABELS[this.statut()] ?? { label: this.statut(), tone: 'neutral' as Tone });
}

@Component({
  selector: 'app-badge',
  template: `<span class="badge tone-{{ tone() }}">{{ text() }}</span>`,
})
export class BadgeComponent {
  text = input.required<string>();
  tone = input<Tone>('neutral');
}

@Component({
  selector: 'app-loading',
  template: `<div class="state" role="status"><div class="spinner"></div>{{ text() }}</div>`,
})
export class LoadingComponent {
  text = input('جارٍ التحميل…');
}

@Component({
  selector: 'app-empty',
  template: `
    <div class="state card">
      <h3>{{ title() }}</h3>
      @if (text()) { <p>{{ text() }}</p> }
      <ng-content />
    </div>`,
})
export class EmptyComponent {
  title = input('لا توجد بيانات');
  text = input('');
}

@Component({
  selector: 'app-error',
  template: `<div class="alert alert-error" role="alert">{{ message() }}
    <ng-content /></div>`,
})
export class ErrorBoxComponent {
  message = input.required<string>();
}

/**
 * Affiché lorsqu'une fonctionnalité du cahier de conception n'a pas encore
 * d'endpoint dans le Backend. Aucune donnée fictive n'est présentée.
 */
@Component({
  selector: 'app-feature-unavailable',
  template: `
    <div class="card" style="border-style:dashed">
      <h3>{{ title() }}</h3>
      <p class="muted" style="margin:.4rem 0 .9rem">
        هذه الميزة مطلوبة في دفتر التصميم، لكن الخادم (Backend) لا يوفّر حالياً واجهة برمجية (API) لها،
        لذلك لا يمكن عرض بيانات حقيقية هنا.
      </p>
      @if (endpoints().length) {
        <p class="label small">الواجهات المطلوب إضافتها في الخادم:</p>
        <ul class="small ltr" style="margin:.4rem 0 0;padding-inline-start:1.2rem;text-align:left">
          @for (e of endpoints(); track e) { <li><code>{{ e }}</code></li> }
        </ul>
      }
      <p class="small muted" style="margin-top:.8rem">التفاصيل الكاملة في الملف BACKEND_GAPS.md</p>
    </div>`,
})
export class FeatureUnavailableComponent {
  title = input('هذه الخدمة غير متوفرة بعد في الخادم');
  endpoints = input<string[]>([]);
}

@Component({
  selector: 'app-stat-card',
  template: `
    <div class="card" style="padding:1rem 1.15rem">
      <div class="muted small">{{ label() }}</div>
      <div style="font-family:var(--font-display);font-size:2.1rem;font-weight:700;color:var(--forest);line-height:1.3">{{ value() }}</div>
      @if (hint()) { <div class="small muted">{{ hint() }}</div> }
    </div>`,
})
export class StatCardComponent {
  label = input.required<string>();
  value = input.required<string | number>();
  hint = input('');
}

@Component({
  selector: 'app-page-header',
  template: `
    <div class="page-head">
      <div>
        <h1 style="font-size:clamp(1.6rem,3vw,2.2rem)">{{ title() }}</h1>
        @if (subtitle()) { <p>{{ subtitle() }}</p> }
      </div>
      <div class="row"><ng-content /></div>
    </div>`,
})
export class PageHeaderComponent {
  title = input.required<string>();
  subtitle = input('');
}

@Component({
  selector: 'app-pagination',
  template: `
    @if (pages() > 1) {
      <nav class="row" style="justify-content:center;margin-top:1rem" aria-label="التنقل بين الصفحات">
        <button class="btn btn-outline btn-sm" [disabled]="page() <= 1" (click)="go(page() - 1)">السابق</button>
        <span class="small muted">الصفحة {{ page() }} من {{ pages() }}</span>
        <button class="btn btn-outline btn-sm" [disabled]="page() >= pages()" (click)="go(page() + 1)">التالي</button>
      </nav>
    }`,
})
export class PaginationComponent {
  page = input.required<number>();
  total = input.required<number>();
  size = input(10);
  pageChange = output<number>();
  pages = computed(() => Math.max(1, Math.ceil(this.total() / this.size())));
  go(p: number) { this.pageChange.emit(p); }
}

@Component({
  selector: 'app-modal',
  template: `
    <div style="position:fixed;inset:0;background:rgba(15,30,22,.55);display:grid;place-items:center;z-index:100;padding:1rem"
         (click)="closed.emit()" role="presentation">
      <div class="card" role="dialog" aria-modal="true" [attr.aria-label]="title()" style="max-width:520px;width:100%"
           (click)="$event.stopPropagation()">
        <h3 style="margin-bottom:.75rem">{{ title() }}</h3>
        <ng-content />
      </div>
    </div>`,
})
export class ModalComponent {
  title = input.required<string>();
  closed = output<void>();
}

@Component({
  selector: 'app-toasts',
  template: `
    <div style="position:fixed;bottom:1rem;inset-inline-start:1rem;z-index:200;display:flex;flex-direction:column;gap:.5rem;max-width:min(92vw,380px)" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="alert" [class.alert-success]="t.kind==='success'" [class.alert-error]="t.kind==='error'" [class.alert-info]="t.kind==='info'"
             style="box-shadow:var(--shadow);cursor:pointer" (click)="toast.dismiss(t.id)">{{ t.text }}</div>
      }
    </div>`,
})
export class ToastsComponent {
  toast = inject(ToastService);
}

export const UI = [
  StatusBadgeComponent, BadgeComponent, LoadingComponent, EmptyComponent, ErrorBoxComponent,
  FeatureUnavailableComponent, StatCardComponent, PageHeaderComponent, PaginationComponent,
  ModalComponent, ToastsComponent, RouterLink,
];
