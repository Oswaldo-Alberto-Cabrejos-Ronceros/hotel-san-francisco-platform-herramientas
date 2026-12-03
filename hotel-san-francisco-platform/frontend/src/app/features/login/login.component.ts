import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-wrapper">
      <div class="card login-card">
        <div class="login-banner">
          <span class="login-badge">☀ Cercado de Ica</span>
          <h2>Acceso Personal del Hotel</h2>
          <p class="subtitle">Recepción, Housekeeping y Gerencia</p>
        </div>

        <form (ngSubmit)="ingresar()" class="login-form">
          <div class="field">
            <label>Usuario</label>
            <input type="text" [(ngModel)]="username" name="username" required placeholder="recepcion o admin">
          </div>
          <div class="field">
            <label>Contraseña</label>
            <div class="password-wrapper">
              <input
                [type]="mostrarPassword() ? 'text' : 'password'"
                [(ngModel)]="password"
                name="password"
                required
                placeholder="••••••••">
              <button
                type="button"
                class="toggle-password"
                (click)="mostrarPassword.set(!mostrarPassword())"
                [attr.aria-label]="mostrarPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                [title]="mostrarPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'">
                <svg *ngIf="!mostrarPassword()" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
                <svg *ngIf="mostrarPassword()" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                  <line x1="1" y1="1" x2="23" y2="23"/>
                </svg>
              </button>
            </div>
          </div>
          <p *ngIf="errorMsg()" class="error-text">{{ errorMsg() }}</p>
          <button type="submit" class="btn btn-primary submit-btn" [disabled]="cargando()">
            {{ cargando() ? 'Validando acceso...' : 'Iniciar Sesión' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 75vh;
      padding: 1.5rem;
    }
    .login-card {
      width: 100%;
      max-width: 430px;
      padding: 0;
      overflow: hidden;
      border: 1px solid #dcc8ab;
      box-shadow: var(--shadow-md);
    }
    .login-banner {
      background: linear-gradient(135deg, #24120c, #7c2d12 70%, #b45309);
      color: #fff;
      padding: 1.75rem 1.5rem 1.35rem;
    }
    .login-badge {
      display: inline-block;
      background: rgba(254, 243, 199, 0.16);
      border: 1px solid rgba(253, 230, 138, 0.35);
      color: #fde68a;
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      padding: 0.2rem 0.65rem;
      border-radius: 999px;
      margin-bottom: 0.5rem;
    }
    .login-banner h2 {
      font-size: 1.5rem;
      color: #fffdf9;
    }
    .subtitle {
      color: #fde68a;
      font-size: 0.86rem;
      margin-top: 0.25rem;
      opacity: 0.9;
    }
    .login-form {
      display: flex;
      flex-direction: column;
      gap: 1.05rem;
      padding: 1.5rem;
    }
    .field { display: flex; flex-direction: column; gap: 0.35rem; }
    .field label { font-size: 0.82rem; font-weight: 600; color: var(--muted); }
    .field input { padding: 0.65rem 0.8rem; border: 1px solid var(--border); border-radius: 10px; width: 100%; }
    .password-wrapper { position: relative; display: flex; align-items: center; }
    .password-wrapper input { padding-right: 2.65rem; }
    .toggle-password {
      position: absolute;
      right: 0.55rem;
      background: transparent;
      border: none;
      color: var(--muted);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.25rem;
      border-radius: 6px;
      transition: color 0.15s, background 0.15s;
    }
    .toggle-password:hover {
      color: var(--primary);
      background: var(--bg-alt);
    }
    .submit-btn { width: 100%; margin-top: 0.35rem; padding: 0.75rem; }
    .error-text { color: #b91c1c; font-size: 0.88rem; font-weight: 600; }
  `]
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  username = '';
  password = '';
  mostrarPassword = signal(false);
  cargando = signal(false);
  errorMsg = signal('');

  ingresar(): void {
    this.cargando.set(true);
    this.errorMsg.set('');
    this.auth.login(this.username, this.password).subscribe({
      next: () => {
        this.cargando.set(false);
        this.router.navigate(['/tablero-recepcion']);
      },
      error: () => {
        this.errorMsg.set('Credenciales inválidas.');
        this.cargando.set(false);
      }
    });
  }
}
