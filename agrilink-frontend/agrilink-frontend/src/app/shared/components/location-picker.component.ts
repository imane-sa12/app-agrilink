import { Component, ElementRef, OnDestroy, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { ModeLocalisation } from '../../core/models/auth.model';
import { REGIONS_MAROC } from '../util/labels';

export interface LocalisationValue {
  modeLocalisation: ModeLocalisation;
  latitude: number | null;
  longitude: number | null;
  region: string | null;
  province: string | null;
  commune: string | null;
  douar: string | null;
  precisionLocalisation: string | null;
  libelle: string;
}

interface Resultat { display_name: string; lat: string; lon: string; }

/**
 * Sélecteur de localisation à 4 modes (cahier de conception, §6) :
 * GPS, carte, recherche d'un lieu, saisie manuelle (avec coordonnées approximatives par géocodage).
 * Le géocodage utilise Nominatim (OpenStreetMap) directement depuis le navigateur.
 */
@Component({
  selector: 'app-location-picker',
  imports: [FormsModule],
  template: `
    <div class="chips" role="tablist" aria-label="طريقة تحديد الموقع">
      @for (m of modes; track m.id) {
        <button type="button" class="chip" role="tab" [class.active]="mode() === m.id" (click)="setMode(m.id)">{{ m.label }}</button>
      }
    </div>

    <div style="margin-top:.9rem">
      @if (mode() === 'GPS') {
        <button type="button" class="btn btn-outline" (click)="useGps()" [disabled]="busy()">استخدام موقعي الحالي</button>
      }

      @if (mode() === 'RECHERCHE') {
        <div class="row">
          <input style="flex:1;min-width:200px" [(ngModel)]="query" [ngModelOptions]="{standalone:true}"
                 placeholder="ابحث عن مدينة أو جماعة، مثال: فاس، المغرب" (keydown.enter)="$event.preventDefault(); search()">
          <button type="button" class="btn btn-primary" (click)="search()" [disabled]="busy()">بحث</button>
        </div>
        @if (results().length) {
          <ul style="list-style:none;margin:.6rem 0 0;padding:0;border:1px solid var(--line);border-radius:10px;overflow:hidden">
            @for (r of results(); track r.display_name) {
              <li><button type="button" class="btn btn-outline" style="width:100%;justify-content:flex-start;border:0;border-radius:0;text-align:start"
                          (click)="pick(r)">{{ r.display_name }}</button></li>
            }
          </ul>
        }
      }

      @if (mode() === 'SAISIE_MANUELLE') {
        <div class="form-grid">
          <div class="field"><label>الجهة</label>
            <select [(ngModel)]="manual.region" [ngModelOptions]="{standalone:true}" (ngModelChange)="emitManual()">
              <option [ngValue]="null">اختر الجهة</option>
              @for (r of regions; track r) { <option [value]="r">{{ r }}</option> }
            </select></div>
          <div class="field"><label>الإقليم / العمالة</label>
            <input [(ngModel)]="manual.province" [ngModelOptions]="{standalone:true}" (ngModelChange)="emitManual()"></div>
          <div class="field"><label>الجماعة</label>
            <input [(ngModel)]="manual.commune" [ngModelOptions]="{standalone:true}" (ngModelChange)="emitManual()"></div>
          <div class="field"><label>الدوار</label>
            <input [(ngModel)]="manual.douar" [ngModelOptions]="{standalone:true}" (ngModelChange)="emitManual()"></div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" style="margin-top:.7rem" (click)="approximate()" [disabled]="busy()">
          تحديد إحداثيات تقريبية انطلاقاً من هذه المعطيات (لاسترجاع الطقس)
        </button>
      }

      <div #mapEl [class.hidden]="mode() !== 'CARTE'" style="height:300px;border-radius:12px;border:1px solid var(--line)"></div>
      @if (mode() === 'CARTE') { <p class="small muted" style="margin-top:.4rem">انقر على الخريطة لوضع علامة على موقع الاستغلالية.</p> }
    </div>

    @if (message()) { <div class="alert alert-info small" style="margin-top:.7rem">{{ message() }}</div> }
    @if (error()) { <div class="alert alert-error small" style="margin-top:.7rem" role="alert">{{ error() }}</div> }
  `,
})
export class LocationPickerComponent implements OnDestroy {
  valueChange = output<LocalisationValue | null>();

  readonly modes: { id: ModeLocalisation; label: string }[] = [
    { id: 'GPS', label: 'موقعي الحالي' },
    { id: 'CARTE', label: 'على الخريطة' },
    { id: 'RECHERCHE', label: 'البحث عن مكان' },
    { id: 'SAISIE_MANUELLE', label: 'إدخال يدوي' },
  ];
  readonly regions = REGIONS_MAROC;

  mode = signal<ModeLocalisation>('GPS');
  busy = signal(false);
  message = signal('');
  error = signal('');
  results = signal<Resultat[]>([]);
  query = '';
  manual = { region: null as string | null, province: '', commune: '', douar: '' };

  private mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');
  private map?: L.Map;
  private marker?: L.CircleMarker;

  ngOnDestroy() { this.map?.remove(); }

  setMode(m: ModeLocalisation) {
    this.mode.set(m);
    this.error.set(''); this.message.set('');
    if (m === 'CARTE') setTimeout(() => this.initMap(), 0);
    if (m === 'SAISIE_MANUELLE') this.emitManual();
  }

  useGps() {
    if (!navigator.geolocation) { this.error.set('المتصفح لا يدعم تحديد الموقع.'); return; }
    this.busy.set(true); this.error.set('');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        this.busy.set(false);
        this.emitCoords('GPS', p.coords.latitude, p.coords.longitude, 'دقيق', 'تم تحديد موقعك الحالي.');
      },
      () => { this.busy.set(false); this.error.set('تعذّر الحصول على موقعك. تحقق من إذن الموقع أو اختر طريقة أخرى.'); },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  private initMap() {
    if (!this.map) {
      this.map = L.map(this.mapEl().nativeElement).setView([31.8, -7.1], 5);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18, attribution: '© OpenStreetMap',
      }).addTo(this.map);
      this.map.on('click', (e: L.LeafletMouseEvent) => {
        this.setMarker(e.latlng.lat, e.latlng.lng);
        this.emitCoords('CARTE', e.latlng.lat, e.latlng.lng, 'دقيق', 'تم تحديد الموقع على الخريطة.');
      });
    }
    this.map.invalidateSize();
  }

  private setMarker(lat: number, lng: number) {
    if (!this.map) return;
    if (this.marker) this.marker.setLatLng([lat, lng]);
    else this.marker = L.circleMarker([lat, lng], { radius: 9, color: '#1f5c3f', fillColor: '#1f5c3f', fillOpacity: .8 }).addTo(this.map);
  }

  async search() {
    const q = this.query.trim();
    if (!q) return;
    this.busy.set(true); this.error.set(''); this.results.set([]);
    try {
      this.results.set(await this.geocode(q, 5));
      if (!this.results().length) this.error.set('لم يتم العثور على أي نتيجة.');
    } catch { this.error.set('خدمة البحث عن الأماكن غير متاحة حالياً.'); }
    this.busy.set(false);
  }

  pick(r: Resultat) {
    this.results.set([]);
    this.emitCoords('RECHERCHE', +r.lat, +r.lon, 'تقريبي', `تم اختيار: ${r.display_name}`, r.display_name);
  }

  async approximate() {
    const q = [this.manual.douar, this.manual.commune, this.manual.province, this.manual.region, 'المغرب']
      .filter((x) => x && String(x).trim()).join('، ');
    if (!this.manual.commune && !this.manual.province) { this.error.set('أدخل الجماعة أو الإقليم أولاً.'); return; }
    this.busy.set(true); this.error.set('');
    try {
      const r = (await this.geocode(q, 1))[0];
      if (!r) { this.error.set('تعذّر تحديد إحداثيات لهذا العنوان.'); }
      else this.emitManual(+r.lat, +r.lon, 'تم تحديد إحداثيات تقريبية؛ سيُخبَر الخبير بأن الموقع تقريبي.');
    } catch { this.error.set('خدمة تحديد الإحداثيات غير متاحة حالياً.'); }
    this.busy.set(false);
  }

  emitManual(lat: number | null = null, lng: number | null = null, msg = '') {
    if (msg) this.message.set(msg);
    this.valueChange.emit({
      modeLocalisation: 'SAISIE_MANUELLE', latitude: lat, longitude: lng,
      region: this.manual.region, province: this.manual.province || null,
      commune: this.manual.commune || null, douar: this.manual.douar || null,
      precisionLocalisation: lat != null ? 'تقريبي' : 'غير متوفر',
      libelle: [this.manual.douar, this.manual.commune, this.manual.province, this.manual.region].filter(Boolean).join('، '),
    });
  }

  private emitCoords(mode: ModeLocalisation, lat: number, lng: number, precision: string, msg: string, libelle?: string) {
    this.message.set(msg);
    this.valueChange.emit({
      modeLocalisation: mode, latitude: +lat.toFixed(6), longitude: +lng.toFixed(6),
      region: null, province: null, commune: null, douar: null, precisionLocalisation: precision,
      libelle: libelle ?? `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    });
  }

  private async geocode(q: string, limit: number): Promise<Resultat[]> {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=${limit}&countrycodes=ma&accept-language=ar&q=${encodeURIComponent(q)}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error('geocode');
    return r.json();
  }
}
