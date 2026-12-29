// src/app/pages/transaction/transaction-room.component.ts
import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { TransactionService, ChatService } from '../../services/services';
import { WebSocketService } from '../../services/websocket.service';
import { AuthService } from '../../services/auth.service';
import { Transaction, ChatMessage, STATUS_LABELS } from '../../models/models';

@Component({
  selector: 'app-transaction-room',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container room-container fade-in">

      <!-- Header -->
      <div class="room-header card">
        <div class="room-title">
          <h2>🎮 {{ tx?.gameName }}</h2>
          <span class="mono section-id">{{ sectionId }}</span>
          <button class="copy-btn" (click)="copyId()" title="คัดลอก Section ID">📋</button>
        </div>
        <div class="room-meta">
          <div class="meta-item">
            <span class="mlabel">ราคา</span>
            <span class="mval price">{{ tx?.price | number:'1.2-2' }} ฿</span>
          </div>
          <div class="meta-item">
            <span class="mlabel">ค่าบริการ</span>
            <span class="mval">{{ tx?.serviceFee | number:'1.2-2' }} ฿</span>
          </div>
          <div class="meta-item">
            <span class="mlabel">สถานะ</span>
            <span [class]="getStatusClass(tx?.status)">{{ getStatusLabel(tx?.status) }}</span>
          </div>
          <div class="meta-item">
            <span class="mlabel">ผู้ขาย</span>
            <span class="mval">{{ tx?.sellerUsername }}</span>
          </div>
          @if (tx?.buyerUsername) {
            <div class="meta-item">
              <span class="mlabel">ผู้ซื้อ</span>
              <span class="mval">{{ tx?.buyerUsername }}</span>
            </div>
          }
          @if (tx?.deleteAt) {
            <div class="meta-item">
              <span class="mlabel">ลบข้อมูลใน</span>
              <span class="mval warn">{{ tx?.deleteAt | date:'dd/MM/yy' }}</span>
            </div>
          }
        </div>
      </div>

      <div class="room-body">

        <!-- Left: Actions Panel -->
        <div class="actions-panel">

          <!-- Step Indicator -->
          <div class="card step-card">
            <h3>ขั้นตอนการซื้อขาย</h3>
            <div class="steps">
              @for (step of steps; track step.key) {
                <div class="step" [class.done]="isStepDone(step.key)" [class.active]="isStepActive(step.key)">
                  <div class="step-dot">{{ isStepDone(step.key) ? '✓' : step.num }}</div>
                  <div class="step-text">{{ step.label }}</div>
                </div>
              }
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="card action-card">
            <h3>การดำเนินการ</h3>

            @if (error) { <div class="alert alert-error">{{ error }}</div> }
            @if (successMsg) { <div class="alert alert-success">{{ successMsg }}</div> }

            <!-- Join as buyer (ถ้าไม่มีผู้ซื้อ) -->
            @if (canJoin) {
              <button class="btn btn-primary w-full" (click)="join()" [disabled]="actionLoading">
                🛒 เข้าร่วมเป็นผู้ซื้อ
              </button>
            }

            <!-- Pay fee -->
            @if (canPayFee) {
              <div class="action-box">
                <p class="action-desc">ชำระค่าบริการ <strong>{{ tx?.serviceFee }} บาท</strong> เพื่อเปิด Section</p>
                <button class="btn btn-primary w-full" (click)="payFee()" [disabled]="actionLoading">
                  💳 ชำระค่าบริการ
                </button>
              </div>
            }

            <!-- Upload slip (buyer) -->
            @if (canUploadSlip) {
              <div class="action-box">
                <p class="action-desc">อัปโหลดสลิปการโอนเงิน <strong>{{ tx?.price }} บาท</strong></p>
                <div class="slip-upload" [class.has-file]="selectedFile" (click)="fileInput.click()">
                  @if (selectedFile) {
                    <span>📎 {{ selectedFile.name }}</span>
                  } @else {
                    <span>📷 คลิกเลือกรูปสลิป (PNG/JPG)</span>
                  }
                </div>
                <input #fileInput type="file" accept="image/*" hidden (change)="onFileSelected($event)" />
                <button class="btn btn-primary w-full" (click)="uploadSlip()" [disabled]="actionLoading || !selectedFile">
                  {{ actionLoading ? '⏳ กำลังตรวจสอบสลิป...' : '📤 ส่งสลิป' }}
                </button>
              </div>
            }

            <!-- Slip status -->
            @if (tx?.slipStatus === 'FAKE') {
              <div class="alert alert-error">
                ❌ ตรวจพบสลิปปลอม! กรุณาติดต่อ Admin หรืออัปโหลดสลิปใหม่
              </div>
            }

            <!-- Seller confirm -->
            @if (canSellerConfirm) {
              <div class="action-box">
                <p class="action-desc">สลิปผ่านการตรวจสอบ กรุณายืนยันการรับเงิน</p>
                <button class="btn btn-primary w-full" (click)="sellerConfirm()" [disabled]="actionLoading">
                  ✅ ยืนยันรับเงิน
                </button>
              </div>
            }

            <!-- Buyer confirm -->
            @if (canBuyerConfirm) {
              <div class="action-box">
                <p class="action-desc">ผู้ขายยืนยันแล้ว กรุณายืนยันรับ Game ID</p>
                <button class="btn btn-primary w-full" (click)="buyerConfirm()" [disabled]="actionLoading">
                  ✅ ยืนยันรับ Game ID
                </button>
              </div>
            }

            <!-- Confirmation status -->
            @if (tx?.status === 'SLIP_VERIFIED' || tx?.status === 'SELLER_CONFIRMED' || tx?.status === 'BOTH_CONFIRMED') {
              <div class="confirm-status">
                <div class="confirm-item" [class.done]="tx?.sellerConfirmed">
                  {{ tx?.sellerConfirmed ? '✅' : '⏳' }} ผู้ขายยืนยัน
                </div>
                <div class="confirm-item" [class.done]="tx?.buyerConfirmed">
                  {{ tx?.buyerConfirmed ? '✅' : '⏳' }} ผู้ซื้อยืนยัน
                </div>
              </div>
            }

            <!-- Completed -->
            @if (tx?.status === 'COMPLETED') {
              <div class="completed-box">
                <div class="completed-icon">🎉</div>
                <h4>การซื้อขายเสร็จสิ้น!</h4>
                <p>⚠️ ข้อมูลนี้จะถูกลบใน 3 วัน</p>
              </div>

              <!-- Tip Box -->
              @if (isBuyer) {
                <div class="tip-box">
                  <h4>💝 ให้ Tip ผู้ขาย?</h4>
                  <p>ถ้าพอใจบริการ ฝากน้ำใจไว้นิดนึง</p>
                  <div class="tip-amounts">
                    @for (amt of tipAmounts; track amt) {
                      <button class="tip-btn" [class.selected]="tipAmount === amt" (click)="tipAmount = amt">
                        {{ amt }} ฿
                      </button>
                    }
                    <input type="number" [(ngModel)]="tipAmount" placeholder="จำนวนอื่น" class="tip-input" />
                  </div>
                  <button class="btn btn-purple w-full" (click)="sendTip()" [disabled]="actionLoading || !tipAmount">
                    💝 ส่ง Tip {{ tipAmount ? tipAmount + ' ฿' : '' }}
                  </button>
                </div>
              }
            }

          </div>
        </div>

        <!-- Right: Chat -->
        <div class="chat-panel card">
          <div class="chat-header">
            <h3>💬 แชทในห้อง</h3>
          </div>

          <div class="chat-messages" #chatBox>
            @for (msg of messages; track msg.sentAt) {
              <div class="msg" [class.msg-system]="msg.messageType === 'SYSTEM'"
                   [class.msg-me]="msg.senderUsername === currentUser"
                   [class.msg-other]="msg.senderUsername !== currentUser && msg.messageType !== 'SYSTEM'">
                @if (msg.messageType !== 'SYSTEM') {
                  <div class="msg-sender">{{ msg.senderUsername }}</div>
                }
                <div class="msg-bubble">{{ msg.content }}</div>
                <div class="msg-time">{{ msg.sentAt | date:'HH:mm' }}</div>
              </div>
            }
          </div>

          <div class="chat-input">
            <input type="text" [(ngModel)]="chatText" placeholder="พิมพ์ข้อความ..."
                   (keyup.enter)="sendChat()" />
            <button class="btn btn-primary" (click)="sendChat()" [disabled]="!chatText.trim()">ส่ง</button>
          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .room-container { max-width:1100px; }
    .room-header { margin-bottom:1.5rem; }
    .room-title { display:flex; align-items:center; gap:0.8rem; margin-bottom:1rem; flex-wrap:wrap; }
    h2 { font-size:1.4rem; font-weight:700; }
    .section-id { color:var(--text-muted); font-size:0.8rem; }
    .copy-btn { background:none; border:none; cursor:pointer; font-size:1rem; padding:0.2rem; }
    .room-meta { display:flex; gap:1.5rem; flex-wrap:wrap; }
    .meta-item { display:flex; flex-direction:column; gap:0.2rem; }
    .mlabel { font-size:0.72rem; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.05em; }
    .mval { font-weight:600; font-size:0.95rem; }
    .price { color:var(--accent); font-size:1.1rem; }
    .warn { color:var(--warning); }
    .room-body { display:grid; grid-template-columns:360px 1fr; gap:1.5rem; }
    @media (max-width:800px) { .room-body { grid-template-columns:1fr; } }

    /* Steps */
    .step-card h3, .action-card h3 { font-size:1rem; font-weight:700; margin-bottom:1rem; }
    .steps { display:flex; flex-direction:column; gap:0.5rem; }
    .step { display:flex; align-items:center; gap:0.7rem; padding:0.5rem 0; opacity:0.5; }
    .step.done { opacity:1; }
    .step.active { opacity:1; }
    .step-dot {
      width:28px; height:28px; border-radius:50%;
      background:var(--surface2); border:2px solid var(--border);
      display:flex; align-items:center; justify-content:center;
      font-size:0.8rem; font-weight:700; flex-shrink:0;
    }
    .step.done .step-dot { background:var(--accent); color:#000; border-color:var(--accent); }
    .step.active .step-dot { border-color:var(--accent); color:var(--accent); }
    .step-text { font-size:0.88rem; }
    .action-card { margin-top:1rem; display:flex; flex-direction:column; gap:0.8rem; }
    .action-box { background:var(--surface2); border-radius:10px; padding:1rem; }
    .action-desc { font-size:0.85rem; color:var(--text-muted); margin-bottom:0.7rem; }
    .action-desc strong { color:var(--accent); }
    .w-full { width:100%; justify-content:center; }
    .slip-upload {
      border:2px dashed var(--border); border-radius:8px;
      padding:1rem; text-align:center; cursor:pointer;
      color:var(--text-muted); font-size:0.9rem; margin-bottom:0.7rem;
      transition:border-color 0.2s;
    }
    .slip-upload:hover, .slip-upload.has-file { border-color:var(--accent); color:var(--accent); }
    .confirm-status { display:flex; flex-direction:column; gap:0.5rem; }
    .confirm-item { padding:0.6rem 1rem; background:var(--surface2); border-radius:8px; font-size:0.88rem; }
    .confirm-item.done { background:rgba(0,229,160,0.1); color:var(--accent); }
    .completed-box { text-align:center; padding:1.5rem; }
    .completed-icon { font-size:3rem; margin-bottom:0.5rem; }
    .completed-box h4 { font-size:1.1rem; font-weight:700; color:var(--accent); }
    .completed-box p { color:var(--warning); font-size:0.85rem; margin-top:0.3rem; }
    .tip-box { background:rgba(124,92,252,0.08); border:1px solid rgba(124,92,252,0.2); border-radius:10px; padding:1rem; }
    .tip-box h4 { margin-bottom:0.3rem; }
    .tip-box p { font-size:0.82rem; color:var(--text-muted); margin-bottom:0.8rem; }
    .tip-amounts { display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.8rem; align-items:center; }
    .tip-btn { padding:0.4rem 0.9rem; border:2px solid var(--border); border-radius:8px; background:var(--surface2); color:var(--text); cursor:pointer; font-family:'Kanit',sans-serif; font-size:0.88rem; transition:all 0.2s; }
    .tip-btn:hover, .tip-btn.selected { border-color:var(--accent2); color:var(--accent2); }
    .tip-input { width:100px; padding:0.35rem 0.6rem; background:var(--surface2); border:2px solid var(--border); border-radius:8px; color:var(--text); font-family:'Kanit',sans-serif; font-size:0.88rem; }

    /* Chat */
    .chat-panel { display:flex; flex-direction:column; height:600px; padding:0; overflow:hidden; }
    .chat-header { padding:1rem 1.2rem; border-bottom:1px solid var(--border); }
    .chat-header h3 { font-size:1rem; font-weight:700; }
    .chat-messages { flex:1; overflow-y:auto; padding:1rem; display:flex; flex-direction:column; gap:0.8rem; }
    .msg { display:flex; flex-direction:column; max-width:75%; }
    .msg-system { align-self:center; max-width:90%; }
    .msg-me { align-self:flex-end; }
    .msg-other { align-self:flex-start; }
    .msg-sender { font-size:0.72rem; color:var(--text-muted); margin-bottom:0.2rem; }
    .msg-me .msg-sender { text-align:right; }
    .msg-bubble { padding:0.6rem 0.9rem; border-radius:12px; font-size:0.88rem; line-height:1.5; white-space:pre-wrap; }
    .msg-system .msg-bubble { background:rgba(0,229,160,0.08); border:1px solid rgba(0,229,160,0.2); color:var(--accent); text-align:center; border-radius:8px; font-size:0.82rem; }
    .msg-me .msg-bubble { background:var(--accent); color:#000; border-radius:12px 12px 4px 12px; }
    .msg-other .msg-bubble { background:var(--surface2); border-radius:12px 12px 12px 4px; }
    .msg-time { font-size:0.68rem; color:var(--text-muted); margin-top:0.2rem; }
    .msg-me .msg-time { text-align:right; }
    .chat-input { display:flex; gap:0.5rem; padding:0.8rem 1rem; border-top:1px solid var(--border); }
    .chat-input input { flex:1; }
  `]
})
export class TransactionRoomComponent implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('chatBox') chatBox!: ElementRef;
  @ViewChild('fileInput') fileInput!: ElementRef;

  sectionId = '';
  tx: Transaction | null = null;
  messages: ChatMessage[] = [];
  chatText = '';
  selectedFile: File | null = null;
  actionLoading = false;
  error = '';
  successMsg = '';
  tipAmount: number | null = null;
  tipAmounts = [5, 10, 20, 50];

  private subs: Subscription[] = [];

  steps = [
    { num: '1', key: 'fee', label: 'ชำระค่าบริการ' },
    { num: '2', key: 'slip', label: 'ผู้ซื้อโอนเงิน + สลิป' },
    { num: '3', key: 'verify', label: 'ตรวจสอบสลิป' },
    { num: '4', key: 'confirm', label: 'ยืนยันทั้ง 2 ฝ่าย' },
    { num: '5', key: 'done', label: 'เสร็จสิ้น' },
  ];

  constructor(
    private route: ActivatedRoute,
    private txService: TransactionService,
    private chatService: ChatService,
    private wsService: WebSocketService,
    public auth: AuthService
  ) {}

  ngOnInit() {
    this.sectionId = this.route.snapshot.paramMap.get('sectionId')!;
    this.loadTransaction();
    this.loadChat();
    this.subscribeWS();
  }

  ngAfterViewChecked() { this.scrollChat(); }
  ngOnDestroy() { this.subs.forEach(s => s.unsubscribe()); }

  loadTransaction() {
    this.txService.getOne(this.sectionId).subscribe(res => this.tx = res.data);
  }

  loadChat() {
    this.chatService.getHistory(this.sectionId).subscribe(res => this.messages = res.data);
  }

  subscribeWS() {
    this.subs.push(
      this.wsService.subscribeToChat(this.sectionId).subscribe(msg => {
        if (!this.messages.find(m => m.sentAt === msg.sentAt && m.senderUsername === msg.senderUsername)) {
          this.messages.push(msg);
        }
      }),
      this.wsService.subscribeToTransaction(this.sectionId).subscribe(tx => {
        this.tx = tx;
      })
    );
  }

  get currentUser() { return this.auth.currentUser()?.username; }
  get isBuyer() { return this.auth.hasRole('BUYER'); }
  get isSeller() { return this.auth.hasRole('SELLER'); }

  get canJoin() {
    return this.isBuyer && this.tx && !this.tx.buyerUsername;
  }
  get canPayFee() {
    return this.tx?.status === 'WAITING_FEE' &&
      (this.tx.buyerUsername === this.currentUser || this.tx.sellerUsername === this.currentUser);
  }
  get canUploadSlip() {
    return this.isBuyer && this.tx?.status === 'FEE_PAID' && this.tx.buyerUsername === this.currentUser;
  }
  get canSellerConfirm() {
    return this.isSeller && this.tx?.status === 'SLIP_VERIFIED' && !this.tx.sellerConfirmed
      && this.tx.sellerUsername === this.currentUser;
  }
  get canBuyerConfirm() {
    return this.isBuyer && this.tx?.sellerConfirmed && !this.tx.buyerConfirmed
      && this.tx.buyerUsername === this.currentUser;
  }

  join() { this.doAction(() => this.txService.join(this.sectionId)); }
  payFee() { this.doAction(() => this.txService.payFee(this.sectionId)); }
  sellerConfirm() { this.doAction(() => this.txService.sellerConfirm(this.sectionId)); }
  buyerConfirm() { this.doAction(() => this.txService.buyerConfirm(this.sectionId)); }

  onFileSelected(e: Event) {
    const input = e.target as HTMLInputElement;
    if (input.files?.length) this.selectedFile = input.files[0];
  }

  uploadSlip() {
    if (!this.selectedFile) return;
    this.doAction(() => this.txService.uploadSlip(this.sectionId, this.selectedFile!));
  }

  sendTip() {
    if (!this.tipAmount) return;
    this.doAction(() => this.txService.sendTip(this.sectionId, this.tipAmount!),
      'ส่ง Tip สำเร็จ ขอบคุณ! 💝');
  }

  sendChat() {
    if (!this.chatText.trim()) return;
    const text = this.chatText;
    this.chatText = '';
    this.chatService.sendMessage(this.sectionId, text).subscribe();
  }

  private doAction(action: () => any, successMsg?: string) {
    this.actionLoading = true; this.error = ''; this.successMsg = '';
    action().subscribe({
      next: (res: any) => {
        this.tx = res.data;
        this.successMsg = successMsg ?? 'สำเร็จ!';
        this.actionLoading = false;
        setTimeout(() => this.successMsg = '', 3000);
      },
      error: (e: any) => {
        this.error = e.error?.message || 'เกิดข้อผิดพลาด';
        this.actionLoading = false;
      }
    });
  }

  getStatusLabel(status?: string): string {
    if (!status) return '';
    return STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status;
  }

  getStatusClass(status?: string): string {
    const map: Record<string, string> = {
      COMPLETED: 'badge badge-green', SLIP_REJECTED: 'badge badge-red',
      WAITING_FEE: 'badge badge-yellow', CANCELLED: 'badge badge-gray',
    };
    return map[status ?? ''] ?? 'badge badge-blue';
  }

  isStepDone(key: string): boolean {
    const s = this.tx?.status;
    const order = ['WAITING_FEE','FEE_PAID','SLIP_UPLOADED','SLIP_VERIFIED','SELLER_CONFIRMED','BOTH_CONFIRMED','COMPLETED'];
    const idx = order.indexOf(s ?? '');
    const keyIdx = { fee:1, slip:2, verify:3, confirm:4, done:6 }[key] ?? 0;
    return idx >= keyIdx;
  }

  isStepActive(key: string): boolean {
    const s = this.tx?.status;
    const map: Record<string, string> = { fee:'WAITING_FEE', slip:'FEE_PAID', verify:'SLIP_UPLOADED', confirm:'SLIP_VERIFIED', done:'BOTH_CONFIRMED' };
    return s === map[key];
  }

  copyId() {
    navigator.clipboard.writeText(this.sectionId);
    this.successMsg = 'คัดลอก Section ID แล้ว!';
    setTimeout(() => this.successMsg = '', 2000);
  }

  private scrollChat() {
    if (this.chatBox) {
      this.chatBox.nativeElement.scrollTop = this.chatBox.nativeElement.scrollHeight;
    }
  }
}