import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { IconComponent } from '../../shared/components/icon.component';

interface NavItem { path: string; label: string; icon: string; badge?: boolean; }

const NAVS: Record<string, { title: string; items: NavItem[] }> = {
  AGRICULTEUR: {
    title: 'فضاء الفلاح',
    items: [
      { path: 'tableau-de-bord', label: 'لوحة التحكم', icon: 'home' },
      { path: 'exploitation', label: 'استغلاليتي', icon: 'farm' },
      { path: 'nouvelle-demande', label: 'طلب جديد', icon: 'plus' },
      { path: 'demandes', label: 'طلباتي', icon: 'list' },
      { path: 'recommandations', label: 'توصياتي', icon: 'star' },
      { path: 'bibliotheque', label: 'المكتبة الفلاحية', icon: 'book' },
      { path: 'notifications', label: 'الإشعارات', icon: 'bell', badge: true },
      { path: 'profil', label: 'ملفي الشخصي', icon: 'user' },
    ],
  },
  EXPERT: {
    title: 'فضاء الخبير',
    items: [
      { path: 'tableau-de-bord', label: 'لوحة التحكم', icon: 'home' },
      { path: 'demandes', label: 'الطلبات المسندة إليّ', icon: 'list' },
      { path: 'publications', label: 'منشوراتي', icon: 'book' },
      { path: 'notifications', label: 'الإشعارات', icon: 'bell', badge: true },
      { path: 'profil', label: 'ملفي الشخصي', icon: 'user' },
    ],
  },
  ADMIN: {
    title: 'فضاء الإدارة',
    items: [
      { path: 'tableau-de-bord', label: 'لوحة التحكم', icon: 'home' },
      { path: 'utilisateurs', label: 'المستخدمون', icon: 'users' },
      { path: 'agriculteurs', label: 'الفلاحون', icon: 'farm' },
      { path: 'experts', label: 'دليل الخبراء', icon: 'users' },
      { path: 'demandes', label: 'الطلبات', icon: 'list' },
      { path: 'bibliotheque', label: 'المكتبة', icon: 'book' },
      { path: 'validation', label: 'مراجعة المنشورات', icon: 'check' },
      { path: 'categories', label: 'التصنيفات', icon: 'tag' },
      { path: 'notifications', label: 'الإشعارات', icon: 'bell', badge: true },
    ],
  },
};

