import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Notification } from '../../core/models/misc.model';
import { messageErreur } from '../../core/services/api-error';
import { NotificationService } from '../../core/services/notification.service';
import { ToastService } from '../../core/services/toast.service';
import { ArDatePipe } from '../pipes/format.pipes';
import { NotifMessagePipe } from '../pipes/notif-message.pipe';
import { NOTIF_LABELS } from '../util/labels';
import { UI } from './ui.components';

/** Page des notifications (commune aux trois espaces) — endpoints réels /api/notifications. */
@Component({
  selector: 'app-notifications',
  imports: [ArDatePipe, NotifMessagePipe, ...UI],
  template: `
    <div class="page" style="max-width:760px">
      <app-page-header title="الإشعارات" subtitle="تابع آخر مستجدات نشاطك على المنصة.">
        <button class="btn btn-outline btn-sm" (click)="readAll()" [disabled]="!unread()">تحديد الكل كمقروء</button>
      </app-page-header>

      @if (loading()) { <app-loading /> }
      @else if (error()) { <app-error [message]="error()" /> }
      @else if (!items().length) { <app-empty title="لا توجد إشعارات" text="ستظهر هنا إشعاراتك الجديدة." /> }
      @else {
        <div class="card" style="padding:0">
          @for (n of items(); track n.idNotification) {
            <div class="n" [class.unread]="!n.lue">
              <span class="dot" [class.on]="!n.lue" aria-hidden="true"></span>
              <div style="flex:1;min-width:0">
                <div class="row small"><span class="badge tone-info">{{ label(n) }}</span><span class="muted">{{ n.dateEnvoi | arDate: 'datetime' }}</span></div>
                <p style="margin-top:.25rem">{{ n.message | notifMessage }}</p>
              </div>
              @if (!n.lue) { <button class="btn btn-outline btn-sm" (click)="read(n)">مقروء</button> }
            </div>
          }
        </div>
      }
    </div>`,
  styles: [`
    .n { display: flex; gap: .8rem; align-items: flex-start; padding: 1rem 1.25rem; border-bottom: 1px solid #edf3ee; }
    .n:last-child { border-bottom: 0; }
    .n.unread { background: #f7fbf6; }
    .dot { width: 9px; height: 9px; border-radius: 50%; background: transparent; margin-top: .6rem; flex-shrink: 0; }
    .dot.on { background: #d98a1f; }
  `],
})
export class NotificationsComponent implements OnInit {
  private svc = inject(NotificationService);
  private toast = inject(ToastService);
  items = signal<Notification[]>([]);
  loading = signal(true);
  error = signal('');
  unread = computed(() => this.items().filter((n) => !n.lue).length);

  label(n: Notification) { return NOTIF_LABELS[n.typeNotification] ?? 'إشعار'; }

  ngOnInit() {
    this.svc.lister().subscribe({
      next: (r) => {
        this.items.set([...r].sort((a, b) => b.dateEnvoi.localeCompare(a.dateEnvoi)));
        this.loading.set(false);
      },
      error: (e) => { this.error.set(messageErreur(e)); this.loading.set(false); },
    });
  }

  read(n: Notification) {
    this.svc.marquerLue(n.idNotification).subscribe({
      next: () => {
        this.items.update((l) => l.map((x) => (x.idNotification === n.idNotification ? { ...x, lue: true } : x)));
        this.svc.nonLues.update((v) => Math.max(0, v - 1));
      },
      error: (e) => this.toast.error(messageErreur(e)),
    });
  }

  readAll() {
    this.svc.marquerToutesLues().subscribe({
      next: () => {
        this.items.update((l) => l.map((x) => ({ ...x, lue: true })));
        this.svc.nonLues.set(0);
        this.toast.success('تم تحديد كل الإشعارات كمقروءة.');
      },
      error: (e) => this.toast.error(messageErreur(e)),
    });
  }
}
