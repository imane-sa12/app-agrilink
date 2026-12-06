import { Pipe, PipeTransform } from '@angular/core';

/**
 * Les notifications sont enregistrées en français par le Backend (champ `message`).
 * L'interface étant en arabe, on traduit à l'affichage : l'ancien historique est donc
 * traduit aussi, sans toucher au Backend. Les textes saisis par un humain (motif de
 * refus, titre d'un article) restent tels quels. Message inconnu → texte brut (repli).
 */

const RAISONS: [string, string][] = [
  ['spécialité non déterminée', 'لم يتم تحديد التخصص'],
  ['aucun expert disponible', 'لا يوجد خبير متاح'],
  ['aucun autre expert disponible', 'لا يوجد خبير آخر متاح'],
  ["erreur technique lors de l'orientation", 'خطأ تقني أثناء التوجيه'],
];

function raison(fr: string): string {
  return RAISONS.find(([k]) => k === fr)?.[1] ?? fr;
}

const avecMotif = (m?: string) => (m ? ` ${m}` : '');

const REGLES: [RegExp, (g: string[]) => string][] = [
  [/^Votre demande de consultation a été créée avec succès\.?$/,
    () => 'تم إنشاء طلب الاستشارة الخاص بك بنجاح.'],
  [/^Un expert a pris en charge votre demande #(\d+)\.?$/,
    (g) => `تكفّل خبير بطلبك رقم ${g[1]}.`],
  [/^L'affectation de la demande #(\d+) a expiré faute de réponse\.?$/,
    (g) => `انتهت مهلة إسناد الطلب رقم ${g[1]} لعدم الرد.`],
  [/^Nouvelle demande à confirmer : (.+) - (.+) \(demande #(\d+)\)\.?$/,
    (g) => `طلب جديد بانتظار تأكيدك: ${g[1]} - ${g[2]} (الطلب رقم ${g[3]}).`],
  [/^L'expert demande une information complémentaire pour votre demande #(\d+)\.?$/,
    (g) => `يطلب الخبير معلومة إضافية بخصوص طلبك رقم ${g[1]}.`],
  [/^L'agriculteur a répondu sur la demande #(\d+)\.?$/,
    (g) => `ردّ الفلاح على الطلب رقم ${g[1]}.`],
  [/^Une recommandation est disponible pour votre demande #(\d+)\.?$/,
    (g) => `توجد توصية متاحة بخصوص طلبك رقم ${g[1]}.`],
  [/^L'agriculteur accepte le partage de sa demande #(\d+) dans la bibliothèque\.?$/,
    (g) => `وافق الفلاح على نشر طلبه رقم ${g[1]} في المكتبة.`],
  [/^Votre contenu « (.+) » a été publié\.?$/,
    (g) => `تم نشر محتواك «${g[1]}».`],
  [/^Votre contenu « (.+) » a été refusé : (.*)$/s,
    (g) => `تم رفض محتواك «${g[1]}»:${avecMotif(g[2])}`],
  [/^Des modifications sont demandées pour « (.+) » : (.*)$/s,
    (g) => `طُلبت تعديلات على «${g[1]}»:${avecMotif(g[2])}`],
  [/^Votre contenu « (.+) » a été archivé(?: : (.*?))?\.?$/s,
    (g) => `تمت أرشفة محتواك «${g[1]}»${g[2] ? ':' + avecMotif(g[2]) : '.'}`],
  [/^Intervention requise : la demande #(\d+) attend un expert \((.+)\)\.?$/,
    (g) => `تدخّل مطلوب: الطلب رقم ${g[1]} ينتظر خبيراً (${raison(g[2])}).`],
  [/^Un contenu attend votre validation : « (.+) » \(#(\d+)\)\.?$/,
    (g) => `محتوى بانتظار مصادقتك: «${g[1]}» (رقم ${g[2]}).`],
];

export function traduireNotification(message: string | null | undefined): string {
  if (!message) return '';
  const texte = message.trim();
  for (const [regle, fabrique] of REGLES) {
    const g = regle.exec(texte);
    if (g) return fabrique(g);
  }
  return message;
}

@Pipe({ name: 'notifMessage' })
export class NotifMessagePipe implements PipeTransform {
  transform(message: string | null | undefined): string {
    return traduireNotification(message);
  }
}
