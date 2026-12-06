import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Categorie, ContenuDetail, ContenuResume, TypeContenu } from '../../core/models/library.model';
import { messageErreur } from '../../core/services/api-error';
import { LibraryService } from '../../core/services/library.service';
import { ArDatePipe } from '../../shared/pipes/format.pipes';
import { UI } from '../../shared/components/ui.components';
import { IconComponent } from '../../shared/components/icon.component';
import { TYPE_CONTENU_LABELS } from '../../shared/util/labels';

@Component({
  selector: 'app-library',
  imports: [FormsModule, RouterLink, ArDatePipe, IconComponent, ...UI],
  template: `
    <div [class.pub]="embedded() === false">
      <section [class.band]="embedded() === false">
        <div [class.wrap]="embedded() === false">
          
          <!-- L'Header  -->
          <div class="head row-between" style="margin-bottom: 2rem;">
            <div>
              <span class="tag" style="background: transparent; border: none; color: var(--muted); padding: 0;">المكتبة الفلاحية</span>
              <h1 style="font-size: clamp(2.5rem, 5vw, 3.5rem); margin-top: .5rem; color: var(--forest); line-height: 1.1;">نصائح مبنية على الميدان</h1>
            </div>
          </div>

          <!-- L'Barre de Recherche -->
          <div class="row" style="margin-bottom:2rem; gap: 1rem; justify-content: flex-start;">
            <div class="search-box" style="flex:1; max-width: 400px; position: relative;">
              <input style="width: 100%; padding: 0.8rem 2.5rem 0.8rem 1rem; border-radius: 99px; border: 1px solid #dce5de;" [(ngModel)]="q" (keydown.enter)="load()" placeholder="ابحث عن مقال..." name="q">
              <span style="position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); color: var(--muted);"><app-icon name="search" [size]="18" /></span>
            </div>
            <button class="btn btn-primary" style="border-radius: 99px; padding: 0 1.5rem;" (click)="load()">بحث</button>
          </div>

          <!-- Les Catégories (API publique) -->
          <div class="chips" style="margin-bottom:1rem; display: flex; gap: 0.5rem; flex-wrap: wrap;">
            <button class="chip" [class.active]="cat() === null" (click)="cat.set(null); load()" style="padding: 0.5rem 1.2rem; border-radius: 99px; border: 1px solid #dce5de; background: transparent; cursor: pointer;">الكل</button>
            @for (c of cats(); track c.idCategorie) {
              <button class="chip" [class.active]="cat() === c.idCategorie" (click)="cat.set(c.idCategorie); load()" style="padding: 0.5rem 1.2rem; border-radius: 99px; border: 1px solid #dce5de; background: transparent; cursor: pointer;">{{ c.libelle }}</button>
            }
          </div>
          <div class="chips" style="margin-bottom:2rem; display: flex; gap: 0.5rem; flex-wrap: wrap;">
            <button class="chip" [class.active]="type() === ''" (click)="type.set(''); load()" style="padding: 0.35rem 1rem; border-radius: 99px; border: 1px solid #dce5de; background: transparent; cursor: pointer;">كل الأنواع</button>
            @for (t of types; track t) {
              <button class="chip" [class.active]="type() === t" (click)="type.set(t); load()" style="padding: 0.35rem 1rem; border-radius: 99px; border: 1px solid #dce5de; background: transparent; cursor: pointer;">{{ typeLabel(t) }}</button>
            }
          </div>

          <!-- Les Articles -->
          @if (loading()) {
            <app-loading />
          } @else if (error()) {
            <app-error [message]="error()" />
          } @else if (!items().length) {
            <app-empty title="لا توجد منشورات" text="لم يتم العثور على محتوى مطابق لبحثك." />
          } @else {
            <div class="grid grid-3">
              @for (c of items(); track c.idContenu; let i = $index) {
                <a [routerLink]="base() + '/' + c.idContenu" class="lib-card">
                  <div class="card-top" [class.color-0]="i % 3 === 0" [class.color-1]="i % 3 === 1" [class.color-2]="i % 3 === 2">
                    <span class="pill">{{ c.categorie || 'عام' }}</span>
                    <span class="number">{{ (i + 1).toString().padStart(2, '0') }}</span>
                  </div>
                  <div class="card-body">
                    <span class="meta">{{ c.dateCreation | arDate }} · {{ typeLabel(c.type) }}</span>
                    <h3>{{ c.titre }}</h3>
                    <p class="excerpt">{{ c.extrait }}</p>
                    <p class="author">بواسطة {{ c.auteurNom || 'فريق AgriLink' }}</p>
                  </div>
                </a>

              }
            </div>
          }
        </div>
      </section>
    </div>
  `,
  styles: [`
    .wrap { max-width: 1180px; margin: 0 auto; padding: 0 1.25rem; }
    .band { padding: 3rem 0 5rem; min-height: 60vh; background: #fcfdfc; }
    
    .head.row-between { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; flex-wrap: wrap; }

    .lib-card { display: flex; flex-direction: column; background: #fff; border-radius: 20px; overflow: hidden; text-decoration: none; color: inherit; border: 1px solid #eef2ef; transition: transform 0.3s ease, box-shadow 0.3s ease; }
    .lib-card:hover { transform: translateY(-5px); box-shadow: 0 12px 30px rgba(0,0,0,0.06); }
    
    .card-top { position: relative; height: 180px; display: flex; align-items: flex-start; justify-content: space-between; padding: 1.25rem; }
    .card-top::before { content: ''; position: absolute; inset: 0; background-image: radial-gradient(circle, rgba(255,255,255,0.4) 1px, transparent 1px); background-size: 20px 20px; opacity: 0.5; }
    .card-top.color-0 { background: #e6ede6; }
    .card-top.color-1 { background: #e0e9eb; }
    .card-top.color-2 { background: #efe8db; }

    .pill { background: #fff; color: var(--forest); font-size: 0.75rem; font-weight: 600; padding: 0.4rem 1rem; border-radius: 99px; position: relative; z-index: 1; box-shadow: 0 2px 5px rgba(0,0,0,0.05); }
    .number { position: absolute; bottom: -15px; right: 1rem; font-family: var(--font-display); font-size: 5rem; font-weight: bold; color: rgba(0,0,0,0.04); line-height: 1; z-index: 1; pointer-events: none; }
    
    .card-body { padding: 1.25rem; display: flex; flex-direction: column; flex: 1; }
    .meta { font-size: 0.75rem; color: var(--muted); margin-bottom: 0.5rem; }
    .card-body h3 { font-size: 1.1rem; line-height: 1.4; color: var(--forest); margin-bottom: 1rem; flex: 1; font-weight: 600; }
    .excerpt { font-size: .85rem; color: var(--muted); line-height: 1.7; margin-bottom: .8rem; }
    .author { font-size: 0.85rem; color: var(--muted); margin-top: auto; }

    .chip { transition: all 0.2s; }
    .chip.active { background: var(--forest) !important; color: #fff !important; border-color: var(--forest) !important; }
  `],
})
export class LibraryComponent implements OnInit {
  private svc = inject(LibraryService);
  embedded = input(false);
  types: TypeContenu[] = ['ARTICLE', 'GUIDE', 'RECOMMANDATION', 'ALERTE', 'PROBLEME_RESOLU'];
  q = '';
  cat = signal<number | null>(null);
  type = signal<TypeContenu | ''>('');
  cats = signal<Categorie[]>([]);
  items = signal<ContenuResume[]>([]);
  loading = signal(false);
  error = signal('');
  base = signal('/bibliotheque');

