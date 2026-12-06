import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Message de validation en arabe pour un contrôle de formulaire (affiché seulement après interaction). */
export function fieldError(c: AbstractControl | null, label = 'هذا الحقل'): string {
  if (!c || !(c.touched || c.dirty) || !c.errors) return '';
  const e = c.errors;
  if (e['required']) return `${label} إجباري.`;
  if (e['email']) return 'صيغة البريد الإلكتروني غير صحيحة.';
  if (e['minlength']) return `${label} قصير جداً (الحد الأدنى ${e['minlength'].requiredLength} أحرف).`;
  if (e['maxlength']) return `${label} طويل جداً (الحد الأقصى ${e['maxlength'].requiredLength} حرفاً).`;
  if (e['pattern']) return `صيغة ${label} غير صحيحة.`;
  if (e['min']) return `القيمة يجب أن تكون أكبر من ${e['min'].min}.`;
  if (e['mismatch']) return 'كلمتا المرور غير متطابقتين.';
  if (e['dateOrder']) return 'يجب أن يكون التاريخ مساوياً لتاريخ الظهور أو لاحقاً له.';
  if (e['future']) return 'لا يمكن أن يكون التاريخ في المستقبل.';
  return 'قيمة غير صالحة.';
}

export function passwordsMatch(a: string, b: string) {
  return (g: AbstractControl): ValidationErrors | null =>
    g.get(a)?.value === g.get(b)?.value ? null : { mismatch: true };
}

/** yyyy-MM-dd pour aujourd'hui (attribut max des champs date). */
export function today(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
