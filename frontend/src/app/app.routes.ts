import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
//   {
//     path: 'home',
//     loadComponent: () => import('./components/home/home.component').then(m => m.HomeComponent)
//   },
  {
    path: 'login',
    loadComponent: () => import('./components/auth/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./components/auth/register.component').then(m => m.RegisterComponent)
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent)
  },
  {
    path: 'transaction/create',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['SELLER'] },
    loadComponent: () => import('./components/transaction/create-transaction.component').then(m => m.CreateTransactionComponent)
  },
  {
    path: 'transaction/:sectionId',
    canActivate: [authGuard],
    loadComponent: () => import('./components/transaction/transaction-room.component').then(m => m.TransactionRoomComponent)
  },
//{
//     path: 'admin',
//     canActivate: [authGuard, roleGuard],
//     data: { roles: ['ADMIN'] },
//     loadComponent: () => import('./components/admin/admin.component').then(m => m.AdminComponent)
//   },
  { path: '**', redirectTo: '/login' }
];