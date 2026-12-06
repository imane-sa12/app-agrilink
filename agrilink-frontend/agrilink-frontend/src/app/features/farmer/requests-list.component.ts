import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Demande, StatutDemande } from '../../core/models/demande.model';
import { messageErreur } from '../../core/services/api-error';
import { DemandeService } from '../../core/services/demande.service';
import { UI } from '../../shared/components/ui.components';
import { ArDatePipe, RefDemandePipe } from '../../shared/pipes/format.pipes';
import { STATUT_LABELS } from '../../shared/util/labels';

@Component({
  selector: 'app-requests-list',
  imports: [FormsModule, RouterLink, ArDatePipe, RefDemandePipe, ...UI],
  template: `
    <div class="page">
      <app-page-header title="طلبات الاستشارة الخاصة بي" subtitle="تابع كل طلباتك وحالتها.">
        <a routerLink="../nouvelle-demande" class="btn btn-primary">طلب جديد</a>
      </app-page-header>

      <div class="row" style="margin-bottom:1rem">
        <input style="flex:1;min-width:200px" [ngModel]="q()" (ngModelChange)="q.set($event); page.set(1)" placeholder="ابحث بالمرجع أو الزراعة أو الوصف…" aria-label="بحث">
        <select style="width:auto" [ngModel]="statut()" (ngModelChange)="statut.set($event); page.set(1)" aria-label="الحالة">
          <option value="">كل الحالات</option>
          @for (s of statuts; track s[0]) { <option [value]="s[0]">{{ s[1].label }}</option> }
        </select>
        <select style="width:auto" [ngModel]="culture()" (ngModelChange)="culture.set($event); page.set(1)" aria-label="الزراعة">
          <option value="">كل الزراعات</option>
          @for (c of cultures(); track c) { <option [value]="c">{{ c }}</option> }
        </select>
      </div>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <app-error [message]="error()" /> }
      @else if (!all().length) { <app-empty title="لا توجد طلبات بعد" text="أنشئ أول طلب استشارة ليتكفل به خبير."><a routerLink="../nouvelle-demande" class="btn btn-primary" style="margin-top:.8rem">طلب جديد</a></app-empty> }
      @else if (!filtered().length) { <app-empty title="لا نتائج" text="لا يوجد طلب مطابق لمعايير البحث." /> }
      @else {
        <div class="table-wrap">
          <table>
            <thead><tr><th>المرجع</th><th>الزراعة والمشكل</th><th>تاريخ الظهور</th><th>تاريخ الإنشاء</th><th>الحالة</th></tr></thead>
            <tbody>
              @for (d of paged(); track d.idDemande) {
                <tr class="clickable" tabindex="0" (click)="open(d)" (keydown.enter)="open(d)">
                  <td class="ltr"><strong>{{ d | refDemande }}</strong></td>
                  <td><strong>{{ d.culture }}</strong><div class="small muted">{{ d.typeProbleme }}</div></td>
                  <td>{{ d.dateApparition | arDate }}</td>
                  <td>{{ d.dateCreation | arDate }}</td>
                  <td><app-status-badge [statut]="d.statut" /></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [page]="page()" [total]="filtered().length" [size]="size" (pageChange)="page.set($event)" />
      }
    </div>`,
})
export class RequestsListComponent implements OnInit {
  private svc = inject(DemandeService);
  private router = inject(Router);

  size = 10;
  statuts = Object.entries(STATUT_LABELS);
  all = signal<Demande[]>([]);
  loading = signal(true);
  error = signal('');
  q = signal(''); statut = signal<'' | StatutDemande>(''); culture = signal(''); page = signal(1);

  cultures = computed(() => [...new Set(this.all().map((d) => d.culture))]);
  filtered = computed(() => {
    const q = this.q().trim().toLowerCase();
    return [...this.all()]
      .sort((a, b) => b.dateCreation.localeCompare(a.dateCreation))
      .filter((d) => (!this.statut() || d.statut === this.statut()) && (!this.culture() || d.culture === this.culture())
        && (!q || `${d.culture} ${d.typeProbleme} ${d.description} ${d.idDemande}`.toLowerCase().includes(q)));
  });
  paged = computed(() => this.filtered().slice((this.page() - 1) * this.size, this.page() * this.size));

  ngOnInit() {
    this.svc.lister().subscribe({
      next: (r) => { this.all.set(r); this.loading.set(false); },
      error: (e) => { this.error.set(messageErreur(e)); this.loading.set(false); },
    });
  }
  open(d: Demande) { this.router.navigate(['/agriculteur/demandes', d.idDemande]); }
}
