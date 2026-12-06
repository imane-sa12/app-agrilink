import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Demande } from '../../core/models/demande.model';
import { Notification } from '../../core/models/misc.model';
import { messageErreur } from '../../core/services/api-error';
import { AuthService } from '../../core/services/auth.service';
import { DemandeService } from '../../core/services/demande.service';
import { NotificationService } from '../../core/services/notification.service';
import { UI } from '../../shared/components/ui.components';
import { ArDatePipe, RefDemandePipe } from '../../shared/pipes/format.pipes';
import { NotifMessagePipe } from '../../shared/pipes/notif-message.pipe';

@Component({
  selector: 'app-farmer-dashboard',
  imports: [RouterLink, ArDatePipe, RefDemandePipe, NotifMessagePipe, ...UI],
  template: `
    <div class="page">
      <app-page-header [title]="'مرحباً، ' + auth.session()?.prenom" subtitle="إليك ملخص طلبات الاستشارة الخاصة باستغلاليتك.">
        <a routerLink="../nouvelle-demande" class="btn btn-primary">طلب جديد</a>
      </app-page-header>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <app-error [message]="error()" /> }
      @else {
        <div class="grid grid-4">
          <app-stat-card label="إجمالي الطلبات" [value]="demandes().length" />
          <app-stat-card label="قيد المعالجة" [value]="enCours()" />
          <app-stat-card label="بانتظار ردّك" [value]="attenteReponse()" hint="أسئلة من الخبير" />
          <app-stat-card label="طلبات مكتملة" [value]="terminees()" />
        </div>

        <div class="split" style="margin-top:1rem">
          <div class="card">
            <div class="row-between" style="margin-bottom:.5rem"><h3>النشاط الأخير</h3><a routerLink="../demandes" class="small">عرض الكل</a></div>
            @if (!recentes().length) { <app-empty title="لا توجد طلبات بعد" text="ابدأ بإنشاء أول طلب استشارة." /> }
            @for (d of recentes(); track d.idDemande) {
              <a [routerLink]="['../demandes', d.idDemande]" class="item">
                <div style="min-width:0"><div class="small muted ltr">{{ d | refDemande }}</div>
                  <strong>{{ d.culture }} — {{ d.typeProbleme }}</strong></div>
                <div style="text-align:end"><app-status-badge [statut]="d.statut" /><div class="small muted">{{ d.dateCreation | arDate }}</div></div>
              </a>
            }
          </div>

          <div class="stack">
            <div class="card-dark">
              <div class="small" style="opacity:.8">استغلاليتي</div>
              <h3>{{ auth.fullName() }}</h3>
              <p class="small" style="opacity:.85;margin:.4rem 0 .8rem">معطيات الاستغلالية (المساحة، الزراعات، الموقع) تتطلب واجهة برمجية غير متوفرة بعد.</p>
              <a routerLink="../exploitation" class="btn btn-outline btn-sm">عرض</a>
            </div>
            <div class="card">
              <div class="row-between"><h3>آخر الإشعارات</h3><a routerLink="../notifications" class="small">الكل</a></div>
              @if (!notifs().length) { <p class="muted small" style="margin-top:.6rem">لا توجد إشعارات.</p> }
              @for (n of notifs(); track n.idNotification) {
                <div class="n" [class.unread]="!n.lue">{{ n.message | notifMessage }}<div class="small muted">{{ n.dateEnvoi | arDate }}</div></div>
              }
            </div>
          </div>
        </div>
      }
    </div>`,
  styles: [`
    .item { display: flex; justify-content: space-between; gap: 1rem; align-items: center; padding: .8rem 0; border-top: 1px solid #edf3ee; color: inherit; }
    .item:hover { text-decoration: none; background: #f9fcf9; }
    .n { padding: .6rem 0; border-top: 1px solid #edf3ee; font-size: .9rem; }
    .n.unread { font-weight: 700; }
  `],
})
export class FarmerDashboardComponent implements OnInit {
  auth = inject(AuthService);
  private demandeSvc = inject(DemandeService);
  private notifSvc = inject(NotificationService);

  demandes = signal<Demande[]>([]);
  notifs = signal<Notification[]>([]);
  loading = signal(true);
  error = signal('');

  recentes = computed(() => [...this.demandes()].sort((a, b) => b.dateCreation.localeCompare(a.dateCreation)).slice(0, 5));
  terminees = computed(() => this.demandes().filter((d) => d.statut === 'CLOSED').length);
  attenteReponse = computed(() => this.demandes().filter((d) => d.statut === 'WAITING_FOR_FARMER').length);
  enCours = computed(() => this.demandes().filter((d) => !['CLOSED', 'CANCELLED'].includes(d.statut)).length);

  ngOnInit() {
    this.demandeSvc.lister().subscribe({
      next: (r) => { this.demandes.set(r); this.loading.set(false); },
      error: (e) => { this.error.set(messageErreur(e)); this.loading.set(false); },
    });
    this.notifSvc.lister().subscribe({
      next: (r) => this.notifs.set([...r].sort((a, b) => b.dateEnvoi.localeCompare(a.dateEnvoi)).slice(0, 4)),
      error: () => {},
    });
  }
}
