import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, ReservaResponse } from '../../core/api.service';

type VistaFiltro = 'INGRESANTES_HOY' | 'EN_CASA' | 'SALIDAS_HOY' | 'TODAS';

@Component({
  selector: 'app-recepcion-reservas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <div class="header-row">
        <div>
          <span class="eyebrow">Gestión de Recepción (PMS)</span>
          <h1>Ingresantes del Día y Reservas</h1>
          <p class="subtitle">Control de llegadas, salidas, pre-check-in OCR y flujo Check-In / Check-Out — Fecha hoy: {{ hoyIso }}</p>
        </div>
        <button class="btn btn-primary" (click)="cargarReservas()">↻ Actualizar</button>
      </div>

      <!-- KPIs Operacionales del Día -->
      <div class="kpi-grid">
        <div class="card kpi-card kpi-gold">
          <span class="kpi-label">Ingresantes de Hoy</span>
          <strong class="kpi-value">{{ ingresantesHoy().length }}</strong>
          <small class="kpi-sub">Pendientes de Check-in</small>
        </div>
        <div class="card kpi-card kpi-oasis">
          <span class="kpi-label">Pre-Registrados (OCR)</span>
          <strong class="kpi-value">{{ preRegistradosCount() }}</strong>
          <small class="kpi-sub">Documento validado</small>
        </div>
        <div class="card kpi-card kpi-wine">
          <span class="kpi-label">Huéspedes en Casa</span>
          <strong class="kpi-value">{{ enCasa().length }}</strong>
          <small class="kpi-sub">Habitaciones ocupadas</small>
        </div>
        <div class="card kpi-card">
          <span class="kpi-label">Salidas de Hoy</span>
          <strong class="kpi-value">{{ salidasHoy().length }}</strong>
          <small class="kpi-sub">Check-out programado</small>
        </div>
      </div>

      <!-- Pestañas de Vista + Buscador -->
      <div class="card toolbar">
        <div class="tabs">
          <button
            type="button"
            [class.active]="vistaActual() === 'INGRESANTES_HOY'"
            (click)="vistaActual.set('INGRESANTES_HOY')">
            Ingresantes Hoy ({{ ingresantesHoy().length }})
          </button>
          <button
            type="button"
            [class.active]="vistaActual() === 'EN_CASA'"
            (click)="vistaActual.set('EN_CASA')">
            En Casa ({{ enCasa().length }})
          </button>
          <button
            type="button"
            [class.active]="vistaActual() === 'SALIDAS_HOY'"
            (click)="vistaActual.set('SALIDAS_HOY')">
            Salidas Hoy ({{ salidasHoy().length }})
          </button>
          <button
            type="button"
            [class.active]="vistaActual() === 'TODAS'"
            (click)="vistaActual.set('TODAS')">
            Todas ({{ reservas().length }})
          </button>
        </div>

        <div class="search-controls">
          <input
            type="text"
            [(ngModel)]="terminoBusqueda"
            (ngModelChange)="terminoSignal.set($event)"
            placeholder="Buscar por código HSF, huésped, DNI o hab...">
          <select *ngIf="vistaActual() === 'TODAS'" [ngModel]="estadoFiltro()" (ngModelChange)="estadoFiltro.set($event)">
            <option value="">Todos los estados</option>
            <option value="CONFIRMADA">Confirmada</option>
            <option value="PRE_REGISTRADO">Pre-Registrado</option>
            <option value="CHECKIN">Check-In</option>
            <option value="CHECKOUT">Check-Out</option>
            <option value="CANCELADA">Cancelada</option>
          </select>
        </div>
      </div>

      <p *ngIf="mensajeOk()" class="ok-banner card">{{ mensajeOk() }}</p>
      <p *ngIf="errorMsg()" class="error-banner card">{{ errorMsg() }}</p>

      <!-- Tabla de Reservas -->
      <div class="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Huésped / Documento</th>
              <th>Habitación</th>
              <th>Check-In → Check-Out</th>
              <th>Estado</th>
              <th>Total / Saldo 50%</th>
              <th>Acciones de Recepción</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of reservasFiltradas()">
              <td>
                <strong class="code-badge">{{ r.codigoReserva }}</strong>
              </td>
              <td>
                <div class="guest-name">{{ r.huespedNombreCompleto }}</div>
                <small class="muted">Doc: {{ r.numeroDocumento }}</small>
              </td>
              <td>
                <strong>Hab. {{ r.habitacionNumero }}</strong>
                <div class="muted small-txt">{{ r.tipoHabitacion }}</div>
              </td>
              <td>
                <div>{{ r.fechaCheckin }} → {{ r.fechaCheckout }}</div>
                <small *ngIf="r.fechaCheckin === hoyIso" class="today-tag">Llega hoy</small>
                <small *ngIf="r.fechaCheckout === hoyIso && r.estado === 'CHECKIN'" class="out-tag">Sale hoy</small>
              </td>
              <td>
                <span [class]="'status-badge ' + r.estado">{{ r.estado }}</span>
              </td>
              <td>
                <div><strong>S/ {{ r.montoTotal | number:'1.2-2' }}</strong></div>
                <small class="muted">Saldo 50%: S/ {{ (r.montoTotal - r.adelantoRequerido) | number:'1.2-2' }}</small>
              </td>
              <td>
                <div class="actions-cell">
                  <button
                    *ngIf="r.documentoStorageKey"
                    class="btn-sm btn-doc"
                    (click)="verDocumento(r)">
                    🪪 Ver DNI
                  </button>
                  <button
                    *ngIf="puedeHacerCheckin(r)"
                    class="btn-sm btn-checkin"
                    [disabled]="procesandoId() === r.id"
                    (click)="cambiarEstado(r, 'CHECKIN')">
                    ✓ Check-In
                  </button>
                  <button
                    *ngIf="r.estado === 'CHECKIN'"
                    class="btn-sm btn-checkout"
                    [disabled]="procesandoId() === r.id"
                    (click)="cambiarEstado(r, 'CHECKOUT')">
                    ↪ Check-Out
                  </button>
                  <button
                    *ngIf="puedeCancelar(r)"
                    class="btn-sm btn-cancel"
                    [disabled]="procesandoId() === r.id"
                    (click)="cambiarEstado(r, 'CANCELADA')">
                    ✕ Cancelar
                  </button>
                  <span *ngIf="!r.documentoStorageKey && (r.estado === 'CHECKOUT' || r.estado === 'CANCELADA')" class="muted">—</span>
                </div>
              </td>
            </tr>
            <tr *ngIf="reservasFiltradas().length === 0">
              <td colspan="7" class="empty">No hay reservas que coincidan con esta vista.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Modal Visor de Documento DNI / Pasaporte -->
      <div *ngIf="docModalAbierto()" class="modal-backdrop" (click)="cerrarModalDoc()">
        <div class="card modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <span class="eyebrow">Documento Subido en Pre-Check-In</span>
              <h3>{{ docModalTitulo() }}</h3>
            </div>
            <button class="btn btn-secondary" (click)="cerrarModalDoc()">Cerrar</button>
          </div>
          <div class="modal-body">
            <p *ngIf="cargandoDoc()" class="muted">Obteniendo imagen desde Cloud Storage...</p>
            <img *ngIf="docModalUrl()" [src]="docModalUrl()" alt="Documento de identidad del huésped" class="doc-image">
          </div>
          <div class="modal-footer" *ngIf="docModalUrl()">
            <a [href]="docModalUrl()" target="_blank" rel="noopener" class="btn btn-primary">Abrir en pestaña nueva</a>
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

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .kpi-card {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
      border-top: 4px solid var(--border);
    }
    .kpi-gold { border-top-color: var(--accent); }
    .kpi-oasis { border-top-color: var(--oasis); }
    .kpi-wine { border-top-color: var(--wine); }
    .kpi-label { font-size: 0.8rem; font-weight: 700; color: var(--muted); }
    .kpi-value { font-family: 'Playfair Display', Georgia, serif; font-size: 1.9rem; color: var(--espresso); line-height: 1.1; }
    .kpi-sub { font-size: 0.76rem; color: var(--muted); }

    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .tabs { display: flex; flex-wrap: wrap; gap: 0.45rem; }
    .tabs button {
      background: var(--bg-alt);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 0.48rem 0.9rem;
      border-radius: 999px;
      font-size: 0.84rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
    }
    .tabs button.active {
      background: var(--primary);
      border-color: var(--primary);
      color: #fff;
    }
    .search-controls { display: flex; gap: 0.6rem; flex-wrap: wrap; }
    .search-controls input, .search-controls select {
      padding: 0.5rem 0.8rem;
      border: 1px solid var(--border);
      border-radius: 10px;
      font-size: 0.88rem;
      min-width: 220px;
    }

    .ok-banner { background: #ecfdf5; border-color: #10b981; color: #065f46; font-weight: 600; margin-bottom: 1rem; }
    .error-banner { background: #fef2f2; border-color: #ef4444; color: #991b1b; font-weight: 600; margin-bottom: 1rem; }

    .table-wrapper { overflow-x: auto; padding: 0.5rem 1.25rem; }
    table { width: 100%; border-collapse: collapse; font-size: 0.89rem; }
    th, td { padding: 0.85rem 0.7rem; text-align: left; border-bottom: 1px solid var(--border); vertical-align: middle; }
    th { color: var(--muted); font-weight: 700; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.04em; }
    .code-badge { background: var(--bg-alt); padding: 0.22rem 0.55rem; border-radius: 6px; font-size: 0.82rem; color: var(--primary-dark); }
    .guest-name { font-weight: 700; color: var(--espresso); }
    .small-txt { font-size: 0.78rem; }
    .today-tag { display: inline-block; background: #fef3c7; color: #9a3412; font-weight: 700; padding: 0.1rem 0.45rem; border-radius: 999px; font-size: 0.72rem; margin-top: 0.2rem; }
    .out-tag { display: inline-block; background: #dbeafe; color: #1e40af; font-weight: 700; padding: 0.1rem 0.45rem; border-radius: 999px; font-size: 0.72rem; margin-top: 0.2rem; }

    .status-badge { display: inline-block; padding: 0.25rem 0.65rem; border-radius: 999px; font-size: 0.75rem; font-weight: 700; }
    .status-badge.CONFIRMADA { background: #fef3c7; color: #92400e; }
    .status-badge.PRE_REGISTRADO { background: #ccfbf1; color: #115e59; }
    .status-badge.CHECKIN { background: #dcfce7; color: #166534; }
    .status-badge.CHECKOUT { background: #e2e8f0; color: #334155; }
    .status-badge.CANCELADA { background: #fee2e2; color: #991b1b; }
    .status-badge.PENDIENTE { background: #f3e8ff; color: #6b21a8; }

    .actions-cell { display: flex; gap: 0.4rem; flex-wrap: wrap; }
    .btn-sm {
      border: none;
      border-radius: 8px;
      padding: 0.38rem 0.7rem;
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
      transition: opacity 0.15s;
    }
    .btn-sm:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-checkin { background: #15803d; color: #fff; }
    .btn-checkout { background: #0f766e; color: #fff; }
    .btn-cancel { background: #fee2e2; color: #991b1b; }
    .btn-doc { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }
    .empty { text-align: center; color: var(--muted); padding: 2.5rem; }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(31, 22, 18, 0.65);
      backdrop-filter: blur(3px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1100;
      padding: 1rem;
    }
    .modal-card {
      width: 100%;
      max-width: 560px;
      max-height: 90vh;
      overflow-y: auto;
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
      margin-bottom: 1rem;
    }
    .modal-body {
      text-align: center;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 1rem;
    }
    .doc-image {
      max-width: 100%;
      max-height: 60vh;
      border-radius: 8px;
      object-fit: contain;
    }
    .modal-footer {
      display: flex;
      justify-content: flex-end;
      margin-top: 1rem;
    }
  `]
})
export class RecepcionReservasComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly hoyIso = this.obtenerFechaLimaIso();
  reservas = signal<ReservaResponse[]>([]);
  vistaActual = signal<VistaFiltro>('INGRESANTES_HOY');
  terminoBusqueda = '';
  terminoSignal = signal('');
  estadoFiltro = signal('');
  procesandoId = signal<number | null>(null);
  mensajeOk = signal('');
  errorMsg = signal('');
  docModalAbierto = signal(false);
  docModalTitulo = signal('');
  docModalUrl = signal('');
  cargandoDoc = signal(false);

  ingresantesHoy = computed(() =>
    this.reservas().filter(
      (r) =>
        r.fechaCheckin === this.hoyIso &&
        (r.estado === 'CONFIRMADA' || r.estado === 'PRE_REGISTRADO' || r.estado === 'PENDIENTE')
    )
  );

  enCasa = computed(() => this.reservas().filter((r) => r.estado === 'CHECKIN'));

  salidasHoy = computed(() =>
    this.reservas().filter((r) => r.fechaCheckout === this.hoyIso && r.estado === 'CHECKIN')
  );

  preRegistradosCount = computed(() =>
    this.reservas().filter((r) => r.estado === 'PRE_REGISTRADO').length
  );

  reservasFiltradas = computed(() => {
    let base: ReservaResponse[];
    switch (this.vistaActual()) {
      case 'INGRESANTES_HOY':
        base = this.ingresantesHoy();
        break;
      case 'EN_CASA':
        base = this.enCasa();
        break;
      case 'SALIDAS_HOY':
        base = this.salidasHoy();
        break;
      default:
        base = this.reservas();
        if (this.estadoFiltro()) {
          base = base.filter((r) => r.estado === this.estadoFiltro());
        }
    }

    const q = this.terminoSignal().trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (r) =>
        r.codigoReserva.toLowerCase().includes(q) ||
        r.huespedNombreCompleto.toLowerCase().includes(q) ||
        r.numeroDocumento.toLowerCase().includes(q) ||
        r.habitacionNumero.toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.cargarReservas();
  }

  cargarReservas(): void {
    this.errorMsg.set('');
    this.api.listarReservas().subscribe({
      next: (data) => this.reservas.set(data),
      error: () => this.errorMsg.set('No se pudieron cargar las reservas.')
    });
  }

  puedeHacerCheckin(r: ReservaResponse): boolean {
    return r.estado === 'CONFIRMADA' || r.estado === 'PRE_REGISTRADO' || r.estado === 'PENDIENTE';
  }

  puedeCancelar(r: ReservaResponse): boolean {
    return r.estado === 'CONFIRMADA' || r.estado === 'PRE_REGISTRADO' || r.estado === 'PENDIENTE';
  }

  cambiarEstado(r: ReservaResponse, nuevoEstado: 'CHECKIN' | 'CHECKOUT' | 'CANCELADA'): void {
    this.procesandoId.set(r.id);
    this.mensajeOk.set('');
    this.errorMsg.set('');

    this.api.actualizarEstadoReserva(r.id, nuevoEstado).subscribe({
      next: (actualizada) => {
        this.reservas.update((list) => list.map((item) => (item.id === actualizada.id ? actualizada : item)));
        this.procesandoId.set(null);
        const accion =
          nuevoEstado === 'CHECKIN'
            ? `Check-In realizado para ${actualizada.huespedNombreCompleto} (Hab. ${actualizada.habitacionNumero} ahora OCUPADA).`
            : nuevoEstado === 'CHECKOUT'
              ? `Check-Out realizado para ${actualizada.huespedNombreCompleto} (Hab. ${actualizada.habitacionNumero} pasó a EN_LIMPIEZA).`
              : `Reserva ${actualizada.codigoReserva} cancelada.`;
        this.mensajeOk.set(accion);
      },
      error: () => {
        this.errorMsg.set(`No se pudo actualizar la reserva ${r.codigoReserva}.`);
        this.procesandoId.set(null);
      }
    });
  }

  private obtenerFechaLimaIso(): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Lima',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
  }

  verDocumento(r: ReservaResponse): void {
    if (!r.documentoStorageKey) return;
    this.docModalAbierto.set(true);
    this.docModalTitulo.set(`${r.huespedNombreCompleto} • Doc: ${r.numeroDocumento}`);
    this.docModalUrl.set('');
    this.cargandoDoc.set(true);
    this.api.obtenerUrlDocumento(r.documentoStorageKey).subscribe({
      next: (resp) => {
        this.docModalUrl.set(resp.url);
        this.cargandoDoc.set(false);
      },
      error: () => {
        this.cargandoDoc.set(false);
        this.errorMsg.set('No se pudo obtener la imagen del documento desde Cloud Storage.');
        this.docModalAbierto.set(false);
      }
    });
  }

  cerrarModalDoc(): void {
    this.docModalAbierto.set(false);
    this.docModalUrl.set('');
  }
}
