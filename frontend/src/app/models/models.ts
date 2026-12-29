// src/app/core/models/models.ts

export interface AuthResponse {
  token: string;
  username: string;
  role: string;
  balance: number;
}

export interface Transaction {
  id: number;
  sectionId: string;
  sellerUsername: string;
  buyerUsername: string;
  gameName: string;
  price: number;
  serviceFee: number;
  tipAmount: number;
  status: TransactionStatus;
  slipStatus: SlipStatus | null;
  buyerConfirmed: boolean;
  sellerConfirmed: boolean;
  adminOverride: boolean;
  adminNote: string;
  createdAt: string;
  completedAt: string;
  deleteAt: string;
}

export type TransactionStatus =
  | 'WAITING_FEE'
  | 'FEE_PAID'
  | 'SLIP_UPLOADED'
  | 'SLIP_VERIFIED'
  | 'SLIP_REJECTED'
  | 'SELLER_CONFIRMED'
  | 'BOTH_CONFIRMED'
  | 'COMPLETED'
  | 'DISPUTED'
  | 'CANCELLED';

export type SlipStatus = 'PENDING' | 'REAL' | 'FAKE';

export interface ChatMessage {
  id?: number;
  sectionId: string;
  senderUsername: string;
  content: string;
  messageType: 'TEXT' | 'SYSTEM' | 'SLIP_UPLOAD' | 'GAME_ID_TRANSFER';
  sentAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export const STATUS_LABELS: Record<TransactionStatus, string> = {
  WAITING_FEE: 'รอชำระค่าบริการ',
  FEE_PAID: 'รอผู้ซื้อโอนเงิน',
  SLIP_UPLOADED: 'ตรวจสอบสลิป...',
  SLIP_VERIFIED: 'สลิปผ่าน รอผู้ขายยืนยัน',
  SLIP_REJECTED: 'สลิปปลอม ❌',
  SELLER_CONFIRMED: 'รอผู้ซื้อยืนยัน',
  BOTH_CONFIRMED: 'ยืนยันครบแล้ว',
  COMPLETED: 'เสร็จสิ้น ✅',
  DISPUTED: 'มีข้อพิพาท',
  CANCELLED: 'ยกเลิก'
};