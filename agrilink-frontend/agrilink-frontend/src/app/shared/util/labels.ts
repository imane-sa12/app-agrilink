import { StatutDemande } from '../../core/models/demande.model';
import { TypeNotification } from '../../core/models/misc.model';
import { DecisionAffectation } from '../../core/models/diagnostic.model';
import { StatutContenu, TypeContenu } from '../../core/models/library.model';

export type Tone = 'neutral' | 'info' | 'warn' | 'success' | 'danger' | 'progress';

export const STATUT_LABELS: Record<StatutDemande, { label: string; tone: Tone }> = {
  SUBMITTED: { label: 'تم الإرسال', tone: 'info' },
  EN_ATTENTE_D_ATTRIBUTION: { label: 'في انتظار الإسناد', tone: 'warn' },
  EN_ATTENTE_CONFIRMATION: { label: 'في انتظار تأكيد الخبير', tone: 'warn' },
  ASSIGNED: { label: 'تم إسنادها لخبير', tone: 'info' },
  IN_ANALYSIS: { label: 'قيد التحليل', tone: 'progress' },
  WAITING_FOR_FARMER: { label: 'بانتظار ردّ الفلاح', tone: 'warn' },
  ADVICE_PROVIDED: { label: 'تم تقديم التوصية', tone: 'success' },
  CLOSED: { label: 'مغلقة', tone: 'neutral' },
  CANCELLED: { label: 'ملغاة', tone: 'danger' },
};

export const STATUTS_EN_COURS: StatutDemande[] = [
  'SUBMITTED', 'EN_ATTENTE_D_ATTRIBUTION', 'EN_ATTENTE_CONFIRMATION',
  'ASSIGNED', 'IN_ANALYSIS', 'WAITING_FOR_FARMER', 'ADVICE_PROVIDED',
];

export const NOTIF_LABELS: Record<TypeNotification, string> = {
  AFFECTATION: 'إسناد',
  REFUS: 'رفض',
  RECOMMANDATION: 'توصية',
  VALIDATION: 'تأكيد',
  CLOTURE: 'إغلاق',
  DEMANDE_INFO: 'طلب معلومات',
};

export const COMPTE_LABELS: Record<string, { label: string; tone: Tone }> = {
  ACTIF: { label: 'نشط', tone: 'success' },
  INACTIF: { label: 'معطّل', tone: 'neutral' },
  EN_ATTENTE_VALIDATION: { label: 'بانتظار المصادقة', tone: 'warn' },
  SUSPENDU: { label: 'موقوف', tone: 'danger' },
  EN_ATTENTE: { label: 'بانتظار المصادقة', tone: 'warn' },
  VALIDE: { label: 'مصادَق عليه', tone: 'success' },
  REFUSE: { label: 'مرفوض', tone: 'danger' },
};

export const CULTURES = [
  'الزيتون', 'القمح', 'الشعير', 'الطماطم', 'البطاطس', 'الحوامض (الحمضيات)',
  'اللوز', 'الأركان', 'النخيل', 'الكروم (العنب)', 'الذرة', 'الخضروات الأخرى', 'أخرى',
];

export const TYPES_PROBLEME = [
  'أمراض فطرية', 'آفات وحشرات', 'نقص العناصر الغذائية', 'مشكل في الري',
  'إجهاد مائي أو حراري', 'مشكل في التربة', 'أعشاب ضارة', 'أخرى',
];

export const STADES_CROISSANCE = [
  'الإنبات', 'النمو الخضري', 'الإزهار', 'العقد وتكوّن الثمار', 'النضج', 'ما بعد الحصاد',
];

export const REGIONS_MAROC = [
  'طنجة - تطوان - الحسيمة', 'الشرق', 'فاس - مكناس', 'الرباط - سلا - القنيطرة',
  'بني ملال - خنيفرة', 'الدار البيضاء - سطات', 'مراكش - آسفي', 'درعة - تافيلالت',
  'سوس - ماسة', 'كلميم - واد نون', 'العيون - الساقية الحمراء', 'الداخلة - وادي الذهب',
];


export const DECISION_LABELS: Record<DecisionAffectation, { label: string; tone: Tone }> = {
  EN_ATTENTE: { label: 'بانتظار ردّ الخبير', tone: 'warn' },
  CONFIRMEE: { label: 'مؤكَّدة', tone: 'success' },
  REFUSEE: { label: 'مرفوضة', tone: 'danger' },
  EXPIREE: { label: 'انتهت المهلة', tone: 'neutral' },
};

export const STATUT_CONTENU_LABELS: Record<StatutContenu, { label: string; tone: Tone }> = {
  DRAFT: { label: 'مسودة', tone: 'neutral' },
  PENDING_REVIEW: { label: 'بانتظار المراجعة', tone: 'warn' },
  PUBLISHED: { label: 'منشور', tone: 'success' },
  REJECTED: { label: 'مرفوض', tone: 'danger' },
  ARCHIVED: { label: 'مؤرشف', tone: 'neutral' },
};

export const TYPE_CONTENU_LABELS: Record<TypeContenu, string> = {
  ARTICLE: 'مقال',
  RECOMMANDATION: 'توصية',
  GUIDE: 'دليل',
  ALERTE: 'تنبيه',
  PROBLEME_RESOLU: 'مشكل محلول',
};

/** Types qu'un expert peut créer (PROBLEME_RESOLU passe par le parcours dédié, RG16). */
export const TYPES_CONTENU_EXPERT: TypeContenu[] = ['ARTICLE', 'RECOMMANDATION', 'GUIDE', 'ALERTE'];