  typeLabel(t: TypeContenu) { return TYPE_CONTENU_LABELS[t]; }

  ngOnInit() {
    this.svc.categories().subscribe({ next: (c) => this.cats.set(c), error: () => {} });
    this.load();
  }

  load() {
    this.loading.set(true); this.error.set('');
    this.svc.lister(this.q.trim(), this.cat(), this.type()).subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: (e) => { this.error.set(messageErreur(e)); this.loading.set(false); },
    });
  }
}

@Component({
  selector: 'app-article-detail',
  imports: [RouterLink, ArDatePipe, ...UI],
  template: `
    <div style="max-width:780px;margin:0 auto;padding:2.5rem 1.25rem 4rem;min-height:60vh">
      <a routerLink="/bibliotheque" class="small">← العودة إلى المكتبة</a>
      @if (loading()) { <app-loading /> }
      @else if (error()) { <app-error [message]="error()" /> }
      @else if (c(); as a) {
        <article style="margin-top:1rem">
          <span class="badge tone-success">{{ a.categorie || 'عام' }}</span> <span class="badge tone-neutral">{{ typeLabel(a.type) }}</span>
          <h1 style="margin:.6rem 0">{{ a.titre }}</h1>
          <p class="muted small">{{ a.auteurNom }} · {{ a.dateCreation | arDate }}</p>
          <div style="margin-top:1.25rem;white-space:pre-line;line-height:2">{{ a.corps }}</div>
        </article>
      }
    </div>`,
})
export class ArticleDetailComponent implements OnInit {
  private svc = inject(LibraryService);
  id = input.required<string>();
  c = signal<ContenuDetail | null>(null);
  loading = signal(true);
  error = signal('');

  typeLabel(t: TypeContenu) { return TYPE_CONTENU_LABELS[t]; }

  ngOnInit() {
    this.svc.detail(+this.id()).subscribe({
      next: (r) => { this.c.set(r); this.loading.set(false); },
      error: (e) => { this.error.set(messageErreur(e, { 404: 'هذا المحتوى غير متاح.' })); this.loading.set(false); },
    });
  }
}
