import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { ApiResponse, AuthResponse } from '../models/models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API = 'http://localhost:8080/api/auth';

  currentUser = signal<AuthResponse | null>(this.loadUser());

  constructor(private http: HttpClient, private router: Router) {}

  register(data: { username: string; email: string; password: string; role: string }) {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.API}/register`, data)
      .pipe(tap(res => this.saveUser(res.data)));
  }

  login(data: { username: string; password: string }) {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.API}/login`, data)
      .pipe(tap(res => this.saveUser(res.data)));
  }

  logout() {
    localStorage.removeItem('auth');
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return this.currentUser()?.token ?? null;
  }

  isLoggedIn(): boolean {
    return !!this.currentUser();
  }

  hasRole(role: string): boolean {
    return this.currentUser()?.role === role;
  }

  private saveUser(user: AuthResponse) {
    localStorage.setItem('auth', JSON.stringify(user));
    this.currentUser.set(user);
  }

  private loadUser(): AuthResponse | null {
    const raw = localStorage.getItem('auth');
    return raw ? JSON.parse(raw) : null;
  }

  updateBalance(balance: number) {
    const user = this.currentUser();
    if (user) {
      const updated = { ...user, balance };
      localStorage.setItem('auth', JSON.stringify(updated));
      this.currentUser.set(updated);
    }
  }
}