// src/app/pages/auth/login.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card card fade-in">
        <div class="auth-header">
          <div class="auth-icon">🔐</div>
          <h2>เข้าสู่ระบบ</h2>
          <p>GameID Market - ซื้อขาย ID เกมอย่างปลอดภัย</p>
        </div>

        @if (error) {
          <div class="alert alert-error">{{ error }}</div>
        }

        <div class="form-group">
          <label>ชื่อผู้ใช้</label>
          <input type="text" [(ngModel)]="username" placeholder="กรอก username" />
        </div>
        <div class="form-group">
          <label>รหัสผ่าน</label>
          <input type="password" [(ngModel)]="password" placeholder="กรอกรหัสผ่าน" (keyup.enter)="login()" />
        </div>

        <button class="btn btn-primary w-full" (click)="login()" [disabled]="loading">
          {{ loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ' }}
        </button>

        <p class="auth-footer">ยังไม่มีบัญชี? <a routerLink="/register">สมัครสมาชิก</a></p>
      </div>
    </div>
  `,
  styles: [`
    .auth-page { display: flex; justify-content: center; align-items: center; min-height: calc(100vh - 140px); }
    .auth-card { width: 100%; max-width: 420px; }
    .auth-header { text-align: center; margin-bottom: 2rem; }
    .auth-icon { font-size: 3rem; margin-bottom: 0.5rem; }
    h2 { font-size: 1.8rem; font-weight: 700; margin-bottom: 0.3rem; }
    p { color: var(--text-muted); font-size: 0.9rem; }
    .w-full { width: 100%; justify-content: center; }
    .auth-footer { text-align: center; margin-top: 1.5rem; color: var(--text-muted); font-size: 0.9rem; }
    .auth-footer a { color: var(--accent); text-decoration: none; font-weight: 600; }
  `]
})
export class LoginComponent {
  username = '';
  password = '';
  loading = false;
  error = '';

  constructor(private auth: AuthService, private router: Router) {}

  login() {
    if (!this.username || !this.password) { this.error = 'กรุณากรอกข้อมูลให้ครบ'; return; }
    this.loading = true; this.error = '';
    this.auth.login({ username: this.username, password: this.password }).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => { this.error = e.error?.message || 'เข้าสู่ระบบไม่สำเร็จ'; this.loading = false; }
    });
  }
}