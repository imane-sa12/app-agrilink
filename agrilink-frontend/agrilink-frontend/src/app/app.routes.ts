import { Routes } from '@angular/router';
import { guestGuard, roleGuard } from './core/guards/auth.guards';
import { DashboardLayoutComponent } from './layouts/dashboard-layout/dashboard-layout.component';
import { PublicLayoutComponent } from './layouts/public-layout/public-layout.component';
import { NotificationsComponent } from './shared/components/notifications.component';
import { RouteUnavailableComponent } from './shared/components/route-unavailable.component';
import { LoginComponent } from './features/auth/login.component';
import { RegisterComponent } from './features/auth/register.component';
import { HomeComponent } from './features/public/home.component';
import { ArticleDetailComponent, LibraryComponent } from './features/public/library.component';
import { FarmerDashboardComponent } from './features/farmer/farmer-dashboard.component';
import { NewRequestComponent } from './features/farmer/new-request.component';
import { RequestsListComponent } from './features/farmer/requests-list.component';
import { RequestDetailComponent } from './features/farmer/request-detail.component';
import { FarmerFarmComponent, FarmerProfileComponent, FarmerRecommendationsComponent } from './features/farmer/farmer-misc.component';
import { ExpertDashboardComponent, ExpertProfileComponent } from './features/expert/expert.components';
import { ExpertRequestsComponent } from './features/expert/expert-requests.component';
import { ExpertDossierComponent } from './features/expert/expert-dossier.component';
import { ExpertPublicationsComponent } from './features/expert/expert-publications.component';
import { AdminDemandeDetailComponent, AdminDemandesComponent } from './features/admin/admin-demandes.component';
import { AdminCategoriesComponent, AdminModerationComponent } from './features/admin/admin-moderation.component';
import { AdminDashboardComponent, AdminExpertsComponent, AdminUsersComponent } from './features/admin/admin.components';
import { AdminAgriculteursComponent } from './features/admin/admin-agriculteurs.component';

const unavailable = (path: string, data: Record<string, unknown>) => ({
  path, component: RouteUnavailableComponent, data,
});

export const routes: Routes = [
  // ---------- Espace public ----------
  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      { path: '', component: HomeComponent, title: 'AgriLink — الاستشارة الفلاحية' },
      { path: 'bibliotheque', component: LibraryComponent, title: 'المكتبة الفلاحية' },
      { path: 'bibliotheque/:id', component: ArticleDetailComponent, title: 'تفاصيل المنشور' },
    ],
  },
  { path: 'connexion', component: LoginComponent, canActivate: [guestGuard], title: 'تسجيل الدخول' },
  { path: 'inscription', component: RegisterComponent, canActivate: [guestGuard], title: 'إنشاء حساب' },

  // ---------- Espace agriculteur ----------
  {
    path: 'agriculteur',
    component: DashboardLayoutComponent,
    canActivate: [roleGuard],
    data: { role: 'AGRICULTEUR' },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'tableau-de-bord' },
      { path: 'tableau-de-bord', component: FarmerDashboardComponent, title: 'لوحة التحكم' },
      { path: 'exploitation', component: FarmerFarmComponent, title: 'استغلاليتي' },
      { path: 'nouvelle-demande', component: NewRequestComponent, title: 'طلب جديد' },
      { path: 'demandes', component: RequestsListComponent, title: 'طلباتي' },
      { path: 'demandes/:id', component: RequestDetailComponent, title: 'تفاصيل الطلب' },
      { path: 'recommandations', component: FarmerRecommendationsComponent, title: 'توصياتي' },
      { path: 'bibliotheque', component: LibraryComponent, data: { embedded: true }, title: 'المكتبة الفلاحية' },
      { path: 'notifications', component: NotificationsComponent, title: 'الإشعارات' },
      { path: 'profil', component: FarmerProfileComponent, title: 'ملفي الشخصي' },
    ],
  },

  // ---------- Espace expert ----------
  {
    path: 'expert',
    component: DashboardLayoutComponent,
    canActivate: [roleGuard],
    data: { role: 'EXPERT' },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'tableau-de-bord' },
      { path: 'tableau-de-bord', component: ExpertDashboardComponent, title: 'لوحة التحكم' },
      { path: 'demandes', component: ExpertRequestsComponent, title: 'الطلبات المسندة إليّ' },
      { path: 'demandes/:id', component: ExpertDossierComponent, title: 'ملف التشخيص' },
      { path: 'publications', component: ExpertPublicationsComponent, title: 'منشوراتي' },
      // Anciennes entrées de menu : le dossier, les échanges et les recommandations sont dans la page d'une demande.
      { path: 'dossiers', redirectTo: 'demandes', pathMatch: 'full' },
      { path: 'echanges', redirectTo: 'demandes', pathMatch: 'full' },
      { path: 'recommandations', redirectTo: 'demandes', pathMatch: 'full' },
      { path: 'notifications', component: NotificationsComponent, title: 'الإشعارات' },
      { path: 'profil', component: ExpertProfileComponent, title: 'ملفي الشخصي' },
    ],
  },

  // ---------- Espace administrateur ----------
  {
    path: 'admin',
    component: DashboardLayoutComponent,
    canActivate: [roleGuard],
    data: { role: 'ADMIN' },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'tableau-de-bord' },
      { path: 'tableau-de-bord', component: AdminDashboardComponent, title: 'لوحة التحكم' },
      { path: 'utilisateurs', component: AdminUsersComponent, title: 'المستخدمون' },
      {
        path: 'agriculteurs',
        component: AdminAgriculteursComponent,
        title: 'الفلاحون',
      },
      { path: 'experts', component: AdminExpertsComponent, title: 'الخبراء' },
      { path: 'demandes', component: AdminDemandesComponent, title: 'الطلبات' },
      { path: 'demandes/:id', component: AdminDemandeDetailComponent, title: 'تفاصيل الطلب' },
      { path: 'bibliotheque', component: LibraryComponent, data: { embedded: true }, title: 'المكتبة' },
      { path: 'validation', component: AdminModerationComponent, title: 'مراجعة المنشورات' },
      { path: 'categories', component: AdminCategoriesComponent, title: 'التصنيفات' },
      { path: 'notifications', component: NotificationsComponent, title: 'الإشعارات' },
    ],
  },

  { path: '**', redirectTo: '' },
];
