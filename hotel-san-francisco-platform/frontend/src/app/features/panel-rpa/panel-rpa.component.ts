import { Component, OnInit, inject, signal } from '@angular/core';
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
          <h1>Panel de Monitoreo RPA</h1>
          <p class="subtitle">Auditoría de bots Cloud Scheduler (Cierre Nocturno 23:59 y Pre-Check-In 24h)</p>
        </div>
        <button class="btn btn-primary" (click)="cargarLogs()">Refrescar Logs</button>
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
                  Descargar .xlsx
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
    .header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; }
    .subtitle { color: var(--muted); font-size: 0.9rem; }
    .table-wrapper { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { padding: 0.75rem; text-align: left; border-bottom: 1px solid var(--border); }
    th { color: var(--muted); font-weight: 600; }
    .status-badge { padding: 0.2rem 0.55rem; border-radius: 6px; font-size: 0.78rem; font-weight: 700; }
    .status-badge.EXITO { background: #dcfce7; color: #166534; }
    .status-badge.ERROR { background: #fee2e2; color: #991b1b; }
    .status-badge.EN_PROCESO { background: #dbeafe; color: #1e40af; }
    .download-link { color: var(--primary); font-weight: 600; text-decoration: none; }
    .empty { text-align: center; color: var(--muted); padding: 2rem; }
  `]
})
export class PanelRpaComponent implements OnInit {
  private readonly api = inject(ApiService);
  logs = signal<EjecucionRpaLog[]>([]);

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
