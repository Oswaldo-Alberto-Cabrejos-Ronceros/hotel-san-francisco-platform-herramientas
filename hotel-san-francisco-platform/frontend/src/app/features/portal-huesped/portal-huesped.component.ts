import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, HabitacionDto, ReservaResponse } from '../../core/api.service';

interface ChatMessage {
  remitente: 'usuario' | 'pisco';
  texto: string;
}

@Component({
  selector: 'app-portal-huesped',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="hero">
      <div class="hero-content">
        <span class="badge">Cercado de Ica, Perú</span>
        <h1>Hotel "San Francisco"</h1>
        <p>Hospitalidad iqueña a pasos de la Plaza de Armas. Check-in 14:00 | Check-out 12:00.</p>
      </div>
    </section>

    <div class="container">
      <!-- Buscador de Disponibilidad -->
      <div class="card search-box">
        <h2>Buscar Habitaciones Disponibles</h2>
        <form (ngSubmit)="buscar()" class="search-grid">
          <div class="field">
            <label>Check-in</label>
            <input type="date" [(ngModel)]="fechaCheckin" name="fechaCheckin" required>
          </div>
          <div class="field">
            <label>Check-out</label>
            <input type="date" [(ngModel)]="fechaCheckout" name="fechaCheckout" required>
          </div>
          <div class="field">
            <label>Categoría</label>
            <select [(ngModel)]="tipoFiltro" name="tipoFiltro">
              <option value="">Todas las categorías</option>
              <option value="Simple">Simple (S/ 60)</option>
              <option value="Matrimonial">Matrimonial (S/ 80)</option>
              <option value="Doble">Doble (S/ 100)</option>
              <option value="Suite Junior">Suite Junior (S/ 180)</option>
              <option value="Suite Ejecutiva">Suite Ejecutiva (S/ 250)</option>
            </select>
          </div>
          <div class="field action-field">
            <button type="submit" class="btn btn-primary" [disabled]="buscando()">
              {{ buscando() ? 'Buscando...' : 'Consultar Disponibilidad' }}
            </button>
          </div>
        </form>
        <p *ngIf="errorMsg()" class="error-text">{{ errorMsg() }}</p>
      </div>

      <!-- Resultados -->
      <div *ngIf="habitaciones().length > 0" class="rooms-grid">
        <div *ngFor="let hab of habitaciones()" class="card room-card">
          <div class="room-header">
            <span class="room-type">{{ hab.tipoNombre }}</span>
            <span class="room-num">Hab. {{ hab.numero }} (Piso {{ hab.piso }})</span>
          </div>
          <p class="room-desc">{{ hab.tipoDescripcion }}</p>
          <div class="room-footer">
            <div>
              <strong class="price">S/ {{ hab.tarifaNoche | number:'1.2-2' }}</strong>
              <span class="per-night"> / noche</span>
            </div>
            <button class="btn btn-primary" (click)="seleccionarHabitacion(hab)">Reservar</button>
          </div>
        </div>
      </div>

      <!-- Modal / Formulario de Reserva con OCR -->
      <div *ngIf="habitacionSeleccionada()" class="card booking-panel">
        <div class="booking-header">
          <h3>Reservar Habitación {{ habitacionSeleccionada()?.numero }} ({{ habitacionSeleccionada()?.tipoNombre }})</h3>
          <button class="btn btn-secondary" (click)="habitacionSeleccionada.set(null)">Cerrar</button>
        </div>

        <div class="ocr-box">
          <label class="ocr-label">Pre-Check-In Inteligente (OCR DNI / Pasaporte con Gemini Vision):</label>
          <input type="file" accept="image/*" (change)="onFileSelected($event)">
          <span *ngIf="procesandoOcr()" class="muted">Extrayendo datos del documento...</span>
          <span *ngIf="confianzaOcr() !== null" class="ocr-ok">
            Datos completados (Confianza OCR: {{ confianzaOcr() }}%)
          </span>
        </div>

        <form (ngSubmit)="confirmarReserva()" class="booking-form">
          <div class="field">
            <label>Tipo Documento</label>
            <select [(ngModel)]="reservaForm.tipoDocumento" name="tipoDocumento" required>
              <option value="DNI">DNI</option>
              <option value="PASAPORTE">Pasaporte</option>
              <option value="CARNET_EXTRANJERIA">Carné de Extranjería</option>
            </select>
          </div>
          <div class="field">
            <label>N° Documento</label>
            <input type="text" [(ngModel)]="reservaForm.numeroDocumento" name="numeroDocumento" required>
          </div>
          <div class="field">
            <label>Nombres</label>
            <input type="text" [(ngModel)]="reservaForm.nombres" name="nombres" required>
          </div>
          <div class="field">
            <label>Apellido Paterno</label>
            <input type="text" [(ngModel)]="reservaForm.apellidoPaterno" name="apellidoPaterno" required>
          </div>
          <div class="field">
            <label>Apellido Materno</label>
            <input type="text" [(ngModel)]="reservaForm.apellidoMaterno" name="apellidoMaterno">
          </div>
          <div class="field">
            <label>Correo Electrónico</label>
            <input type="email" [(ngModel)]="reservaForm.email" name="email">
          </div>
          <div class="field">
            <label>Teléfono</label>
            <input type="text" [(ngModel)]="reservaForm.telefono" name="telefono">
          </div>
          <div class="field action-field">
            <button type="submit" class="btn btn-primary" [disabled]="creandoReserva()">
              {{ creandoReserva() ? 'Procesando...' : 'Confirmar Reserva (50% adelanto)' }}
            </button>
          </div>
        </form>
      </div>

      <!-- Confirmación -->
      <div *ngIf="reservaConfirmada()" class="card success-banner">
        <h3>Reserva Confirmada: {{ reservaConfirmada()?.codigoReserva }}</h3>
        <p>
          Habitación {{ reservaConfirmada()?.habitacionNumero }} ({{ reservaConfirmada()?.tipoHabitacion }})
          del {{ reservaConfirmada()?.fechaCheckin }} al {{ reservaConfirmada()?.fechaCheckout }}.
        </p>
        <p>
          <strong>Monto Total:</strong> S/ {{ reservaConfirmada()?.montoTotal | number:'1.2-2' }} |
          <strong>Adelanto Requerido (50%):</strong> S/ {{ reservaConfirmada()?.adelantoRequerido | number:'1.2-2' }}
        </p>
      </div>
    </div>

    <!-- Widget Flotante Concierge Virtual "Pisco" -->
    <div class="pisco-widget">
      <button class="pisco-fab" (click)="chatAbierto.set(!chatAbierto())">
        {{ chatAbierto() ? 'Cerrar Pisco' : 'Chat con Pisco (IA)' }}
      </button>

      <div *ngIf="chatAbierto()" class="pisco-window card">
        <div class="pisco-header">
          <div>
            <strong>Pisco - Concierge Virtual</strong>
            <small>Hotel San Francisco • Ica</small>
          </div>
        </div>

        <div class="pisco-messages">
          <div *ngFor="let m of mensajesChat()" [class]="'msg ' + m.remitente">
            {{ m.texto }}
          </div>
          <div *ngIf="enviandoChat()" class="msg pisco">Escribiendo...</div>
        </div>

        <form (ngSubmit)="enviarChat()" class="pisco-input">
          <input
            type="text"
            [(ngModel)]="mensajeUsuario"
            name="mensajeUsuario"
            placeholder="Pregunta por tarifas, disponibilidad o Huacachina..."
            required>
          <button type="submit" class="btn btn-primary" [disabled]="enviandoChat()">Enviar</button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .hero {
      background: linear-gradient(135deg, #5c2d0c, #8b4513);
      color: #fff;
      padding: 2.5rem 1.5rem;
      text-align: center;
    }
    .badge {
      background: rgba(255,255,255,0.2);
      padding: 0.25rem 0.75rem;
      border-radius: 999px;
      font-size: 0.8rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .hero h1 { font-size: 2rem; margin: 0.5rem 0; }
    .search-box { margin-top: -1.5rem; margin-bottom: 1.5rem; }
    .search-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
      margin-top: 1rem;
      align-items: end;
    }
    .field { display: flex; flex-direction: column; gap: 0.35rem; }
    .field label { font-size: 0.85rem; font-weight: 600; color: var(--muted); }
    .field input, .field select {
      padding: 0.55rem 0.75rem;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 0.95rem;
    }
    .rooms-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .room-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; }
    .room-type { font-weight: 700; color: var(--primary); font-size: 1.1rem; }
    .room-num { font-size: 0.85rem; background: #f1f5f9; padding: 0.2rem 0.5rem; border-radius: 6px; }
    .room-desc { font-size: 0.9rem; color: var(--muted); margin-bottom: 1rem; min-height: 2.5rem; }
    .room-footer { display: flex; justify-content: space-between; align-items: center; }
    .price { font-size: 1.2rem; color: var(--text); }
    .per-night { font-size: 0.85rem; color: var(--muted); }
    .booking-panel { margin-bottom: 1.5rem; border: 2px solid var(--primary); }
    .booking-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .ocr-box {
      background: #fef3c7;
      padding: 0.75rem 1rem;
      border-radius: 8px;
      margin-bottom: 1rem;
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      align-items: center;
    }
    .ocr-label { font-weight: 600; font-size: 0.85rem; }
    .ocr-ok { color: #15803d; font-weight: 600; font-size: 0.85rem; }
    .booking-form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
      align-items: end;
    }
    .success-banner { background: #dcfce7; border-color: #22c55e; margin-bottom: 1.5rem; }
    .error-text { color: #dc2626; margin-top: 0.75rem; font-size: 0.9rem; }
    .pisco-widget { position: fixed; bottom: 1.5rem; right: 1.5rem; z-index: 1000; display: flex; flex-direction: column; align-items: flex-end; gap: 0.75rem; }
    .pisco-fab {
      background: var(--accent);
      color: #fff;
      border: none;
      border-radius: 999px;
      padding: 0.85rem 1.35rem;
      font-weight: 700;
      box-shadow: 0 4px 14px rgba(0,0,0,0.2);
      cursor: pointer;
    }
    .pisco-window { width: 340px; max-width: 90vw; padding: 0; overflow: hidden; display: flex; flex-direction: column; height: 420px; }
    .pisco-header { background: var(--primary); color: #fff; padding: 0.85rem 1rem; }
    .pisco-header small { display: block; opacity: 0.85; font-size: 0.75rem; }
    .pisco-messages { flex: 1; padding: 0.85rem; overflow-y: auto; display: flex; flex-direction: column; gap: 0.6rem; background: #f8fafc; }
    .msg { padding: 0.6rem 0.8rem; border-radius: 10px; font-size: 0.88rem; max-width: 85%; white-space: pre-wrap; }
    .msg.pisco { background: #e2e8f0; align-self: flex-start; }
    .msg.usuario { background: var(--primary); color: #fff; align-self: flex-end; }
    .pisco-input { display: flex; gap: 0.5rem; padding: 0.65rem; border-top: 1px solid var(--border); background: #fff; }
    .pisco-input input { flex: 1; padding: 0.5rem; border: 1px solid var(--border); border-radius: 6px; }
  `]
})
export class PortalHuespedComponent {
  private readonly api = inject(ApiService);

  fechaCheckin = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  fechaCheckout = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];
  tipoFiltro = '';

  buscando = signal(false);
  creandoReserva = signal(false);
  procesandoOcr = signal(false);
  confianzaOcr = signal<number | null>(null);
  errorMsg = signal('');
  habitaciones = signal<HabitacionDto[]>([]);
  habitacionSeleccionada = signal<HabitacionDto | null>(null);
  reservaConfirmada = signal<ReservaResponse | null>(null);

  chatAbierto = signal(false);
  enviandoChat = signal(false);
  mensajeUsuario = '';
  mensajesChat = signal<ChatMessage[]>([
    { remitente: 'pisco', texto: '¡Hola! Soy Pisco, tu Concierge Virtual en el Hotel San Francisco (Ica). ¿En qué idioma o fecha puedo ayudarte?' }
  ]);

  reservaForm = {
    tipoDocumento: 'DNI',
    numeroDocumento: '',
    nombres: '',
    apellidoPaterno: '',
    apellidoMaterno: '',
    nacionalidad: 'PERUANA',
    fechaNacimiento: '',
    sexo: '',
    email: '',
    telefono: ''
  };

  buscar(): void {
    this.errorMsg.set('');
    this.buscando.set(true);
    this.api.buscarDisponibilidad(this.fechaCheckin, this.fechaCheckout, this.tipoFiltro).subscribe({
      next: (data) => {
        this.habitaciones.set(data);
        this.buscando.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err.error?.message || 'No se pudo consultar la disponibilidad.');
        this.buscando.set(false);
      }
    });
  }

  seleccionarHabitacion(hab: HabitacionDto): void {
    this.habitacionSeleccionada.set(hab);
    this.reservaConfirmada.set(null);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    this.procesandoOcr.set(true);
    this.api.extraerOcrDocumento(file).subscribe({
      next: (ocr) => {
        this.reservaForm.tipoDocumento = ocr.tipo_documento;
        this.reservaForm.numeroDocumento = ocr.numero_documento;
        this.reservaForm.nombres = ocr.nombres;
        this.reservaForm.apellidoPaterno = ocr.apellido_paterno;
        this.reservaForm.apellidoMaterno = ocr.apellido_materno || '';
        this.reservaForm.nacionalidad = ocr.nacionalidad;
        this.reservaForm.fechaNacimiento = ocr.fecha_nacimiento || '';
        this.reservaForm.sexo = ocr.sexo || '';
        this.confianzaOcr.set(ocr.nivel_confianza_ocr);
        this.procesandoOcr.set(false);
      },
      error: () => {
        this.errorMsg.set('No se pudo leer el documento con OCR. Puedes completar los campos manualmente.');
        this.procesandoOcr.set(false);
      }
    });
  }

  confirmarReserva(): void {
    const hab = this.habitacionSeleccionada();
    if (!hab) return;
    this.creandoReserva.set(true);
    this.errorMsg.set('');

    this.api.crearReserva({
      habitacionId: hab.id,
      fechaCheckin: this.fechaCheckin,
      fechaCheckout: this.fechaCheckout,
      ...this.reservaForm,
      fechaNacimiento: this.reservaForm.fechaNacimiento || undefined,
      nivelConfianzaOcr: this.confianzaOcr() ?? undefined
    }).subscribe({
      next: (res) => {
        this.reservaConfirmada.set(res);
        this.habitacionSeleccionada.set(null);
        this.creandoReserva.set(false);
        this.buscar();
      },
      error: (err) => {
        this.errorMsg.set(err.error?.message || 'Error al registrar la reserva.');
        this.creandoReserva.set(false);
      }
    });
  }

  enviarChat(): void {
    const texto = this.mensajeUsuario.trim();
    if (!texto) return;
    this.mensajesChat.update((msgs) => [...msgs, { remitente: 'usuario', texto }]);
    this.mensajeUsuario = '';
    this.enviandoChat.set(true);

    this.api.enviarMensajeConcierge(texto).subscribe({
      next: (res) => {
        this.mensajesChat.update((msgs) => [...msgs, { remitente: 'pisco', texto: res.respuesta }]);
        this.enviandoChat.set(false);
      },
      error: () => {
        this.mensajesChat.update((msgs) => [...msgs, { remitente: 'pisco', texto: 'El servicio de Concierge no está disponible en este momento.' }]);
        this.enviandoChat.set(false);
      }
    });
  }
}
