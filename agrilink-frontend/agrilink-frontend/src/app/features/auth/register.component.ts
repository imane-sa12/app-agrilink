import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { messageErreur } from '../../core/services/api-error';
import { AuthService } from '../../core/services/auth.service';
import { IconComponent } from '../../shared/components/icon.component';
import { LocalisationValue, LocationPickerComponent } from '../../shared/components/location-picker.component';
import { fieldError, passwordsMatch } from '../../shared/util/forms';
import { AUTH_STYLES } from './auth.styles';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, IconComponent, LocationPickerComponent],
  template: `
    <div class="split-auth">
      <div class="panel" style="max-width:720px">
        <a routerLink="/" class="brand"><span class="logo"><app-icon name="leaf" [size]="16" /></span> AgriLink</a>
        <h1 style="font-size:2rem">إنشاء حساب</h1>
        <p class="muted" style="margin:.4rem 0 1.25rem">انضم إلى المنصة كفلاح أو كخبير فلاحي.</p>

        <div class="tabs" role="tablist">
          <button type="button" role="tab" [class.active]="type() === 'farmer'" (click)="type.set('farmer')">فلاح</button>
          <button type="button" role="tab" [class.active]="type() === 'expert'" (click)="type.set('expert')">خبير فلاحي</button>
        </div>

        @if (error()) { <div class="alert alert-error" role="alert" style="margin-bottom:1rem">{{ error() }}</div> }
        @if (done()) {
          <div class="alert alert-success" role="status">
            {{ done() }}
            <div style="margin-top:.8rem"><a routerLink="/connexion" class="btn btn-primary btn-sm">الانتقال إلى تسجيل الدخول</a></div>
          </div>
        } @else if (type() === 'farmer') {
          <form [formGroup]="farmer" (ngSubmit)="submitFarmer()" novalidate class="stack">
            <h3 class="sect">المعلومات الشخصية</h3>
            <div class="form-grid">
              <div class="field"><label for="f-prenom">الاسم الشخصي *</label>
                <input id="f-prenom" formControlName="prenom" [class.invalid]="fm('prenom','الاسم الشخصي')">
                <span class="error-text">{{ fm('prenom','الاسم الشخصي') }}</span></div>
              <div class="field"><label for="f-nom">الاسم العائلي *</label>
                <input id="f-nom" formControlName="nom" [class.invalid]="fm('nom','الاسم العائلي')">
                <span class="error-text">{{ fm('nom','الاسم العائلي') }}</span></div>
              <div class="field"><label for="f-email">البريد الإلكتروني *</label>
                <input id="f-email" type="email" dir="ltr" style="text-align:start" formControlName="email" [class.invalid]="fm('email','البريد الإلكتروني')">
                <span class="error-text">{{ fm('email','البريد الإلكتروني') }}</span></div>
              <div class="field"><label for="f-tel">رقم الهاتف *</label>
                <input id="f-tel" type="tel" dir="ltr" style="text-align:start" formControlName="telephone" placeholder="0600000000" [class.invalid]="fm('telephone','رقم الهاتف')">
                <span class="error-text">{{ fm('telephone','رقم الهاتف') }}</span></div>
              <div class="field"><label for="f-pwd">كلمة المرور *</label>
                <input id="f-pwd" type="password" dir="ltr" style="text-align:start" formControlName="motDePasse" autocomplete="new-password" [class.invalid]="fm('motDePasse','كلمة المرور')">
                <span class="hint">8 أحرف على الأقل.</span>
                <span class="error-text">{{ fm('motDePasse','كلمة المرور') }}</span></div>
              <div class="field"><label for="f-pwd2">تأكيد كلمة المرور *</label>
                <input id="f-pwd2" type="password" dir="ltr" style="text-align:start" formControlName="confirmation" autocomplete="new-password">
                @if (farmer.errors?.['mismatch'] && farmer.controls.confirmation.touched) { <span class="error-text">كلمتا المرور غير متطابقتين.</span> }</div>
            </div>

            <h3 class="sect">الاستغلالية الفلاحية</h3>
            <div class="form-grid">
              <div class="field"><label for="f-expl">اسم الاستغلالية *</label>
                <input id="f-expl" formControlName="nomExploitation" [class.invalid]="fm('nomExploitation','اسم الاستغلالية')">
                <span class="error-text">{{ fm('nomExploitation','اسم الاستغلالية') }}</span></div>
              <div class="field"><label for="f-sup">المساحة (بالهكتار) *</label>
                <input id="f-sup" type="number" step="0.1" min="0" formControlName="superficie" [class.invalid]="fm('superficie','المساحة')">
                <span class="error-text">{{ fm('superficie','المساحة') }}</span></div>
            </div>

            <h3 class="sect">موقع الاستغلالية</h3>
            <p class="small muted">يُستعمل الموقع لاسترجاع معطيات الطقس وللمساعدة في اختيار الخبير.</p>
            <app-location-picker (valueChange)="loc.set($event)" />
            @if (locError()) { <span class="error-text">{{ locError() }}</span> }

            <button class="btn btn-primary btn-block" style="margin-top:.8rem" [disabled]="loading()">{{ loading() ? 'جارٍ الإنشاء…' : 'إنشاء الحساب' }}</button>
          </form>
        } @else {
          <form [formGroup]="expert" (ngSubmit)="submitExpert()" novalidate class="stack">
            <div class="alert alert-info small">يجب أن تتم المصادقة على حساب الخبير من طرف الإدارة قبل أن تتمكن من تسجيل الدخول واستقبال الطلبات.</div>
            <div class="form-grid">
              <div class="field"><label for="e-prenom">الاسم الشخصي *</label>
                <input id="e-prenom" formControlName="prenom" [class.invalid]="em('prenom','الاسم الشخصي')">
                <span class="error-text">{{ em('prenom','الاسم الشخصي') }}</span></div>
              <div class="field"><label for="e-nom">الاسم العائلي *</label>
                <input id="e-nom" formControlName="nom" [class.invalid]="em('nom','الاسم العائلي')">
                <span class="error-text">{{ em('nom','الاسم العائلي') }}</span></div>
              <div class="field"><label for="e-email">البريد الإلكتروني *</label>
                <input id="e-email" type="email" dir="ltr" style="text-align:start" formControlName="email" [class.invalid]="em('email','البريد الإلكتروني')">
                <span class="error-text">{{ em('email','البريد الإلكتروني') }}</span></div>
              <div class="field"><label for="e-tel">رقم الهاتف *</label>
                <input id="e-tel" type="tel" dir="ltr" style="text-align:start" formControlName="telephone" [class.invalid]="em('telephone','رقم الهاتف')">
                <span class="error-text">{{ em('telephone','رقم الهاتف') }}</span></div>
              <div class="field"><label for="e-pwd">كلمة المرور *</label>
                <input id="e-pwd" type="password" dir="ltr" style="text-align:start" formControlName="motDePasse" autocomplete="new-password" [class.invalid]="em('motDePasse','كلمة المرور')">
                <span class="hint">8 أحرف على الأقل.</span>
                <span class="error-text">{{ em('motDePasse','كلمة المرور') }}</span></div>
              <div class="field"><label for="e-pwd2">تأكيد كلمة المرور *</label>
                <input id="e-pwd2" type="password" dir="ltr" style="text-align:start" formControlName="confirmation" autocomplete="new-password">
                @if (expert.errors?.['mismatch'] && expert.controls.confirmation.touched) { <span class="error-text">كلمتا المرور غير متطابقتين.</span> }</div>
              <div class="field full"><label for="e-bio">نبذة عن خبرتك *</label>
                <textarea id="e-bio" formControlName="bio" [class.invalid]="em('bio','النبذة')" placeholder="التخصص، الشهادات، سنوات الخبرة…"></textarea>
                <span class="error-text">{{ em('bio','النبذة') }}</span></div>
            </div>
            <button class="btn btn-primary btn-block" [disabled]="loading()">{{ loading() ? 'جارٍ الإرسال…' : 'إرسال طلب التسجيل' }}</button>
          </form>
        }
        <p class="small muted" style="margin-top:1.25rem;text-align:center">لديك حساب؟ <a routerLink="/connexion">سجّل الدخول</a></p>
      </div>
      <div class="art"><blockquote>الخبرة الفلاحية المناسبة، في الوقت المناسب.<cite>AgriLink</cite></blockquote></div>
    </div>
  `,
  styles: [AUTH_STYLES],
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  type = signal<'farmer' | 'expert'>('farmer');
  loading = signal(false);
  error = signal('');
  done = signal('');
  loc = signal<LocalisationValue | null>(null);
  locError = signal('');

  private base = {
    prenom: ['', [Validators.required, Validators.maxLength(80)]],
    nom: ['', [Validators.required, Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    telephone: ['', [Validators.required, Validators.pattern(/^[+0-9 ]{8,15}$/)]],
    motDePasse: ['', [Validators.required, Validators.minLength(8)]],
    confirmation: ['', [Validators.required]],
  };

  farmer = this.fb.nonNullable.group(
    { ...this.base, nomExploitation: ['', Validators.required], superficie: [null as number | null, [Validators.required, Validators.min(0.01)]] },
    { validators: passwordsMatch('motDePasse', 'confirmation') },
  );
  expert = this.fb.nonNullable.group(
    { ...this.base, bio: ['', [Validators.required, Validators.minLength(20)]] },
    { validators: passwordsMatch('motDePasse', 'confirmation') },
  );

  fm(n: string, l: string) { return fieldError(this.farmer.get(n), l); }
  em(n: string, l: string) { return fieldError(this.expert.get(n), l); }

  submitFarmer() {
    this.farmer.markAllAsTouched();
    const l = this.loc();
    this.locError.set(l ? '' : 'يرجى تحديد موقع الاستغلالية.');
    if (this.farmer.invalid || !l) return;
    const v = this.farmer.getRawValue();
    this.loading.set(true); this.error.set('');
    this.auth.inscrireAgriculteur({
      nom: v.nom.trim(), prenom: v.prenom.trim(), email: v.email.trim(), motDePasse: v.motDePasse,
      telephone: v.telephone.trim(), nomExploitation: v.nomExploitation.trim(), superficie: v.superficie,
      modeLocalisation: l.modeLocalisation, region: l.region, province: l.province, commune: l.commune,
      douar: l.douar, latitude: l.latitude, longitude: l.longitude, precisionLocalisation: l.precisionLocalisation,
    }).subscribe({
      next: () => this.router.navigate(['/connexion'], { queryParams: { inscrit: 1 } }),
      error: (e) => { this.loading.set(false); this.error.set(messageErreur(e, { 409: 'هذا البريد الإلكتروني مستخدم مسبقاً.' })); },
    });
  }

  submitExpert() {
    this.expert.markAllAsTouched();
    if (this.expert.invalid) return;
    const v = this.expert.getRawValue();
    this.loading.set(true); this.error.set('');
    this.auth.inscrireExpert({
      nom: v.nom.trim(), prenom: v.prenom.trim(), email: v.email.trim(), motDePasse: v.motDePasse,
      telephone: v.telephone.trim(), bio: v.bio.trim(),
    }).subscribe({
      next: () => { this.loading.set(false); this.done.set('تم إرسال طلب تسجيلك. سيتم إشعارك بعد مصادقة الإدارة على حسابك.'); },
      error: (e) => { this.loading.set(false); this.error.set(messageErreur(e, { 409: 'هذا البريد الإلكتروني مستخدم مسبقاً.' })); },
    });
  }
}
