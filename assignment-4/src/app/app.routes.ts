import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/auth.guard';
import { Login } from './pages/login/login';
import { Shell } from './shared/shell/shell';
import { StudentDashboard } from './pages/student-dashboard/student-dashboard';
import { NewRequestPage } from './pages/new-request/new-request';
import { RequestDetail } from './pages/request-detail/request-detail';
import { AdminDashboard } from './pages/admin-dashboard/admin-dashboard';
import { AdminRequests } from './pages/admin-requests/admin-requests';

export const routes: Routes = [
  { path: 'login', component: Login, canActivate: [guestGuard] },
  {
    path: '',
    component: Shell, // layout with the top bar
    canActivate: [authGuard],
    children: [
      // Student pages
      { path: 'dashboard', component: StudentDashboard, canActivate: [roleGuard], data: { role: 'student' } },
      { path: 'requests/new', component: NewRequestPage, canActivate: [roleGuard], data: { role: 'student' } },
      // Admin pages
      { path: 'admin', component: AdminDashboard, canActivate: [roleGuard], data: { role: 'admin' } },
      { path: 'admin/requests', component: AdminRequests, canActivate: [roleGuard], data: { role: 'admin' } },
      // Shared
      { path: 'requests/:id', component: RequestDetail },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: '' },
];
