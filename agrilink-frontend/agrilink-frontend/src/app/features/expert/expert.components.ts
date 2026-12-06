import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ExpertProfile, Notification, Specialite } from '../../core/models/misc.model';
import { messageErreur } from '../../core/services/api-error';
import { ExpertService } from '../../core/services/expert.service';
import { NotificationService } from '../../core/services/notification.service';
import { AffectationService } from '../../core/services/affectation.service';
import { Affectation } from '../../core/models/diagnostic.model';
import { ToastService } from '../../core/services/toast.service';
import { UI } from '../../shared/components/ui.components';
import { ArDatePipe } from '../../shared/pipes/format.pipes';
import { NotifMessagePipe } from '../../shared/pipes/notif-message.pipe';

@Component({
  selector: 'app-expert-dashboard',
  imports: [RouterLink, ArDatePipe, NotifMessagePipe, ...UI],
  template: `
    <div class="page">
      <app-page-header [title]="'مرحباً، ' + (profil()?.prenom ?? '')" subtitle="نظرة على نشاطك كخبير فلاحي." />
      @if (loading()) { <app-loading /> }
      @else if (error()) { <app-error [message]="error()" /> }
      @else if (profil(); as p) {
        <div class="grid grid-4">
          <app-stat-card label="الطلبات النشطة حالياً" [value]="p.chargeActuelle" hint="حجم العمل الحالي" />
          <app-stat-card label="الحالة" [value]="p.disponible ? 'متاح' : 'غير متاح'" hint="لاستقبال طلبات جديدة" />
          <app-stat-card label="طلبات بانتظار تأكيدي" [value]="nbAttente()" hint="تتطلب ردّاً منك" />
          <app-stat-card label="طلبات قيد المعالجة" [value]="nbEnCours()" />
        </div>
        <div class="split" style="margin-top:1rem">
          <div class="card">
            <div class="row-between" style="margin-bottom:.5rem"><h3>آخر الإشعارات</h3><a routerLink="../notifications" class="small">الكل</a></div>
            @if (!notifs().length) { <p class="muted small">لا توجد إشعارات.</p> }
            @for (n of notifs(); track n.idNotification) {
              <div style="padding:.65rem 0;border-top:1px solid #edf3ee" [style.font-weight]="n.lue ? 400 : 700">{{ n.message | notifMessage }}
                <div class="small muted">{{ n.dateEnvoi | arDate: 'datetime' }}</div></div>
            }
          </div>
          <div class="stack">
            <div class="card-dark"><h3>ملفي</h3>
              <p class="small" style="opacity:.85;margin:.4rem 0 .8rem">حدّث نبذتك وتخصصاتك وتوفرك ليتمكن النظام من إسناد الطلبات الملائمة إليك.</p>
              <a routerLink="../profil" class="btn btn-outline btn-sm">فتح الملف</a></div>
            <div class="card">
              <h3>تخصصاتي: {{ nbSpec() }}</h3>
              <a routerLink="../demandes" class="small">الانتقال إلى الطلبات المسندة</a>
            </div>
          </div>
        </div>
      }
    </div>`,
})
export class ExpertDashboardComponent implements OnInit {
  private svc = inject(ExpertService);
  private notifSvc = inject(NotificationService);
  private affSvc = inject(AffectationService);
  nbAttente = signal(0);
  nbEnCours = signal(0);
  profil = signal<ExpertProfile | null>(null);
  nbSpec = signal(0);
  notifs = signal<Notification[]>([]);
  loading = signal(true);
  error = signal('');

  ngOnInit() {
    this.svc.profil().subscribe({
      next: (p) => { this.profil.set(p); this.loading.set(false); },
      error: (e) => { this.error.set(messageErreur(e)); this.loading.set(false); },
    });
    this.affSvc.mesAffectations().subscribe({
      next: (r: Affectation[]) => {
        this.nbAttente.set(r.filter((a) => a.decision === 'EN_ATTENTE').length);
        this.nbEnCours.set(r.filter((a) => a.decision === 'CONFIRMEE' && ['ASSIGNED', 'IN_ANALYSIS', 'WAITING_FOR_FARMER'].includes(a.statutDemande)).length);
      },
      error: () => {},
    });
    this.svc.mesSpecialites().subscribe({ next: (s) => this.nbSpec.set(s.length), error: () => {} });
    this.notifSvc.lister().subscribe({
      next: (r) => this.notifs.set([...r].sort((a, b) => b.dateEnvoi.localeCompare(a.dateEnvoi)).slice(0, 5)),
      error: () => {},
    });
  }
}

