import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, EstadoHabitacion, HabitacionDto } from '../../core/api.service';

@Component({
  selector: 'app-tablero-recepcion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <div class="header-row">
        <div>
          <h1>Tablero Cromático de Habitaciones</h1>
          <p class="subtitle">Control operacional en tiempo real - Hotel San Francisco (Ica)</p>
        </div>
        <button class="btn btn-primary" (click)="cargarTablero()">Actualizar</button>
      </div>

      <!-- Leyenda de 5 Estados -->
      <div class="legend card">
        <span class="pill DISPONIBLE">Verde: Disponible</span>
        <span class="pill OCUPADA">Rojo: Ocupada</span>
        <span class="pill RESERVADA">Amarillo: Reservada</span>
        <span class="pill EN_LIMPIEZA">Azul: En Limpieza</span>
        <span class="pill MANTENIMIENTO">Gris: Mantenimiento</span>
      </div>

      <p *ngIf="errorMsg()" class="error-text">{{ errorMsg() }}</p>

      <div class="board-grid">
        <div *ngFor="let hab of habitaciones()" [class]="'room-tile card state-' + hab.estado">
          <div class="tile-top">
            <span class="tile-number">Hab. {{ hab.numero }}</span>
            <span class="tile-floor">Piso {{ hab.piso }}</span>
          </div>
          <div class="tile-type">{{ hab.tipoNombre }} — S/ {{ hab.tarifaNoche | number:'1.2-2' }}</div>
          <div class="tile-status">Estado: <strong>{{ hab.estado }}</strong></div>

          <div class="tile-actions">
            <select [ngModel]="hab.estado" (ngModelChange)="cambiarEstado(hab, $event)">
              <option value="DISPONIBLE">Disponible</option>
              <option value="OCUPADA">Ocupada</option>
              <option value="RESERVADA">Reservada</option>
              <option value="EN_LIMPIEZA">En Limpieza</option>
              <option value="MANTENIMIENTO">Mantenimiento</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 1rem; }
    .subtitle { color: var(--muted); font-size: 0.9rem; }
    .legend { display: flex; flex-wrap: wrap; gap: 0.65rem; margin-bottom: 1.5rem; }
    .pill { padding: 0.35rem 0.75rem; border-radius: 999px; font-size: 0.82rem; font-weight: 600; color: #fff; }
    .pill.DISPONIBLE { background: #16a34a; }
    .pill.OCUPADA { background: #dc2626; }
    .pill.RESERVADA { background: #eab308; color: #1e293b; }
    .pill.EN_LIMPIEZA { background: #2563eb; }
    .pill.MANTENIMIENTO { background: #64748b; }
    .board-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1rem; }
    .room-tile { border-left: 8px solid #cbd5e1; display: flex; flex-direction: column; gap: 0.5rem; }
    .state-DISPONIBLE { border-left-color: #16a34a; background: #f0fdf4; }
    .state-OCUPADA { border-left-color: #dc2626; background: #fef2f2; }
    .state-RESERVADA { border-left-color: #eab308; background: #fefce8; }
    .state-EN_LIMPIEZA { border-left-color: #2563eb; background: #eff6ff; }
    .state-MANTENIMIENTO { border-left-color: #64748b; background: #f8fafc; }
    .tile-top { display: flex; justify-content: space-between; font-weight: 700; font-size: 1.1rem; }
    .tile-floor { font-size: 0.8rem; color: var(--muted); }
    .tile-type { font-size: 0.88rem; color: var(--text); }
    .tile-status { font-size: 0.85rem; }
    .tile-actions select { width: 100%; padding: 0.45rem; border-radius: 6px; border: 1px solid var(--border); }
    .error-text { color: #dc2626; margin-bottom: 1rem; }
  `]
})
export class TableroRecepcionComponent implements OnInit {
  private readonly api = inject(ApiService);
  habitaciones = signal<HabitacionDto[]>([]);
  errorMsg = signal('');

  ngOnInit(): void {
    this.cargarTablero();
  }

  cargarTablero(): void {
    this.api.obtenerTableroHabitaciones().subscribe({
      next: (data) => this.habitaciones.set(data),
      error: () => this.errorMsg.set('No se pudo cargar el tablero de habitaciones.')
    });
  }

  cambiarEstado(hab: HabitacionDto, nuevoEstado: EstadoHabitacion): void {
    this.api.cambiarEstadoHabitacion(hab.id, nuevoEstado).subscribe({
      next: (actualizada) => {
        this.habitaciones.update((list) =>
          list.map((item) => (item.id === actualizada.id ? actualizada : item))
        );
      },
      error: () => this.errorMsg.set(`No se pudo actualizar la habitación ${hab.numero}.`)
    });
  }
}
