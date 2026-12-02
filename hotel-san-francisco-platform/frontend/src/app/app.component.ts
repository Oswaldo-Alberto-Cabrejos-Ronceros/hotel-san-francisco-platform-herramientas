import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="topbar">
      <div class="topbar-inner">
        <a routerLink="/portal-huesped" class="brand">Hotel San Francisco • Ica</a>
        <nav class="nav-links">
          <a routerLink="/portal-huesped" routerLinkActive="active">Portal Huésped</a>
          <a routerLink="/tablero-recepcion" routerLinkActive="active">Tablero Habitaciones</a>
          <a routerLink="/panel-rpa" routerLinkActive="active">Monitor RPA</a>
          <a *ngIf="!auth.isAuthenticated()" routerLink="/login" routerLinkActive="active">Acceso Staff</a>
          <button *ngIf="auth.isAuthenticated()" class="logout-btn" (click)="auth.logout()">Salir</button>
        </nav>
      </div>
    </header>
    <main>
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    .topbar { background: #1e293b; color: #fff; padding: 0.75rem 1.5rem; }
    .topbar-inner { max-width: 1200px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; }
    .brand { color: #fff; font-weight: 700; text-decoration: none; font-size: 1.05rem; }
    .nav-links { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
    .nav-links a { color: #cbd5e1; text-decoration: none; font-size: 0.9rem; font-weight: 500; }
    .nav-links a.active { color: #fbbf24; font-weight: 700; }
    .logout-btn { background: transparent; border: 1px solid #94a3b8; color: #fff; padding: 0.3rem 0.7rem; border-radius: 6px; cursor: pointer; font-size: 0.85rem; }
  `]
})
export class AppComponent {
  readonly auth = inject(AuthService);
}