@Component({
  selector: 'app-dashboard-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  template: `
    <div class="shell">
      <aside class="side" [class.open]="open()">
        <a routerLink="/" class="brand"><span class="logo"><app-icon name="leaf" [size]="16" /></span> AgriLink</a>
        <div class="space">{{ nav().title }}</div>
        <nav (click)="open.set(false)">
          @for (it of nav().items; track it.path) {
            <a [routerLink]="it.path" routerLinkActive="active">
              <app-icon [name]="it.icon" />
              <span>{{ it.label }}</span>
              @if (it.badge && notif.nonLues() > 0) { <span class="pill">{{ notif.nonLues() }}</span> }
            </a>
          }
        </nav>
        <div class="user">
          <span class="avatar">{{ initials() }}</span>
          <div class="who"><strong>{{ auth.fullName() }}</strong><small>{{ auth.session()?.email }}</small></div>
          <button class="out" (click)="auth.deconnexion()" title="تسجيل الخروج" aria-label="تسجيل الخروج"><app-icon name="logout" /></button>
        </div>
      </aside>
      @if (open()) { <div class="backdrop" (click)="open.set(false)"></div> }
      <div class="main">
        <header class="top">
          <button class="btn btn-outline btn-sm menu" (click)="open.set(true)" aria-label="القائمة"><app-icon name="menu" /></button>
          <span class="muted small">{{ nav().title }}</span>
          <span class="grow"></span>
          <a [routerLink]="'notifications'" class="bell" aria-label="الإشعارات">
            <app-icon name="bell" />
            @if (notif.nonLues() > 0) { <span class="dot"></span> }
          </a>
          <span class="avatar sm">{{ initials() }}</span>
        </header>
        <section class="content"><router-outlet /></section>
      </div>
    </div>
  `,
  styles: [`
    .shell { display: flex; min-height: 100vh; }
    .side { width: 250px; background: var(--forest); color: #cfe0d4; display: flex; flex-direction: column; padding: 1.1rem .8rem; position: sticky; top: 0; height: 100vh; flex-shrink: 0; }
    .brand { display: flex; align-items: center; gap: .5rem; color: #fff; font-weight: 700; font-size: 1.15rem; padding: 0 .5rem; }
    .brand:hover { text-decoration: none; }
    .logo { width: 28px; height: 28px; border-radius: 8px; background: #2e6b4e; display: inline-grid; place-items: center; }
    .space { margin: 1rem .3rem; background: rgba(255,255,255,.08); border-radius: 10px; padding: .45rem .8rem; font-size: .85rem; color: #fff; }
    nav { display: flex; flex-direction: column; gap: .2rem; overflow-y: auto; flex: 1; }
    nav a { display: flex; align-items: center; gap: .7rem; padding: .6rem .8rem; border-radius: 10px; color: #cfe0d4; font-size: .93rem; }
    nav a:hover { background: rgba(255,255,255,.07); text-decoration: none; }
    nav a.active { background: #fff; color: var(--forest); font-weight: 700; }
    .pill { margin-inline-start: auto; background: #e0a24a; color: #3b2a07; border-radius: 999px; font-size: .72rem; font-weight: 700; padding: 0 .5rem; }
    .user { display: flex; align-items: center; gap: .6rem; padding-top: .8rem; border-top: 1px solid rgba(255,255,255,.12); }
    .who { display: flex; flex-direction: column; min-width: 0; flex: 1; }
    .who strong { color: #fff; font-size: .88rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .who small { font-size: .72rem; opacity: .75; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; direction: ltr; text-align: start; }
    .out { background: transparent; border: 0; color: #cfe0d4; cursor: pointer; padding: .4rem; border-radius: 8px; }
    .out:hover { background: rgba(255,255,255,.1); }
    .avatar { width: 34px; height: 34px; border-radius: 50%; background: #e2b676; color: #3b2a07; display: inline-grid; place-items: center; font-weight: 700; font-size: .8rem; flex-shrink: 0; }
    .avatar.sm { width: 32px; height: 32px; background: var(--mint-2); color: var(--forest); }
    .main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .top { display: flex; align-items: center; gap: .8rem; padding: .7rem 1.5rem; background: #fff; border-bottom: 1px solid var(--line); }
    .grow { flex: 1; }
    .bell { position: relative; color: var(--forest); padding: .35rem; }
    .dot { position: absolute; top: 2px; inset-inline-end: 2px; width: 9px; height: 9px; border-radius: 50%; background: #d98a1f; border: 2px solid #fff; }
    .content { padding: 1.75rem 1.5rem 3rem; }
    .menu { display: none; }
    .backdrop { display: none; }
    @media (max-width: 900px) {
      .side { position: fixed; inset-block: 0; inset-inline-start: 0; z-index: 50; transform: translateX(100%); transition: transform .2s; }
      .side.open { transform: none; }
      .backdrop { display: block; position: fixed; inset: 0; background: rgba(0,0,0,.4); z-index: 40; }
      .menu { display: inline-flex; }
      .content { padding: 1.25rem 1rem 3rem; }
    }
    @media (prefers-reduced-motion: reduce) { .side { transition: none; } }
  `],
})
export class DashboardLayoutComponent implements OnInit {
  auth = inject(AuthService);
  notif = inject(NotificationService);
  open = signal(false);

  nav = computed(() => NAVS[this.auth.role() ?? 'AGRICULTEUR']);
  initials = computed(() => {
    const s = this.auth.session();
    return s ? `${s.prenom?.[0] ?? ''}${s.nom?.[0] ?? ''}` : '';
  });

  ngOnInit() {
    // Pastille du nombre de notifications non lues
    this.notif.compterNonLues().subscribe({ error: () => { } });
  }
}
