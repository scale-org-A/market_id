// src/app/app.component.ts
import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  template: `
    <nav class="navbar">
      <div class="container nav-inner">
        <a routerLink="/home" class="nav-brand">
          <span class="brand-icon">🎮</span>
          <span class="brand-text">GameID<span class="brand-accent">Market</span></span>
        </a>

        <div class="nav-links">
          @if (auth.isLoggedIn()) {
            <a routerLink="/dashboard" routerLinkActive="active" class="nav-link">Dashboard</a>
            @if (auth.hasRole('SELLER')) {
              <a routerLink="/transaction/create" routerLinkActive="active" class="nav-link">สร้างการขาย</a>
            }
            @if (auth.hasRole('ADMIN')) {
              <a routerLink="/admin" routerLinkActive="active" class="nav-link nav-admin">Admin</a>
            }
            <div class="nav-user">
              <span class="balance">💰 {{ auth.currentUser()?.balance | number:'1.2-2' }} ฿</span>
              <span class="username">{{ auth.currentUser()?.username }}</span>
              <span class="role-badge role-{{ auth.currentUser()?.role?.toLowerCase() }}">
                {{ auth.currentUser()?.role }}
              </span>
              <button class="btn btn-secondary btn-sm" (click)="auth.logout()">ออกจากระบบ</button>
            </div>
          } @else {
            <a routerLink="/login" routerLinkActive="active" class="nav-link">เข้าสู่ระบบ</a>
            <a routerLink="/register" class="btn btn-primary">สมัครสมาชิก</a>
          }
        </div>
      </div>
    </nav>

    <main class="main-content">
      <router-outlet />
    </main>
  `,
  styles: [`
    .navbar {
      background: rgba(20,23,32,0.95);
      border-bottom: 1px solid var(--border);
      backdrop-filter: blur(12px);
      position: sticky; top: 0; z-index: 100;
      padding: 0.8rem 0;
    }
    .nav-inner { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
    .nav-brand { display: flex; align-items: center; gap: 0.5rem; text-decoration: none; }
    .brand-icon { font-size: 1.5rem; }
    .brand-text { font-size: 1.3rem; font-weight: 700; color: var(--text); }
    .brand-accent { color: var(--accent); }
    .nav-links { display: flex; align-items: center; gap: 1rem; }
    .nav-link { color: var(--text-muted); text-decoration: none; font-weight: 500; transition: color 0.2s; padding: 0.3rem 0; }
    .nav-link:hover, .nav-link.active { color: var(--accent); }
    .nav-admin { color: var(--warning) !important; }
    .nav-user { display: flex; align-items: center; gap: 0.7rem; }
    .balance { font-size: 0.85rem; color: var(--accent); font-weight: 600; }
    .username { font-size: 0.9rem; font-weight: 600; }
    .role-badge { font-size: 0.7rem; padding: 0.15rem 0.5rem; border-radius: 999px; font-weight: 700; }
    .role-buyer { background: rgba(124,92,252,0.2); color: var(--accent2); }
    .role-seller { background: rgba(0,229,160,0.15); color: var(--accent); }
    .role-admin { background: rgba(255,165,2,0.15); color: var(--warning); }
    .btn-sm { padding: 0.35rem 0.8rem; font-size: 0.82rem; }
    .main-content { padding: 2rem 0; }
  `]
})
export class AppComponent {
  constructor(public auth: AuthService) {}
}