import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { UI } from './ui.components';

/**
 * Page générique « fonctionnalité sans endpoint Backend ».
 * Configurée via route.data : title, subtitle, endpoints[], rules[].
 */
@Component({
  selector: 'app-route-unavailable',
  imports: [...UI],
  template: `
    <div class="page" style="max-width:860px">
      <app-page-header [title]="title" [subtitle]="subtitle" />
      <app-feature-unavailable [title]="title + ' — غير متوفر بعد في الخادم'" [endpoints]="endpoints" />
      @if (rules.length) {
        <div class="card" style="margin-top:1rem">
          <h3 style="margin-bottom:.5rem">قواعد العمل التي ستطبّقها الواجهة عند توفر الخدمة</h3>
          <ul class="small" style="margin:0;padding-inline-start:1.2rem">
            @for (r of rules; track r) { <li>{{ r }}</li> }
          </ul>
        </div>
      }
    </div>`,
})
export class RouteUnavailableComponent {
  private data = inject(ActivatedRoute).snapshot.data;
  title: string = this.data['title'];
  subtitle: string = this.data['subtitle'] ?? '';
  endpoints: string[] = this.data['endpoints'] ?? [];
  rules: string[] = this.data['rules'] ?? [];
}
