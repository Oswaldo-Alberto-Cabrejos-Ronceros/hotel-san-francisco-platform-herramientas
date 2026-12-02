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
        <h2>Acceso Personal del Hotel</h2>
        <p class="subtitle">Recepción, Housekeeping y Gerencia</p>

        <form (ngSubmit)="ingresar()" class="login-form">
          <div class="field">
            <label>Usuario</label>
            <input type="text" [(ngModel)]="username" name="username" required placeholder="recepcion o admin">
          </div>
          <div class="field">
            <label>Contraseña</label>
            <input type="password" [(ngModel)]="password" name="password" required placeholder="••••••••">
          </div>
          <p *ngIf="errorMsg()" class="error-text">{{ errorMsg() }}</p>
          <button type="submit" class="btn btn-primary" [disabled]="cargando()">
            {{ cargando() ? 'Validando...' : 'Iniciar Sesión' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper { display: flex; justify-content: center; align-items: center; min-height: 70vh; padding: 1rem; }
    .login-card { width: 100%; max-width: 400px; }
    .subtitle { color: var(--muted); font-size: 0.9rem; margin-bottom: 1.25rem; }
    .login-form { display: flex; flex-direction: column; gap: 1rem; }
    .field { display: flex; flex-direction: column; gap: 0.35rem; }
    .field input { padding: 0.6rem; border: 1px solid var(--border); border-radius: 8px; }
    .error-text { color: #dc2626; font-size: 0.88rem; }
  `]
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  username = '';
  password = '';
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
