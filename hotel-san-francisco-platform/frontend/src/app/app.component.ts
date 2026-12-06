import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-shell">
      <header class="topbar">
        <div class="topbar-inner">
          <a routerLink="/portal-huesped" class="brand">
            <span class="brand-emblem" aria-hidden="true">
              <svg viewBox="0 0 36 36" width="32" height="32" fill="none">
                <circle cx="18" cy="14" r="7" fill="#F59E0B" />
                <path d="M2 27C8 21 14 21 20 25C25 28 30 23 34 25V33H2V27Z" fill="#D97706" />
                <path d="M2 30C9 25 17 27 24 29C29 30 32 28 34 29V34H2V30Z" fill="#9A3412" />
              </svg>
            </span>
            <span class="brand-text">
              <strong>Hotel San Francisco</strong>
              <small>Cercado de Ica • Perú</small>
            </span>
          </a>

          <nav class="nav-links">
            <a routerLink="/portal-huesped" routerLinkActive="active">Portal Huésped</a>
            <a routerLink="/tablero-recepcion" routerLinkActive="active">Tablero Habitaciones</a>
            <a routerLink="/recepcion-reservas" routerLinkActive="active">Ingresos & Reservas</a>
            <a routerLink="/panel-rpa" routerLinkActive="active">Monitor RPA</a>
            <a *ngIf="!auth.isAuthenticated()" routerLink="/login" routerLinkActive="active" class="staff-link">Acceso Staff</a>
            <button *ngIf="auth.isAuthenticated()" class="logout-btn" (click)="auth.logout()">Cerrar Sesión</button>
          </nav>
        </div>
      </header>

      <main class="main-content">
        <router-outlet></router-outlet>
      </main>

      <footer class="site-footer">
        <div class="footer-inner">
          <div>
            <strong>Hotel "San Francisco" — La Tierra del Sol Eterno</strong>
            <p>Cercado de Ica, Perú • A minutos de la Laguna de Huacachina y la Ruta del Pisco</p>
          </div>
          <div class="footer-meta">
            <span>Check-in 14:00</span>
            <span>•</span>
            <span>Check-out 12:00</span>
            <span>•</span>
            <span>Tarifas en Soles (PEN)</span>
          </div>
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .app-shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .topbar {
      background: linear-gradient(90deg, #1f1612 0%, #331c13 60%, #422114 100%);
      color: #fff;
      padding: 0.75rem 1.5rem;
      border-bottom: 2px solid #b45309;
      position: sticky;
      top: 0;
      z-index: 100;
      box-shadow: 0 4px 20px rgba(31, 22, 18, 0.25);
    }
    .topbar-inner {
      max-width: 1220px;
      margin: 0 auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.9rem;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 0.7rem;
      color: #fff;
      text-decoration: none;
    }
    .brand-emblem {
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(245, 158, 11, 0.35);
      border-radius: 10px;
      padding: 3px;
    }
    .brand-text {
      display: flex;
      flex-direction: column;
      line-height: 1.15;
    }
    .brand-text strong {
      font-family: 'Playfair Display', Georgia, serif;
      font-size: 1.15rem;
      letter-spacing: 0.01em;
      color: #fef3c7;
    }
    .brand-text small {
      font-size: 0.72rem;
      color: #f59e0b;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      font-weight: 600;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .nav-links a {
      color: #e7dcd3;
      text-decoration: none;
      font-size: 0.88rem;
      font-weight: 500;
      padding: 0.45rem 0.85rem;
      border-radius: 8px;
      transition: all 0.2s ease;
    }
    .nav-links a:hover {
      background: rgba(255, 255, 255, 0.08);
      color: #fff;
    }
    .nav-links a.active {
      background: rgba(245, 158, 11, 0.18);
      color: #fbbf24;
      font-weight: 700;
      border: 1px solid rgba(245, 158, 11, 0.35);
    }
    .nav-links a.staff-link {
      border: 1px solid rgba(255, 255, 255, 0.22);
    }
    .logout-btn {
      background: rgba(220, 38, 38, 0.16);
      border: 1px solid rgba(248, 113, 113, 0.45);
      color: #fecaca;
      padding: 0.42rem 0.85rem;
      border-radius: 8px;
      cursor: pointer;
      font-size: 0.85rem;
      font-weight: 600;
      transition: all 0.2s;
    }
    .logout-btn:hover {
      background: rgba(220, 38, 38, 0.32);
      color: #fff;
    }
    .main-content {
      flex: 1;
    }
    .site-footer {
      background: #1f1612;
      color: #d6c8be;
      border-top: 3px solid #9a3412;
      padding: 1.5rem;
      margin-top: 3rem;
      font-size: 0.85rem;
    }
    .footer-inner {
      max-width: 1220px;
      margin: 0 auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
    }
    .footer-inner strong {
      color: #fde68a;
      font-family: 'Playfair Display', Georgia, serif;
      font-size: 1rem;
    }
    .footer-inner p {
      color: #a8998f;
      margin-top: 0.2rem;
    }
    .footer-meta {
      display: flex;
      gap: 0.6rem;
      color: #f59e0b;
      font-weight: 600;
    }
  `]
})
export class AppComponent {
  readonly auth = inject(AuthService);
}
