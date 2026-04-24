import { Routes } from '@angular/router';

import { Dashboard } from './pages/dashboard/dashboard';
import { Incidents } from './pages/incidents/incidents';
import { LoginComponent } from './pages/login/login';
import { MainLayout } from './layout/main-layout/main-layout';
import { AuthGuard } from './guards/auth-guard';

export const routes: Routes = [
  // Public route
  { path: 'login', component: LoginComponent },

  // Protected routes
  {
    path: '',
    component: MainLayout,
    canActivate: [AuthGuard],
    children: [
      { path: 'dashboard', component: Dashboard },
      { path: 'incidents', component: Incidents },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' } // ✅ default child route
    ]
  },

  // Catch all unknown routes
  { path: '**', redirectTo: 'login', pathMatch: 'full' } // ✅ was conflicting empty path
];