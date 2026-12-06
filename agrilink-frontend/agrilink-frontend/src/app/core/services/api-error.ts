import { HttpErrorResponse } from '@angular/common/http';

/** Traductions des messages renvoyés par le Backend (en français) vers l'arabe. */
const MESSAGES_CONNUS: [string, string][] = [
  ['Email ou mot de passe incorrect', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'],
  ["Votre compte n'est pas actif", 'حسابك غير نشط. يرجى التواصل مع الإدارة.'],
  ["n'est pas encore validé", 'حساب الخبير لم تتم المصادقة عليه بعد من طرف الإدارة.'],
  ['adresse email est déjà utilisée', 'هذا البريد الإلكتروني مستخدم مسبقاً.'],
  ['La taille maximale', 'الحجم الأقصى المسموح به للصورة هو 5 ميغابايت.'],
  ["n'est pas une image", 'الملف المرسل ليس صورة JPEG أو PNG أو WEBP صالحة.'],
  ['Veuillez sélectionner une image', 'يرجى اختيار صورة.'],
  ["date d'aggravation", 'يجب أن يكون تاريخ التفاقم مساوياً لتاريخ الظهور أو لاحقاً له.'],
  ['demande précédente doit être clôturée', 'يجب أن يكون الطلب السابق مغلقاً.'],
  ['Demande précédente introuvable', 'الطلب السابق غير موجود.'],
  ['Demande introuvable', 'الطلب غير موجود.'],
  ['Transition de statut interdite', 'هذا الإجراء غير مسموح به في الحالة الحالية للطلب.'],
  ['ne peut pas être annulée', 'لا يمكن إلغاء هذا الطلب في حالته الحالية.'],
  ['Seul un expert validé', 'هذا الإجراء مسموح فقط للخبراء المصادَق عليهم.'],
  ["n'est pas actif", 'هذا الحساب غير نشط.'],
  ["n'est pas désactivé", 'هذا الحساب ليس معطّلاً.'],
  ["n'est pas suspendu", 'هذا الحساب ليس موقوفاً.'],
  ['Accès réservé', 'هذا الإجراء مخصص للمشرف فقط.'],
  ["ne peut démarrer que sur une demande ASSIGNED", 'لا يمكن بدء التحليل إلا على طلب مُسنَد ومؤكَّد.'],
  ["seulement pendant l'analyse", 'هذا الإجراء متاح فقط أثناء مرحلة التحليل.'],
  ["pas de réponse sur cette demande", 'الخبير لا ينتظر أي رد على هذا الطلب حالياً.'],
  ["pas donné son accord", 'لم يوافق الفلاح على نشر هذا المشكل.'],
  ["existe déjà pour cette demande", 'تم إنشاء مشكل محلول لهذا الطلب من قبل.'],
  ["déjà été préparé", 'تم إعداد محتوى انطلاقاً من هذا الطلب، ولا يمكن تغيير القرار.'],
  ["Seul un brouillon", 'لا يمكن تقديم للمراجعة إلا المسودات.'],
  ["ne peut pas être modifié", 'لا يمكن تعديل هذا المحتوى في حالته الحالية.'],
  ["ne vous appartient pas", 'هذا المحتوى لا يخصّك.'],
  ["Aucun expert n'a confirmé", 'لم يؤكد أي خبير هذا الطلب بعد.'],
  ["déjà refusé", 'سبق لهذا الخبير أن رفض هذا الطلب.'],
  ["pas validé ou son compte", 'هذا الخبير غير مصادَق عليه أو حسابه غير نشط.'],
  ["en attente d'attribution peut être affectée", 'لا يمكن الإسناد اليدوي إلا للطلبات في انتظار الإسناد.'],
  ["pas de consentement", 'لا يمكن النشر دون موافقة الفلاح.'],
  ["Aucune décision enregistrée", 'لا يوجد قرار مسجَّل بعد.'],
];

/**
 * Transforme une erreur HTTP en message arabe compréhensible.
 * `surcharges` permet de définir un message précis par code HTTP pour un écran donné.
 */
export function messageErreur(err: unknown, surcharges: Record<number, string> = {}): string {
  if (!(err instanceof HttpErrorResponse)) return 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.';

  if (err.status === 0) return 'تعذّر الاتصال بالخادم. تحقق من اتصالك بالإنترنت أو من تشغيل الخادم.';
  if (surcharges[err.status]) return surcharges[err.status];

  const brut = typeof err.error === 'string' ? err.error : err.error?.message;
  if (typeof brut === 'string') {
    const trouve = MESSAGES_CONNUS.find(([fr]) => brut.includes(fr));
    if (trouve) return trouve[1];
  }

  switch (err.status) {
    case 400: return 'البيانات المدخلة غير صالحة. يرجى مراجعة الحقول.';
    case 401: return 'انتهت الجلسة. يرجى تسجيل الدخول من جديد.';
    case 403: return 'ليست لديك صلاحية للقيام بهذا الإجراء.';
    case 404: return 'العنصر المطلوب غير موجود أو أن هذه الخدمة غير متوفرة في الخادم.';
    case 409: return 'لا يمكن تنفيذ العملية في الحالة الحالية.';
    case 413: return 'حجم الملف كبير جداً.';
    default: return err.status >= 500 ? 'خطأ في الخادم. يرجى المحاولة لاحقاً.' : 'تعذّر تنفيذ العملية.';
  }
}
