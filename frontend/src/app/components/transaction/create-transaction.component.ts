// src/app/pages/transaction/create-transaction.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TransactionService } from '../../services/services';

@Component({
  selector: 'app-create-transaction',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <div class="page-header fade-in">
        <h1>🎮 สร้างรายการขาย</h1>
        <p>ระบุข้อมูล Game ID ที่ต้องการขาย</p>
      </div>

      <div class="form-card card fade-in">
        @if (error) { <div class="alert alert-error">{{ error }}</div> }

        <div class="info-box">
          <span class="info-icon">ℹ️</span>
          <div>
            <strong>ขั้นตอนการขาย</strong>
            <p>1. กรอกข้อมูลด้านล่าง → 2. แชร์ Section ID ให้ผู้ซื้อ → 3. ฝ่ายใดฝ่ายหนึ่งชำระค่าบริการ 1 บาท → 4. รอผู้ซื้อโอนเงิน → 5. ยืนยันและรับเงิน</p>
          </div>
        </div>

        <div class="form-group">
          <label>ชื่อเกม *</label>
          <input type="text" [(ngModel)]="form.gameName" placeholder="เช่น Free Fire, PUBG, Genshin Impact or something else" />
        </div>

        <div class="form-group">
          <label>ข้อมูล Game ID (จะถูกส่งให้ผู้ซื้อเมื่อยืนยันแล้ว) *</label>
          <textarea [(ngModel)]="form.gameIdData" rows="4"
            placeholder="ใส่ Account / Password / Email หรือ Game ID ที่นี่&#10;ข้อมูลนี้จะถูกเก็บปลอดภัยและส่งให้ผู้ซื้อเมื่อการซื้อขายเสร็จสิ้นและจะลบทิ้งเมื่อผ่านไป 3 วัน"></textarea>
        </div>

        <div class="form-group">
          <label>ราคาขาย (บาท) *</label>
          <input type="number" [(ngModel)]="form.price" placeholder="0.00" min="1" />
        </div>

        <div class="fee-note">
          <span>💡 ค่าบริการของระบบ: <strong>1 บาท</strong> (ฝ่ายใดฝ่ายหนึ่งชำระก่อนเริ่ม)</span>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" (click)="create()" [disabled]="loading">
            {{ loading ? 'กำลังสร้าง...' : '✅ สร้างรายการขาย' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-header { margin-bottom:2rem; }
    h1 { font-size:1.8rem; font-weight:700; }
    p { color:var(--text-muted); margin-top:0.3rem; }
    .form-card { max-width:640px; }
    .info-box {
      display:flex; gap:0.8rem; align-items:flex-start;
      background:rgba(0,229,160,0.06); border:1px solid rgba(0,229,160,0.2);
      border-radius:10px; padding:1rem; margin-bottom:1.5rem;
    }
    .info-icon { font-size:1.2rem; flex-shrink:0; }
    .info-box strong { display:block; margin-bottom:0.3rem; }
    .info-box p { font-size:0.85rem; color:var(--text-muted); }
    .fee-note {
      background:var(--surface2); border:1px solid var(--border);
      border-radius:8px; padding:0.7rem 1rem; margin-bottom:1.2rem;
      font-size:0.88rem; color:var(--text-muted);
    }
    .fee-note strong { color:var(--warning); }
    .form-actions { display:flex; justify-content:flex-end; }
    textarea { resize:vertical; }
  `]
})
export class CreateTransactionComponent {
  form = { gameName: '', gameIdData: '', price: null as number | null };
  loading = false; error = '';

  constructor(private txService: TransactionService, private router: Router) {}

  create() {
    if (!this.form.gameName || !this.form.gameIdData || !this.form.price) {
      this.error = 'กรุณากรอกข้อมูลให้ครบ'; return;
    }
    this.loading = true; this.error = '';
    this.txService.create({
      gameName: this.form.gameName,
      gameIdData: this.form.gameIdData,
      price: this.form.price!
    }).subscribe({
      next: (res) => this.router.navigate(['/transaction', res.data.sectionId]),
      error: (e) => { this.error = e.error?.message || 'เกิดข้อผิดพลาด'; this.loading = false; }
    });
  }
}