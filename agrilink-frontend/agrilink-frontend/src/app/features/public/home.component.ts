import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { IconComponent } from '../../shared/components/icon.component';
import { LibraryService } from '../../core/services/library.service';
import { ContenuResume } from '../../core/models/library.model';
import { ArDatePipe } from '../../shared/pipes/format.pipes';
import { UI } from '../../shared/components/ui.components';

@Component({
  selector: 'app-home',
  imports: [RouterLink, IconComponent, ArDatePipe, ...UI],
  template: `
    <section class="hero" id="top">
      <div class="wrap hero-grid">
        <div>
          <span class="tag">الخبرة الفلاحية في متناول كل فلاح</span>
          <h1>ازرع بشكل أفضل. <br />قرّر بثقة.</h1>
          <p class="lead">
            صِف مشكلتك، شارك صورك، وتوصّل بتوصيات خبير فلاحي مناسب لوضعية استغلاليتك.
          </p>
          <div class="row" style="margin-top:1.5rem">
            <a
              class="btn btn-primary"
              [routerLink]="
                auth.isAuthenticated() ? '/agriculteur/nouvelle-demande' : '/inscription'
              "
              >اطلب استشارة</a
            >
            <a class="btn btn-outline" routerLink="/bibliotheque">استكشف المكتبة</a>
          </div>
          <div class="row small muted" style="margin-top:1.5rem;gap:1.25rem">
            <span><app-icon name="check" [size]="14" /> خبراء مصادَق عليهم</span>
            <span><app-icon name="check" [size]="14" /> بيانات محمية</span>
          </div>
        </div>
        <div class="visual" aria-hidden="true"></div>
      </div>
    </section>

    <section class="band" id="services">
      <div class="wrap">
        <div class="head">
          <h2>من حقلك إلى القرار الصائب</h2>
          <p class="muted">
            AgriLink تجمع طلباتك ومراسلاتك وصورك ونصائح الخبراء في فضاء واحد بسيط وسهل.
          </p>
        </div>
        <div class="grid grid-3">
          <article class="card">
            <span class="ic"><app-icon name="file" [size]="20" /></span>
            <h3>طلب استشارة موجَّه</h3>
            <p class="muted">الزراعة، الأعراض، الصور والموقع: ملفك يكون كاملاً ومنظماً.</p>
          </article>
          <article class="card">
            <span class="ic"><app-icon name="user" [size]="20" /></span>
            <h3>الخبير المناسب</h3>
            <p class="muted">
              يبحث النظام تلقائياً عن خبير حسب تخصصه وتوفره وحجم عمله، دون أن تختاره بنفسك.
            </p>
          </article>
          <article class="card">
            <span class="ic"><app-icon name="book" [size]="20" /></span>
            <h3>معرفة مشتركة</h3>
            <p class="muted">
              مقالات وإرشادات ومشاكل تم حلها، تمت مراجعتها وتُنشر لفائدة كل الفلاحين.
            </p>
          </article>
        </div>
      </div>
    </section>

    <section class="dark" id="fonctionnement">
      <div class="wrap">
        <h2>خبرة بشرية، في الوقت المناسب.</h2>
        <ol class="steps">
          <li><strong>صِف</strong><span>أدخل الزراعة والأعراض المُلاحَظة.</span></li>
          <li><strong>وثّق</strong><span>أضف صوراً وحدّد موقع استغلاليتك.</span></li>
          <li><strong>تبادل</strong><span>خبير يقبل طلبك ويحلله ويطرح عليك أسئلته.</span></li>
          <li><strong>تصرّف</strong><span>توصّل بتشخيص وتوصيات واضحة.</span></li>
        </ol>
        <p class="small" style="margin-top:1.5rem;opacity:.8">
          التشخيص والتوصيات من مسؤولية الخبير؛ لا يُجري النظام أي تشخيص آلي.
        </p>
      </div>
    </section>

    <section class="band" id="library">
      <div class="wrap">
        <div class="head row-between" style="margin-bottom: 2rem;">
          <div>
            <span
              class="tag"
              style="background: transparent; border: none; color: var(--muted); padding: 0;"
              >المكتبة الفلاحية</span
            >
            <h2
              style="font-size: 2.5rem; margin-top: .5rem; line-height: 1.2; color: var(--forest);"
            >
              نصائح مبنية على الميدان
            </h2>
          </div>
          <a class="btn-explore" routerLink="/bibliotheque">
            <span>استكشف الكل</span>
            <span class="icon-wrapper">
              <app-icon name="arrow-left" [size]="16" />
            </span>
          </a>
        </div>
        @if (loadingArticles()) {
          <app-loading />
        } @else if (!articles().length) {
          <div class="card" style="text-align:center; padding: 2rem; width: 100%;">
            <p class="muted">لم يتم نشر أي مقال بعد.</p>
            <a routerLink="/bibliotheque" class="btn btn-primary btn-sm" style="margin-top:1rem"
              >تصفح المكتبة</a
            >
          </div>
        } @else {
          <div class="grid grid-3">
            @for (art of articles(); track art.idContenu; let i = $index) {
              <a [routerLink]="['/bibliotheque', art.idContenu]" class="lib-card">
                <div
                  class="card-top"
                  [class.color-0]="i % 3 === 0"
                  [class.color-1]="i % 3 === 1"
                  [class.color-2]="i % 3 === 2"
                >
                  <span class="pill">{{ art.categorie || 'عام' }}</span>
                  <span class="number">{{ (i + 1).toString().padStart(2, '0') }}</span>
                </div>
                <div class="card-body">
                  <span class="meta"
                    >{{ art.dateCreation | arDate }}</span
                  >
                  <h3>{{ art.titre }}</h3>
                  <p class="author">بواسطة {{ art.auteurNom || 'فريق AgriLink' }}</p>
                </div>
              </a>
            }
          </div>
        }
      </div>
    </section>
  `,
  styles: [
    `
      .wrap {
        max-width: 1180px;
        margin: 0 auto;
        padding: 0 1.25rem;
      }
      .hero {
        background: var(--cream);
        padding: 4rem 0 4.5rem;
      }
      .hero-grid {
        display: grid;
        grid-template-columns: 1.1fr 1fr;
        gap: 3rem;
        align-items: center;
      }
      .tag {
        display: inline-block;
        background: #fff;
        border: 1px solid var(--line);
        border-radius: 999px;
        padding: 0.2rem 0.9rem;
        font-size: 0.82rem;
        margin-bottom: 1rem;
        color: var(--forest);
      }
      .hero h1 {
        font-size: clamp(2.4rem, 6vw, 4rem);
        line-height: 1.25;
      }
      .lead {
        margin-top: 1rem;
        color: var(--muted);
        max-width: 46ch;
        font-size: 1.05rem;
      }
      .visual {
        position: relative;
        height: 340px;
        border-radius: 28px;
        background-image: url('/assets/accueil.png');
        background-size: cover;
        background-position: center;
        background-repeat: no-repeat;
        overflow: hidden;
        box-shadow: var(--shadow);
      }
      .rows {
        position: absolute;
        inset: 0;
        background: repeating-linear-gradient(
          100deg,
          rgba(255, 255, 255, 0.09) 0 3px,
          transparent 3px 34px
        );
      }
      .float {
        position: absolute;
        bottom: 1rem;
        inset-inline-start: 1rem;
        display: flex;
        gap: 0.7rem;
        align-items: center;
        background: #fff;
        border-radius: 12px;
        padding: 0.7rem 1rem;
        box-shadow: var(--shadow);
        color: var(--forest);
        font-size: 0.85rem;
      }

      .band {
        padding: 3.5rem 0;
        background: var(--mint);
      }
      .band .head {
        max-width: 560px;
        margin-bottom: 1.75rem;
      }

      .card {
        background: #fff;
        border-radius: 16px;
        padding: 1.5rem;
        border: 1px solid transparent;
        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.03);
        transition: all 0.3s ease;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
      }
      .card:hover {
        transform: translateY(-6px);
        box-shadow: 0 12px 25px rgba(35, 77, 59, 0.08);
        border-color: #d1e7d5;
      }
      .ic {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: var(--mint-2);
        color: var(--primary);
        display: inline-grid;
        place-items: center;
        margin-bottom: 1rem;
        transition: all 0.3s ease;
      }
      .card:hover .ic {
        background: var(--primary);
        color: #fff;
        transform: scale(1.05) rotate(-5deg);
      }
      .card h3 {
        font-size: 1.15rem;
        margin-bottom: 0.5rem;
        color: var(--forest);
      }
      .card p {
        margin: 0;
        line-height: 1.6;
        font-size: 0.92rem;
      }

      /* --- TAHSSIN DIAl SECTION DARK (L'ETAPES) --- */
      .dark {
        background: var(--forest);
        color: #dbe8de;
        padding: 4.5rem 0; /* Zidna chwiya l'espace lfo9 w lta7t */
      }
      .dark h2 {
        color: #fff;
        margin-bottom: 2.5rem; /* Zidna l'espace bin l'titre w l'etapes */
        font-size: 2rem;
      }

      .steps {
        list-style: none;
        counter-reset: s;
        padding: 0;
        margin: 0;
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 2rem; /* Zidna l'espace bin l'etapes */
      }

      .steps li {
        counter-increment: s;
        border-top: 2px solid rgba(255, 255, 255, 0.15); /* L'khat wlla chwiya atkhal w b'an */
        padding-top: 1.5rem; /* L'espace bin l'khat w l'ktaba */
        display: flex;
        flex-direction: column;
        align-items: flex-start; /* L'ktaba w l'ra9m ybdaou mn l'fsqi */
        gap: 0.6rem;
        transition: all 0.3s ease;
        position: relative;
      }

      /* Animation khfifa fach tdiwz 3la kol etape */
      .steps li:hover {
        border-top-color: #e2b676; /* L'khat ywlli dhabi */
        transform: translateY(-3px);
      }

      .steps li::before {
        content: '0' counter(s); /* Zidna 0 bach yban 01, 02... */
        color: #e2b676;
        font-family: var(--font-display);
        font-size: 2rem;
        font-weight: bold;
        line-height: 1;
        display: inline-block;
        transition: transform 0.3s ease;
      }

      .steps li:hover::before {
        transform: scale(1.1); /* L'ra9m ykbar chwiya */
      }

      .steps strong {
        color: #fff;
        font-size: 1.2rem;
        margin-top: 0.5rem;
      }

      .steps span {
        font-size: 0.95rem;
        line-height: 1.6;
        opacity: 0.85; /* L'ktaba tban chwiya khfifa */
        max-width: 90%; /* Bach l'ktaba ma t3diich l'hed */
      }

      @media (max-width: 900px) {
        .hero-grid {
          grid-template-columns: 1fr;
        }
        .visual {
          height: 220px;
        }
        .steps {
          grid-template-columns: repeat(2, 1fr);
        }
      }
      @media (max-width: 520px) {
        .steps {
          grid-template-columns: 1fr;
        }
        .steps li {
          border-top: none;
          border-right: 2px solid rgba(255, 255, 255, 0.15);
          padding-right: 1rem;
          padding-top: 0;
        } /* F mobile nbadlou l'khat l'jnab */
      }

      .head.row-between {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        margin-bottom: 2rem;
        gap: 1rem;
        flex-wrap: wrap;
      }
      .head h2 {
        margin: 0;
        color: var(--forest);
      }

      .lib-card {
        display: flex;
        flex-direction: column;
        background: #fff;
        border-radius: 20px;
        overflow: hidden;
        text-decoration: none;
        color: inherit;
        border: 1px solid #eef2ef;
        transition:
          transform 0.3s ease,
          box-shadow 0.3s ease;
      }
      .lib-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.06);
      }

      .card-top {
        position: relative;
        height: 180px;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        padding: 1.25rem;
      }
      .card-top::before {
        content: '';
        position: absolute;
        inset: 0;
        background-image: radial-gradient(circle, rgba(255, 255, 255, 0.4) 1px, transparent 1px);
        background-size: 20px 20px;
        opacity: 0.5;
      }
      .card-top.color-0 {
        background: #e6ede6;
      } /* Akhdar khfif */
      .card-top.color-1 {
        background: #e0e9eb;
      } /* Zre9 khfif */
      .card-top.color-2 {
        background: #efe8db;
      } /* Beige khfif */

      .pill {
        background: #fff;
        color: var(--forest);
        font-size: 0.75rem;
        font-weight: 600;
        padding: 0.4rem 1rem;
        border-radius: 99px;
        position: relative;
        z-index: 1;
        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
      }

      .number {
        position: absolute;
        bottom: -15px;
        right: 1rem;
        font-family: var(--font-display);
        font-size: 5rem;
        font-weight: bold;
        color: rgba(0, 0, 0, 0.04);
        line-height: 1;
        z-index: 1;
        pointer-events: none;
      }
      .card-body {
        padding: 1.25rem;
        display: flex;
        flex-direction: column;
        flex: 1;
      }
      .meta {
        font-size: 0.75rem;
        color: var(--muted);
        margin-bottom: 0.5rem;
      }
      .card-body h3 {
        font-size: 1.1rem;
        line-height: 1.4;
        color: var(--forest);
        margin-bottom: 1rem;
        flex: 1;
        font-weight: 600;
      }
      .author {
        font-size: 0.85rem;
        color: var(--muted);
        margin-top: auto;
      }

      .btn-explore {
        display: inline-flex;
        align-items: center;
        gap: 0.75rem;
        background: transparent;
        color: var(--forest);
        font-weight: 600;
        font-size: 0.95rem;
        text-decoration: none;
        padding: 0.5rem 0;
        transition: all 0.3s ease;
      }

      .icon-wrapper {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: var(--mint-2);
        color: var(--primary);
        transition: all 0.3s ease;
      }

      .btn-explore:hover {
        color: var(--primary);
      }

      .btn-explore:hover .icon-wrapper {
        background: var(--primary);
        color: #fff;
        transform: translateX(-4px); /* Kat7arek chwiya l'isar */
      }
    `,
  ],
})
export class HomeComponent {
  auth = inject(AuthService);

  private libSvc = inject(LibraryService);
  articles = signal<ContenuResume[]>([]);
  loadingArticles = signal(true);

  ngOnInit() {
    this.libSvc.lister('', null, '').subscribe({
      next: (data) => { this.articles.set(data.slice(0, 3)); this.loadingArticles.set(false); },
      error: () => this.loadingArticles.set(false),
    });
  }
}
