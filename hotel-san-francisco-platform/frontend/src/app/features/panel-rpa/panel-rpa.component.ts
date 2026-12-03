import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService, EjecucionRpaLog } from '../../core/api.service';

@Component({
  selector: 'app-panel-rpa',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container">
      <div class="header-row">
        <div>
          <span class="eyebrow">Automatización & Reportes Cloud Storage S3</span>
          <h1>Panel de Monitoreo RPA</h1>
          <p class="subtitle">Auditoría de bots Cloud Scheduler (Cierre Nocturno 23:59 y Pre-Check-In 24h)</p>
        </div>
        <button class="btn btn-primary" (click)="cargarLogs()">↻ Refrescar Logs</button>
      </div>

      <!-- Resumen KPI -->
      <div class="kpi-grid">
        <div class="card kpi-card">
          <span class="kpi-label">Total Ejecuciones</span>
          <strong class="kpi-value">{{ logs().length }}</strong>
        </div>
        <div class="card kpi-card kpi-ok">
          <span class="kpi-label">Ejecuciones Exitosas</span>
          <strong class="kpi-value">{{ exitososCount() }}</strong>
        </div>
        <div class="card kpi-card kpi-err">
          <span class="kpi-label">Con Errores</span>
          <strong class="kpi-value">{{ erroresCount() }}</strong>
        </div>
      </div>

      <div class="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Bot</th>
              <th>Estado</th>
              <th>Detalle</th>
              <th>Registros</th>
              <th>Duración</th>
              <th>Ejecutado En</th>
              <th>Reporte Excel</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let log of logs()">
              <td><strong>{{ log.botNombre }}</strong></td>
              <td>
                <span [class]="'status-badge ' + log.estado">{{ log.estado }}</span>
              </td>
              <td>{{ log.detalle }}</td>
              <td>{{ log.registrosProcesados }}</td>
              <td>{{ log.duracionMs }} ms</td>
              <td>{{ log.ejecutadoEn | date:'short' }}</td>
              <td>
                <a *ngIf="log.archivoUrl" [href]="log.archivoUrl" target="_blank" rel="noopener" class="download-link">
                  ⬇ Descargar .xlsx
                </a>
                <span *ngIf="!log.archivoUrl" class="muted">—</span>
              </td>
            </tr>
            <tr *ngIf="logs().length === 0">
              <td colspan="7" class="empty">No hay ejecuciones RPA registradas aún.</td>
            </tr>
          </tbody>
        </table>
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
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .kpi-card {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      border-top: 4px solid var(--accent);
    }
    .kpi-ok { border-top-color: #16a34a; }
    .kpi-err { border-top-color: #dc2626; }
    .kpi-label { font-size: 0.8rem; font-weight: 600; color: var(--muted); }
    .kpi-value { font-family: 'Playfair Display', Georgia, serif; font-size: 1.85rem; color: var(--espresso); }
    .table-wrapper { overflow-x: auto; padding: 0.5rem 1.25rem; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { padding: 0.85rem 0.75rem; text-align: left; border-bottom: 1px solid var(--border); }
    th { color: var(--muted); font-weight: 700; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.04em; }
    .status-badge { padding: 0.25rem 0.65rem; border-radius: 999px; font-size: 0.76rem; font-weight: 700; }
    .status-badge.EXITO { background: #dcfce7; color: #166534; }
    .status-badge.ERROR { background: #fee2e2; color: #991b1b; }
    .status-badge.EN_PROCESO { background: #dbeafe; color: #1e40af; }
    .download-link {
      display: inline-block;
      background: var(--accent-light);
      color: var(--primary-dark);
      border: 1px solid #fcd34d;
      padding: 0.3rem 0.65rem;
      border-radius: 8px;
      font-weight: 700;
      font-size: 0.82rem;
      text-decoration: none;
    }
    .download-link:hover { background: #fde68a; }
    .empty { text-align: center; color: var(--muted); padding: 2.5rem; }
  `]
})
export class PanelRpaComponent implements OnInit {
  private readonly api = inject(ApiService);
  logs = signal<EjecucionRpaLog[]>([]);

  exitososCount = computed(() => this.logs().filter((l) => l.estado === 'EXITO').length);
  erroresCount = computed(() => this.logs().filter((l) => l.estado === 'ERROR').length);

  ngOnInit(): void {
    this.cargarLogs();
  }

  cargarLogs(): void {
    this.api.obtenerLogsRpa().subscribe({
      next: (data) => this.logs.set(data),
      error: () => this.logs.set([])
    });
  }
}
