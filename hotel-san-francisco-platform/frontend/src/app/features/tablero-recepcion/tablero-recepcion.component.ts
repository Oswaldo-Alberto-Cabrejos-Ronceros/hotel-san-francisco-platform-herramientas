import { Component, OnInit, computed, inject, signal } from '@angular/core';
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
          <span class="eyebrow">Operación en Tiempo Real</span>
          <h1>Tablero Cromático de Habitaciones</h1>
          <p class="subtitle">Control operacional de pisos 1, 2 y 3 — Hotel San Francisco (Ica)</p>
        </div>
        <button class="btn btn-primary" (click)="cargarTablero()">↻ Actualizar Tablero</button>
      </div>

      <!-- Leyenda con Contadores en Vivo -->
      <div class="legend card">
        <span class="pill DISPONIBLE">Disponibles: {{ conteoPorEstado().DISPONIBLE }}</span>
        <span class="pill OCUPADA">Ocupadas: {{ conteoPorEstado().OCUPADA }}</span>
        <span class="pill RESERVADA">Reservadas: {{ conteoPorEstado().RESERVADA }}</span>
        <span class="pill EN_LIMPIEZA">En Limpieza: {{ conteoPorEstado().EN_LIMPIEZA }}</span>
        <span class="pill MANTENIMIENTO">Mantenimiento: {{ conteoPorEstado().MANTENIMIENTO }}</span>
      </div>

      <p *ngIf="errorMsg()" class="error-text">{{ errorMsg() }}</p>

      <div class="board-grid">
        <div *ngFor="let hab of habitaciones()" [class]="'room-tile card state-' + hab.estado">
          <div class="tile-top">
            <span class="tile-number">Hab. {{ hab.numero }}</span>
            <span class="tile-floor">Piso {{ hab.piso }}</span>
          </div>
          <div class="tile-type">
            <strong>{{ hab.tipoNombre }}</strong>
            <span>S/ {{ hab.tarifaNoche | number:'1.2-2' }} / noche</span>
          </div>
          <div class="tile-status">
            Estado actual: <strong>{{ hab.estado }}</strong>
          </div>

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
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-bottom: 1.25rem;
      flex-wrap: wrap;
      gap: 1rem;
    }
    .eyebrow {
      display: block;
      font-size: 0.74rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.09em;
      color: var(--accent);
      margin-bottom: 0.2rem;
    }
    .header-row h1 { color: var(--espresso); font-size: 1.75rem; }
    .subtitle { color: var(--muted); font-size: 0.9rem; margin-top: 0.15rem; }
    .legend {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      margin-bottom: 1.5rem;
      border-color: #e2cfa9;
    }
    .pill {
      padding: 0.4rem 0.9rem;
      border-radius: 999px;
      font-size: 0.82rem;
      font-weight: 700;
      color: #fff;
    }
    .pill.DISPONIBLE { background: #15803d; }
    .pill.OCUPADA { background: #b91c1c; }
    .pill.RESERVADA { background: #eab308; color: #1f1612; }
    .pill.EN_LIMPIEZA { background: #0f766e; }
    .pill.MANTENIMIENTO { background: #64748b; }

    .board-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(235px, 1fr));
      gap: 1.05rem;
    }
    .room-tile {
      border-left: 8px solid #cbd5e1;
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .room-tile:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-md);
    }
    .state-DISPONIBLE { border-left-color: #16a34a; background: #f0fdf4; }
    .state-OCUPADA { border-left-color: #dc2626; background: #fef2f2; }
    .state-RESERVADA { border-left-color: #eab308; background: #fefce8; }
    .state-EN_LIMPIEZA { border-left-color: #0f766e; background: #f0fdfa; }
    .state-MANTENIMIENTO { border-left-color: #64748b; background: #f8fafc; }

    .tile-top { display: flex; justify-content: space-between; align-items: center; }
    .tile-number { font-family: 'Playfair Display', Georgia, serif; font-weight: 700; font-size: 1.2rem; color: var(--espresso); }
    .tile-floor { font-size: 0.76rem; font-weight: 700; background: rgba(31, 22, 18, 0.08); padding: 0.2rem 0.55rem; border-radius: 999px; color: var(--text); }
    .tile-type { display: flex; justify-content: space-between; font-size: 0.86rem; color: var(--muted); }
    .tile-type strong { color: var(--primary); }
    .tile-status { font-size: 0.84rem; color: var(--text); }
    .tile-actions select {
      width: 100%;
      padding: 0.5rem 0.65rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      font-weight: 600;
      font-size: 0.85rem;
    }
    .error-text { color: #b91c1c; margin-bottom: 1rem; font-weight: 600; }
  `]
})
export class TableroRecepcionComponent implements OnInit {
  private readonly api = inject(ApiService);
  habitaciones = signal<HabitacionDto[]>([]);
  errorMsg = signal('');

  conteoPorEstado = computed(() => {
    const counts = {
      DISPONIBLE: 0,
      OCUPADA: 0,
      RESERVADA: 0,
      EN_LIMPIEZA: 0,
      MANTENIMIENTO: 0
    };
    for (const h of this.habitaciones()) {
      counts[h.estado]++;
    }
    return counts;
  });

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
