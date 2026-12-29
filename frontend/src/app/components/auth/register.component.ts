// src/app/pages/auth/register.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card card fade-in">
        <div class="auth-header">
          <div class="auth-icon">🎮</div>
          <h2>สมัครสมาชิก</h2>
          <p>เข้าร่วมตลาดซื้อขาย ID เกมที่ปลอดภัย</p>
        </div>

        @if (error) { <div class="alert alert-error">{{ error }}</div> }
        @if (success) { <div class="alert alert-success">{{ success }}</div> }

        <div class="form-group">
          <label>ชื่อผู้ใช้</label>
          <input type="text" [(ngModel)]="form.username" placeholder="เลือก username" />
        </div>
        <div class="form-group">
          <label>อีเมล</label>
          <input type="email" [(ngModel)]="form.email" placeholder="your@email.com" />
        </div>
        <div class="form-group">
          <label>รหัสผ่าน</label>
          <input type="password" [(ngModel)]="form.password" placeholder="อย่างน้อย 8 ตัวอักษร" />
        </div>
        <div class="form-group">
          <label>ฉันต้องการเป็น</label>
          <div class="role-selector">
            <div class="role-option" [class.selected]="form.role === 'BUYER'" (click)="form.role = 'BUYER'">
              <span class="role-icon">🛒</span>
              <div>
                <div class="role-name">ผู้ซื้อ (BUYER)</div>
                <div class="role-desc">ซื้อ ID เกมจากผู้ขาย</div>
              </div>
            </div>
            <div class="role-option" [class.selected]="form.role === 'SELLER'" (click)="form.role = 'SELLER'">
              <span class="role-icon">💰</span>
              <div>
                <div class="role-name">ผู้ขาย (SELLER)</div>
                <div class="role-desc">ขาย ID เกมของตัวเอง</div>
              </div>
            </div>
          </div>
        </div>

        <button class="btn btn-primary w-full" (click)="register()" [disabled]="loading">
          {{ loading ? 'กำลังสมัคร...' : 'สมัครสมาชิก' }}
        </button>
        <p class="auth-footer">มีบัญชีแล้ว? <a routerLink="/login">เข้าสู่ระบบ</a></p>
      </div>
    </div>
  `,
  styles: [`
    .auth-page { display:flex; justify-content:center; align-items:center; min-height:calc(100vh - 140px); }
    .auth-card { width:100%; max-width:460px; }
    .auth-header { text-align:center; margin-bottom:2rem; }
    .auth-icon { font-size:3rem; margin-bottom:0.5rem; }
    h2 { font-size:1.8rem; font-weight:700; margin-bottom:0.3rem; }
    p { color:var(--text-muted); font-size:0.9rem; }
    .w-full { width:100%; justify-content:center; }
    .role-selector { display:grid; grid-template-columns:1fr 1fr; gap:0.8rem; }
    .role-option {
      display:flex; align-items:center; gap:0.7rem;
      padding:0.8rem; border-radius:10px;
      border:2px solid var(--border);
      cursor:pointer; transition:all 0.2s;
    }
    .role-option:hover { border-color:var(--accent); }
    .role-option.selected { border-color:var(--accent); background:var(--accent-dim); }
    .role-icon { font-size:1.5rem; }
    .role-name { font-weight:600; font-size:0.9rem; }
    .role-desc { color:var(--text-muted); font-size:0.78rem; }
    .auth-footer { text-align:center; margin-top:1.5rem; color:var(--text-muted); font-size:0.9rem; }
    .auth-footer a { color:var(--accent); text-decoration:none; font-weight:600; }
  `]
})
export class RegisterComponent {
  form = { username: '', email: '', password: '', role: 'BUYER' };
  loading = false; error = ''; success = '';

  constructor(private auth: AuthService, private router: Router) {}

  register() {
    if (!this.form.username || !this.form.email || !this.form.password) {
      this.error = 'กรุณากรอกข้อมูลให้ครบ'; return;
    }
    this.loading = true; this.error = '';
    this.auth.register(this.form).subscribe({
      next: () => { this.success = 'สมัครสมาชิกสำเร็จ!'; setTimeout(() => this.router.navigate(['/dashboard']), 1000); },
      error: (e) => { this.error = e.error?.message || 'สมัครสมาชิกไม่สำเร็จ'; this.loading = false; }
    });
  }
}