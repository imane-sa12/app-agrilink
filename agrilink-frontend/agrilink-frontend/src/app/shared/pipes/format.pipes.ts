import { Pipe, PipeTransform } from '@angular/core';

const LOCALE = 'ar-MA-u-nu-latn'; // chiffres latins, mois en arabe

@Pipe({ name: 'arDate' })
export class ArDatePipe implements PipeTransform {
  transform(v: string | Date | null | undefined, mode: 'date' | 'datetime' = 'date'): string {
    if (!v) return '—';
    const d = typeof v === 'string' ? new Date(v) : v;
    if (isNaN(d.getTime())) return '—';
    const opts: Intl.DateTimeFormatOptions =
      mode === 'date'
        ? { day: 'numeric', month: 'long', year: 'numeric' }
        : { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Intl.DateTimeFormat(LOCALE, opts).format(d);
  }
}

@Pipe({ name: 'fileSize' })
export class FileSizePipe implements PipeTransform {
  transform(bytes: number | null | undefined): string {
    if (bytes == null) return '—';
    if (bytes < 1024) return `${bytes} بايت`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} كيلوبايت`;
    return `${(bytes / 1024 / 1024).toFixed(1)} ميغابايت`;
  }
}

/** Référence lisible d'une demande : AGR-2026-0012 (dérivée de l'identifiant et de la date de création). */
@Pipe({ name: 'refDemande' })
export class RefDemandePipe implements PipeTransform {
  transform(d: { idDemande: number; dateCreation: string }): string {
    const y = new Date(d.dateCreation).getFullYear();
    return `AGR-${isNaN(y) ? '----' : y}-${String(d.idDemande).padStart(4, '0')}`;
  }
}
