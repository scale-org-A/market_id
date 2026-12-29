import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiResponse, Transaction, ChatMessage } from '../models/models';
import { Observable } from 'rxjs';

const API = 'http://localhost:8080/api';

// ── Transaction Service ───────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class TransactionService {
  constructor(private http: HttpClient) {}

  create(data: { gameName: string; gameIdData: string; price: number; buyerId?: number }) {
    return this.http.post<ApiResponse<Transaction>>(`${API}/transactions`, data);
  }

  getAll(): Observable<ApiResponse<Transaction[]>> {
    return this.http.get<ApiResponse<Transaction[]>>(`${API}/transactions`);
  }

  getOne(sectionId: string): Observable<ApiResponse<Transaction>> {
    return this.http.get<ApiResponse<Transaction>>(`${API}/transactions/${sectionId}`);
  }

  join(sectionId: string) {
    return this.http.post<ApiResponse<Transaction>>(`${API}/transactions/${sectionId}/join`, {});
  }

  payFee(sectionId: string) {
    return this.http.post<ApiResponse<Transaction>>(`${API}/transactions/${sectionId}/pay-fee`, {});
  }

  uploadSlip(sectionId: string, file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<ApiResponse<Transaction>>(`${API}/transactions/${sectionId}/upload-slip`, form);
  }

  sellerConfirm(sectionId: string) {
    return this.http.post<ApiResponse<Transaction>>(`${API}/transactions/${sectionId}/seller-confirm`, {});
  }

  buyerConfirm(sectionId: string) {
    return this.http.post<ApiResponse<Transaction>>(`${API}/transactions/${sectionId}/buyer-confirm`, {});
  }

  sendTip(sectionId: string, amount: number) {
    return this.http.post<ApiResponse<Transaction>>(`${API}/transactions/tip`, { sectionId, amount });
  }
}

// ── Chat Service ──────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class ChatService {
  constructor(private http: HttpClient) {}

  getHistory(sectionId: string): Observable<ApiResponse<ChatMessage[]>> {
    return this.http.get<ApiResponse<ChatMessage[]>>(`${API}/chat/${sectionId}`);
  }

  sendMessage(sectionId: string, content: string) {
    return this.http.post<ApiResponse<ChatMessage>>(`${API}/chat`, {
      sectionId, content, messageType: 'TEXT'
    });
  }
}

// ── Admin Service ─────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class AdminService {
  constructor(private http: HttpClient) {}

  getAllTransactions() {
    return this.http.get<ApiResponse<Transaction[]>>(`${API}/admin/transactions`);
  }

  override(sectionId: string, note: string) {
    return this.http.post<ApiResponse<Transaction>>(`${API}/admin/override`, { sectionId, note });
  }

  getAllUsers() {
    return this.http.get<ApiResponse<any[]>>(`${API}/admin/users`);
  }

  toggleUser(id: number) {
    return this.http.patch<ApiResponse<string>>(`${API}/admin/users/${id}/toggle`, {});
  }
}