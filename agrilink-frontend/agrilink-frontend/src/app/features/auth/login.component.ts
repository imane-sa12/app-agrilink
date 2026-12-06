import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { messageErreur } from '../../core/services/api-error';
import { AuthService } from '../../core/services/auth.service';
import { IconComponent } from '../../shared/components/icon.component';
import { fieldError } from '../../shared/util/forms';
import { AUTH_STYLES } from './auth.styles';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  template: `
    <div class="split-auth">
      <div class="panel">
        <a routerLink="/" class="brand"><span class="logo"><app-icon name="leaf" [size]="16" /></span> AgriLink</a>
        <h1 style="font-size:2rem">تسجيل الدخول إلى AgriLink</h1>
        <p class="muted" style="margin:.4rem 0 1.5rem">ادخل إلى فضائك الفلاحي.</p>

        @if (error()) { <div class="alert alert-error" role="alert" style="margin-bottom:1rem">{{ error() }}</div> }
        @if (info()) { <div class="alert alert-success" style="margin-bottom:1rem">{{ info() }}</div> }

        <form [formGroup]="form" (ngSubmit)="submit()" class="stack" novalidate>
          <div class="field">
            <label for="email">البريد الإلكتروني</label>
            <input id="email" type="email" formControlName="email" autocomplete="username" dir="ltr" style="text-align:start"
                   [class.invalid]="msg('email')" placeholder="name@example.com">
            @if (msg('email')) { <span class="error-text">{{ msg('email') }}</span> }
          </div>
          <div class="field">
            <label for="pwd">كلمة المرور</label>
            <input id="pwd" type="password" formControlName="motDePasse" autocomplete="current-password" dir="ltr" style="text-align:start"
                   [class.invalid]="msg('motDePasse')">
            @if (msg('motDePasse')) { <span class="error-text">{{ msg('motDePasse') }}</span> }
          </div>
          <button class="btn btn-primary btn-block" [disabled]="loading()">{{ loading() ? 'جارٍ الدخول…' : 'دخول' }}</button>
        </form>
        <p class="small muted" style="margin-top:1.25rem;text-align:center">ليس لديك حساب؟ <a routerLink="/inscription">أنشئ حساباً</a></p>
      </div>
      <div class="art"><blockquote>نصائح دقيقة، مبنية على الميدان، وملائمة لاستغلاليتي.<cite>— فلاح، منطقة مكناس</cite></blockquote></div>
    </div>
  `,
  styles: [AUTH_STYLES],
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  loading = signal(false);
  error = signal('');
  info = signal(this.route.snapshot.queryParamMap.get('inscrit') ? 'تم إنشاء الحساب بنجاح. يمكنك الآن تسجيل الدخول.' : '');

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', [Validators.required]],
  });

  msg(n: 'email' | 'motDePasse') {
    return fieldError(this.form.controls[n], n === 'email' ? 'البريد الإلكتروني' : 'كلمة المرور');
  }

  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.loading.set(true); this.error.set('');
    this.auth.connexion(this.form.getRawValue()).subscribe({
      next: (s) => this.router.navigateByUrl(this.auth.homeFor(s.role)),
      error: (e) => { this.loading.set(false); this.error.set(messageErreur(e, {
        401: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
        403: 'تعذّر الدخول: الحساب غير نشط، أو أن حساب الخبير لم تتم المصادقة عليه بعد من طرف الإدارة.',
      })); },
    });
  }
}