@Component({
  selector: 'app-expert-profile',
  imports: [FormsModule, ...UI],
  template: `
    <div class="page" style="max-width:860px">
      <app-page-header title="ملفي كخبير" subtitle="معلوماتك وتخصصاتك وتوفرك لاستقبال الطلبات." />
      @if (loading()) { <app-loading /> }
      @else if (error()) { <app-error [message]="error()" /> }
      @else if (p(); as p) {
        <div class="stack">
          <div class="card">
            <div class="grid grid-2" style="margin-bottom:1rem">
              <div><span class="muted small">الاسم</span><br><strong>{{ p.prenom }} {{ p.nom }}</strong></div>
              <div><span class="muted small">البريد الإلكتروني</span><br><strong class="ltr">{{ p.email }}</strong></div>
              <div><span class="muted small">الهاتف</span><br><strong class="ltr">{{ p.telephone }}</strong></div>
              <div><span class="muted small">المصادقة</span><br><app-badge [text]="p.statutValidation === 'VALIDE' ? 'مصادَق عليه' : p.statutValidation" tone="success" /></div>
            </div>
            <div class="field"><label for="bio">نبذة عن خبرتك</label>
              <textarea id="bio" [(ngModel)]="bio"></textarea></div>
            <label class="checkbox" style="margin-top:1rem">
              <input type="checkbox" [(ngModel)]="dispo"><span><strong>متاح لاستقبال طلبات جديدة</strong>
                <br><span class="small muted">عند إلغاء التفعيل لن يُسند إليك النظام طلبات جديدة. الطلبات النشطة حالياً: {{ p.chargeActuelle }}.</span></span>
            </label>
            <div class="row" style="justify-content:flex-end;margin-top:1rem">
              <button class="btn btn-primary" (click)="save()" [disabled]="saving()">{{ saving() ? 'جارٍ الحفظ…' : 'حفظ التغييرات' }}</button>
            </div>
          </div>

          <div class="card">
            <h3 style="margin-bottom:.3rem">تخصصاتي</h3>
            <p class="muted small" style="margin-bottom:.8rem">يعتمد النظام على تخصصاتك لإسناد الطلبات إليك.</p>
            @if (!mine().length) { <p class="muted small">لم تضف أي تخصص بعد.</p> }
            <div class="chips">
              @for (s of mine(); track s.idSpecialite) {
                <span class="chip active">{{ s.libelle }} <button type="button" (click)="remove(s)" aria-label="إزالة" style="background:none;border:0;color:inherit;cursor:pointer;font-size:1rem">×</button></span>
              }
            </div>
            @if (available().length) {
              <p class="label" style="margin:1rem 0 .4rem">إضافة تخصص</p>
              <div class="chips">
                @for (s of available(); track s.idSpecialite) {
                  <button type="button" class="chip" [title]="s.description ?? ''" (click)="add(s)">+ {{ s.libelle }}</button>
                }
              </div>
            }
          </div>
        </div>
      }
    </div>`,
})
export class ExpertProfileComponent implements OnInit {
  private svc = inject(ExpertService);
  private toast = inject(ToastService);
  p = signal<ExpertProfile | null>(null);
  mine = signal<Specialite[]>([]);
  all = signal<Specialite[]>([]);
  available = computed(() => this.all().filter((s) => !this.mine().some((m) => m.idSpecialite === s.idSpecialite)));
  loading = signal(true); error = signal(''); saving = signal(false);
  bio = ''; dispo = false;

  ngOnInit() {
    this.svc.profil().subscribe({
      next: (p) => { this.p.set(p); this.bio = p.bio ?? ''; this.dispo = p.disponible; this.loading.set(false); },
      error: (e) => { this.error.set(messageErreur(e)); this.loading.set(false); },
    });
    this.svc.mesSpecialites().subscribe({ next: (s) => this.mine.set(s), error: () => {} });
    this.svc.toutesSpecialites().subscribe({ next: (s) => this.all.set(s), error: () => {} });
  }

  save() {
    this.saving.set(true);
    this.svc.modifierProfil({ bio: this.bio, disponible: this.dispo }).subscribe({
      next: (p) => { this.p.set(p); this.saving.set(false); this.toast.success('تم حفظ التغييرات.'); },
      error: (e) => { this.saving.set(false); this.toast.error(messageErreur(e)); },
    });
  }
  add(s: Specialite) {
    this.svc.ajouterSpecialite(s.idSpecialite).subscribe({
      next: () => this.mine.update((l) => [...l, s]),
      error: (e) => this.toast.error(messageErreur(e)),
    });
  }
  remove(s: Specialite) {
    this.svc.retirerSpecialite(s.idSpecialite).subscribe({
      next: () => this.mine.update((l) => l.filter((x) => x.idSpecialite !== s.idSpecialite)),
      error: (e) => this.toast.error(messageErreur(e)),
    });
  }
}
