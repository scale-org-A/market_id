// src/app/pages/dashboard/dashboard.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TransactionService } from '../../services/services';
import { AuthService } from '../../services/auth.service';
import { Transaction, STATUS_LABELS } from '../../models/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container">
      <div class="dash-header fade-in">
        <div>
          <h1>สวัสดี, <span class="accent">{{ auth.currentUser()?.username }}</span> 👋</h1>
          <p class="subtitle">จัดการการซื้อขาย ID เกมของคุณ</p>
        </div>
        <div class="header-actions">
          @if (auth.hasRole('SELLER')) {
            <a routerLink="/transaction/create" class="btn btn-primary">
              ➕ สร้างการขายใหม่
            </a>
          }
          @if (auth.hasRole('BUYER')) {
            <div class="balance-card">
              <span class="blabel">ยอดเงินในกระเป๋า</span>
              <span class="bamt">{{ auth.currentUser()?.balance | number:'1.2-2' }} ฿</span>
            </div>
          }
        </div>
      </div>

      <!-- Stats -->
      <div class="stats-grid fade-in">
        <div class="stat-card">
          <div class="stat-icon">📋</div>
          <div class="stat-val">{{ transactions.length }}</div>
          <div class="stat-label">รายการทั้งหมด</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">✅</div>
          <div class="stat-val">{{ completedCount }}</div>
          <div class="stat-label">เสร็จสิ้น</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">⏳</div>
          <div class="stat-val">{{ pendingCount }}</div>
          <div class="stat-label">กำลังดำเนินการ</div>
        </div>
      </div>

      <!-- Transactions List -->
      <div class="section fade-in">
        <h2>รายการซื้อขาย</h2>

        @if (loading) {
          <div class="loading-state">
            <div class="spinner"></div>
            <p>กำลังโหลด...</p>
          </div>
        } @else if (transactions.length === 0) {
          <div class="empty-state card">
            <div class="empty-icon">📭</div>
            <p>ยังไม่มีรายการซื้อขาย</p>
            @if (auth.hasRole('SELLER')) {
              <a routerLink="/transaction/create" class="btn btn-primary" style="margin-top:1rem">สร้างรายการแรก</a>
            }
          </div>
        } @else {
          <div class="tx-list">
            @for (tx of transactions; track tx.sectionId) {
              <a [routerLink]="['/transaction', tx.sectionId]" class="tx-card card">
                <div class="tx-top">
                  <span class="tx-game">🎮 {{ tx.gameName }}</span>
                  <span [class]="getStatusClass(tx.status)">{{ getStatusLabel(tx.status) }}</span>
                </div>
                <div class="tx-mid">
                  <div class="tx-info">
                    <span class="mono">{{ tx.sectionId }}</span>
                  </div>
                  <div class="tx-price">{{ tx.price | number:'1.2-2' }} ฿</div>
                </div>
                <div class="tx-bot">
                  <span>ผู้ขาย: {{ tx.sellerUsername }}</span>
                  @if (tx.buyerUsername) { <span>ผู้ซื้อ: {{ tx.buyerUsername }}</span> }
                  <span class="tx-date">{{ tx.createdAt | date:'dd/MM/yy HH:mm' }}</span>
                </div>
              </a>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .dash-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:2rem; flex-wrap:wrap; gap:1rem; }
    h1 { font-size:1.8rem; font-weight:700; }
    .accent { color:var(--accent); }
    .subtitle { color:var(--text-muted); margin-top:0.2rem; }
    .header-actions { display:flex; gap:1rem; align-items:center; }
    .balance-card { background:var(--surface); border:1px solid var(--border); border-radius:10px; padding:0.7rem 1.2rem; text-align:right; }
    .blabel { display:block; font-size:0.75rem; color:var(--text-muted); }
    .bamt { font-size:1.3rem; font-weight:700; color:var(--accent); }
    .stats-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:1rem; margin-bottom:2rem; }
    .stat-card { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:1.2rem; text-align:center; }
    .stat-icon { font-size:1.8rem; margin-bottom:0.5rem; }
    .stat-val { font-size:2rem; font-weight:700; color:var(--accent); }
    .stat-label { font-size:0.85rem; color:var(--text-muted); margin-top:0.2rem; }
    .section h2 { font-size:1.3rem; font-weight:700; margin-bottom:1rem; }
    .loading-state { text-align:center; padding:3rem; color:var(--text-muted); }
    .spinner { width:36px; height:36px; border:3px solid var(--border); border-top-color:var(--accent); border-radius:50%; animation:spin 0.8s linear infinite; margin:0 auto 1rem; }
    @keyframes spin { to { transform:rotate(360deg); } }
    .empty-state { text-align:center; padding:3rem; }
    .empty-icon { font-size:3rem; margin-bottom:1rem; }
    .tx-list { display:flex; flex-direction:column; gap:0.8rem; }
    .tx-card { display:block; text-decoration:none; color:var(--text); transition:all 0.2s; }
    .tx-card:hover { border-color:var(--accent); transform:translateY(-1px); }
    .tx-top { display:flex; justify-content:space-between; align-items:center; margin-bottom:0.7rem; }
    .tx-game { font-weight:600; font-size:1rem; }
    .tx-mid { display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem; }
    .tx-price { font-size:1.1rem; font-weight:700; color:var(--accent); }
    .tx-bot { display:flex; gap:1.5rem; font-size:0.82rem; color:var(--text-muted); }
    .tx-date { margin-left:auto; }
  `]
})
export class DashboardComponent implements OnInit {
  transactions: Transaction[] = [];
  loading = true;
  statusLabels = STATUS_LABELS;

  constructor(public auth: AuthService, private txService: TransactionService) {}

  ngOnInit() {
    this.txService.getAll().subscribe({
      next: (res) => { this.transactions = res.data; this.loading = false; },
      error: () => this.loading = false
    });
  }

  get completedCount() { return this.transactions.filter(t => t.status === 'COMPLETED').length; }
  get pendingCount() { return this.transactions.filter(t => !['COMPLETED','CANCELLED'].includes(t.status)).length; }

  getStatusLabel(status: string): string {
    return STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status;
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      COMPLETED: 'badge badge-green',
      SLIP_REJECTED: 'badge badge-red',
      WAITING_FEE: 'badge badge-yellow',
      CANCELLED: 'badge badge-gray',
    };
    return map[status] ?? 'badge badge-blue';
  }
}