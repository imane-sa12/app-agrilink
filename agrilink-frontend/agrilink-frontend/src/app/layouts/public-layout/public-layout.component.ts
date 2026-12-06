import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  template: `
    <header class="pub-header">
      <div class="pub-inner">
        <a routerLink="/" class="brand"><span class="logo"><app-icon name="leaf" [size]="16" /></span>  AgriLink </a>
        <button class="btn btn-outline btn-sm menu-btn" (click)="open.set(!open())" aria-label="القائمة"><app-icon name="menu" /></button>
        <nav class="pub-nav" [class.open]="open()" (click)="open.set(false)">
          <a routerLink="/" fragment="top" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}">الرئيسية</a>
          <a routerLink="/bibliotheque" routerLinkActive="active">المكتبة الفلاحية</a>
          <a routerLink="/" fragment="services">خدماتنا</a>
          <a routerLink="/" fragment="fonctionnement">كيف تعمل المنصة</a>
          <span class="spacer"></span>
          @if (auth.isAuthenticated()) {
            <a class="btn btn-primary btn-sm" [routerLink]="auth.homeFor(auth.role())">فضائي</a>
          } @else {
            <a routerLink="/connexion" class="btn btn-outline btn-sm">تسجيل الدخول</a>
            <a routerLink="/inscription" class="btn btn-primary btn-sm">إنشاء حساب</a>
          }
        </nav>
      </div>
    </header>
    <main><router-outlet /></main>
    <footer class="pub-footer">
      <div class="pub-inner">
        <a routerLink="/" class="brand"><span class="logo"><app-icon name="leaf" [size]="16" /></span> AgriLink</a>
        <p class="small">© 2026 AgriLink — الخبرة الفلاحية في متناول الجميع بالمغرب.</p>
      </div>
    </footer>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; min-height: 100vh; }
    main { flex: 1; }
    .pub-header { background: rgba(255,255,255,.9); border-bottom: 1px solid var(--line); position: sticky; top: 0; z-index: 20; backdrop-filter: blur(6px); }
    .pub-inner { max-width: 1180px; margin: 0 auto; padding: .7rem 1.25rem; display: flex; align-items: center; gap: 1.5rem; justify-content: space-between; }
    .brand { display: inline-flex; align-items: center; gap: .5rem; font-weight: 700; font-size: 1.15rem; color: var(--forest); }
    .brand:hover { text-decoration: none; }
    .logo { width: 28px; height: 28px; border-radius: 8px; background: var(--primary); color: #fff; display: inline-grid; place-items: center; }
    .pub-nav { display: flex; align-items: center; gap: 1.25rem; flex: 1; }
    .pub-nav a:not(.btn) { color: var(--muted); font-size: .95rem; }
    .pub-nav a.active { color: var(--forest); font-weight: 700; }
    .spacer { flex: 1; }
    .menu-btn { display: none; }
    .pub-footer { background: var(--mint); border-top: 1px solid var(--line); padding: 1rem 0; }
    .pub-footer .pub-inner { color: var(--muted); }
    @media (max-width: 800px) {
      .menu-btn { display: inline-flex; }
      .pub-nav { display: none; position: absolute; top: 100%; inset-inline: 0; background: #fff; flex-direction: column; align-items: stretch; padding: 1rem 1.25rem; border-bottom: 1px solid var(--line); }
      .pub-nav.open { display: flex; }
      .spacer { display: none; }
    }
  `],
})
export class PublicLayoutComponent {
  auth = inject(AuthService);
  open = signal(false);
}
