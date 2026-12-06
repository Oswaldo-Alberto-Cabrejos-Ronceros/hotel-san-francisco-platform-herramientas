import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService, HabitacionDto, ReservaResponse } from '../../core/api.service';

interface ChatMessage {
  remitente: 'usuario' | 'pisco';
  texto: string;
}

interface CategoriaDestacada {
  nombre: string;
  tarifa: number;
  capacidad: string;
  detalle: string;
  etiqueta: string;
}

@Component({
  selector: 'app-portal-huesped',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <!-- Hero Temático: Atardecer en las Dunas de Ica y Huacachina -->
    <section class="hero">
      <div class="hero-content">
        <span class="badge">☀ Cercado de Ica • Tierra del Sol Eterno</span>
        <h1>Hotel "San Francisco"</h1>
        <p class="hero-lead">
          Calidez colonial e hospitalidad iqueña a pasos de la Plaza de Armas,
          las bodegas de Pisco y las dunas doradas de Huacachina.
        </p>
        <div class="hero-chips">
          <span class="hero-chip">🏜 A 10 min de Huacachina</span>
          <span class="hero-chip">🍇 Ruta del Pisco y Viñedos</span>
          <span class="hero-chip">🕑 Check-in 14:00 • Check-out 12:00</span>
        </div>
      </div>

      <!-- Silueta SVG de Dunas de Ica, Sol y Palmeras -->
      <svg class="hero-dunes" viewBox="0 0 1440 200" preserveAspectRatio="none" aria-hidden="true">
        <circle cx="1180" cy="65" r="46" fill="#FDE68A" opacity="0.28" />
        <circle cx="1180" cy="65" r="32" fill="#FBBF24" opacity="0.45" />
        <!-- Duna lejana -->
        <path d="M0,130 C240,70 460,155 740,105 C1010,58 1230,130 1440,95 L1440,200 L0,200 Z" fill="#9A3412" opacity="0.55" />
        <!-- Duna media -->
        <path d="M0,158 C310,110 560,185 880,132 C1120,92 1290,155 1440,135 L1440,200 L0,200 Z" fill="#7C2D12" opacity="0.82" />
        <!-- Duna frontal color arena -->
        <path d="M0,185 C340,145 640,198 1020,162 C1220,144 1340,174 1440,168 L1440,200 L0,200 Z" fill="#FAF5EC" />
        <!-- Palmeras estilizadas del oasis -->
        <g transform="translate(175, 92)" fill="#1F1612" opacity="0.65">
          <path d="M12,70 Q16,35 10,8 L14,8 Q21,35 17,70 Z" />
          <path d="M12,10 C-2,4 -12,12 -16,22 C-6,17 4,14 12,13 Z" />
          <path d="M12,10 C2,0 18,-6 30,2 C20,4 16,8 12,12 Z" />
          <path d="M13,11 C24,8 34,15 38,26 C27,20 19,16 13,13 Z" />
        </g>
        <g transform="translate(215, 110) scale(0.75)" fill="#1F1612" opacity="0.55">
          <path d="M12,70 Q15,35 10,8 L14,8 Q20,35 17,70 Z" />
          <path d="M12,10 C-2,4 -12,12 -16,22 C-6,17 4,14 12,13 Z" />
          <path d="M12,10 C2,0 18,-6 30,2 C20,4 16,8 12,12 Z" />
          <path d="M13,11 C24,8 34,15 38,26 C27,20 19,16 13,13 Z" />
        </g>
      </svg>
    </section>

    <div class="container">
      <!-- Panel Dedicado de Pre-Check-In Express (desde enlace RPA ?precheckin=CODIGO) -->
      <div *ngIf="reservaPrecheckin()" class="card booking-panel">
        <div class="booking-header">
          <div>
            <span class="eyebrow">Pre-Check-In Express • {{ reservaPrecheckin()?.codigoReserva }}</span>
            <h3>
              Completa tu Pre-Check-In — Habitación {{ reservaPrecheckin()?.habitacionNumero }}
              ({{ reservaPrecheckin()?.tipoHabitacion }})
            </h3>
            <p class="muted">
              Estadía: {{ reservaPrecheckin()?.fechaCheckin }} al {{ reservaPrecheckin()?.fechaCheckout }}
              • Estado actual: <strong>{{ reservaPrecheckin()?.estado }}</strong>
            </p>
          </div>
          <button class="btn btn-secondary" (click)="reservaPrecheckin.set(null)">Cerrar</button>
        </div>

        <div class="ocr-box">
          <div class="ocr-info">
            <span class="ocr-badge">IA Vision + Storage</span>
            <div>
              <strong>Sube la foto de tu DNI o Pasaporte</strong>
              <p>Guardamos temporalmente tu documento en Cloud Storage y extraemos tus datos con Gemini.</p>
            </div>
          </div>
          <div class="ocr-actions">
            <input type="file" accept="image/*" (change)="onFileSelected($event)">
            <span *ngIf="procesandoOcr()" class="muted">Analizando documento con Gemini...</span>
            <span *ngIf="confianzaOcr() !== null" class="ocr-ok">
              ✓ Datos extraídos (Confianza: {{ confianzaOcr() }}%)
            </span>
          </div>
        </div>

        <form (ngSubmit)="enviarPreCheckin()" class="booking-form">
          <div class="field">
            <label>Tipo Documento</label>
            <select [(ngModel)]="reservaForm.tipoDocumento" name="preTipoDoc" required>
              <option value="DNI">DNI</option>
              <option value="PASAPORTE">Pasaporte</option>
              <option value="CARNET_EXTRANJERIA">Carné de Extranjería</option>
            </select>
          </div>
          <div class="field">
            <label>N° Documento</label>
            <input type="text" [(ngModel)]="reservaForm.numeroDocumento" name="preNumDoc" required>
          </div>
          <div class="field">
            <label>Nombres</label>
            <input type="text" [(ngModel)]="reservaForm.nombres" name="preNombres" required>
          </div>
          <div class="field">
            <label>Apellido Paterno</label>
            <input type="text" [(ngModel)]="reservaForm.apellidoPaterno" name="preApPat" required>
          </div>
          <div class="field">
            <label>Apellido Materno</label>
            <input type="text" [(ngModel)]="reservaForm.apellidoMaterno" name="preApMat">
          </div>
          <div class="field action-field">
            <button type="submit" class="btn btn-primary" [disabled]="creandoReserva()">
              {{ creandoReserva() ? 'Registrando...' : 'Confirmar Pre-Check-In' }}
            </button>
          </div>
        </form>
      </div>

      <!-- Buscador de Disponibilidad -->
      <div class="card search-box">
        <div class="section-heading">
          <div>
            <span class="eyebrow">Reserva Directa Sin Intermediarios</span>
            <h2>Encuentra tu Habitación en Ica</h2>
          </div>
          <span class="policy-tag">Adelanto 50% • Confirmación Inmediata</span>
        </div>

        <form (ngSubmit)="buscar()" class="search-grid">
          <div class="field">
            <label>Fecha Check-in</label>
            <input type="date" [(ngModel)]="fechaCheckin" name="fechaCheckin" required>
          </div>
          <div class="field">
            <label>Fecha Check-out</label>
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
            <button type="submit" class="btn btn-primary search-btn" [disabled]="buscando()">
              {{ buscando() ? 'Consultando...' : 'Consultar Disponibilidad' }}
            </button>
          </div>
        </form>
        <p *ngIf="errorMsg()" class="error-text">{{ errorMsg() }}</p>
      </div>

      <!-- Resultados de búsqueda -->
      <div *ngIf="habitaciones().length > 0" class="results-section">
        <div class="results-header">
          <h2>Habitaciones Disponibles ({{ habitaciones().length }})</h2>
          <span class="muted">Del {{ fechaCheckin }} al {{ fechaCheckout }}</span>
        </div>

        <div class="rooms-grid">
          <div *ngFor="let hab of habitaciones()" class="card room-card">
            <div class="room-ribbon">Piso {{ hab.piso }} • Disponible</div>
            <div class="room-header">
              <span class="room-type">{{ hab.tipoNombre }}</span>
              <span class="room-num">Hab. {{ hab.numero }}</span>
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
      </div>

      <!-- Modal / Formulario de Reserva con OCR -->
      <div *ngIf="habitacionSeleccionada()" class="card booking-panel">
        <div class="booking-header">
          <div>
            <span class="eyebrow">Paso Final</span>
            <h3>Reservar Habitación {{ habitacionSeleccionada()?.numero }} ({{ habitacionSeleccionada()?.tipoNombre }})</h3>
          </div>
          <button class="btn btn-secondary" (click)="habitacionSeleccionada.set(null)">Cerrar</button>
        </div>

        <div class="ocr-box">
          <div class="ocr-info">
            <span class="ocr-badge">IA Vision</span>
            <div>
              <strong>Pre-Check-In Inteligente (DNI / Pasaporte)</strong>
              <p>Sube una foto de tu documento y completaremos tus datos automáticamente.</p>
            </div>
          </div>
          <div class="ocr-actions">
            <input type="file" accept="image/*" (change)="onFileSelected($event)">
            <span *ngIf="procesandoOcr()" class="muted">Analizando documento con Gemini...</span>
            <span *ngIf="confianzaOcr() !== null" class="ocr-ok">
              ✓ Datos extraídos (Confianza: {{ confianzaOcr() }}%)
            </span>
          </div>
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
        <div class="success-icon">✓</div>
        <div>
          <h3>¡Reserva Confirmada! Código: {{ reservaConfirmada()?.codigoReserva }}</h3>
          <p>
            Habitación <strong>{{ reservaConfirmada()?.habitacionNumero }}</strong> ({{ reservaConfirmada()?.tipoHabitacion }})
            del <strong>{{ reservaConfirmada()?.fechaCheckin }}</strong> al <strong>{{ reservaConfirmada()?.fechaCheckout }}</strong>.
          </p>
          <p class="success-amounts">
            <span><strong>Monto Total:</strong> S/ {{ reservaConfirmada()?.montoTotal | number:'1.2-2' }}</span>
            <span>•</span>
            <span><strong>Adelanto Requerido (50%):</strong> S/ {{ reservaConfirmada()?.adelantoRequerido | number:'1.2-2' }}</span>
          </p>
        </div>
      </div>

      <!-- Tarifas Oficiales / Categorías -->
      <section class="showcase-section">
        <div class="section-heading">
          <div>
            <span class="eyebrow">Confort & Tradición</span>
            <h2>Nuestras Categorías de Habitaciones</h2>
          </div>
          <span class="muted">Haz clic en una categoría para consultar disponibilidad</span>
        </div>

        <div class="categories-grid">
          <div
            *ngFor="let cat of categoriasDestacadas"
            class="card category-card"
            (click)="filtrarYBuscar(cat.nombre)"
            role="button"
            tabindex="0"
            (keyup.enter)="filtrarYBuscar(cat.nombre)">
            <div class="cat-top">
              <span class="cat-tag">{{ cat.etiqueta }}</span>
              <span class="cat-cap">{{ cat.capacidad }}</span>
            </div>
            <h3>{{ cat.nombre }}</h3>
            <p>{{ cat.detalle }}</p>
            <div class="cat-bottom">
              <span class="cat-price">S/ {{ cat.tarifa }} <small>/ noche</small></span>
              <span class="cat-link">Ver disponibles →</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Experiencias en Ica -->
      <section class="ica-experiences">
        <div class="section-heading">
          <div>
            <span class="eyebrow">Descubre la Región</span>
            <h2>Experiencias Imperdibles en Ica</h2>
          </div>
        </div>

        <div class="exp-grid">
          <div class="card exp-card exp-oasis">
            <span class="exp-icon">🏝️</span>
            <h3>Oasis de Huacachina</h3>
            <p>Paseos en tubulares por las dunas doradas, sandboarding y atardeceres inolvidables a 10 minutos del hotel.</p>
            <button type="button" class="exp-btn" (click)="preguntarAPisco('¿Cómo llegar a la Laguna de Huacachina desde el hotel y qué actividades recomiendas?')">
              Preguntar a Pisco →
            </button>
          </div>

          <div class="card exp-card exp-wine">
            <span class="exp-icon">🍷</span>
            <h3>Ruta del Pisco y Viñedos</h3>
            <p>Degustación de pisco quebranta, vinos artesanales y cachina en las bodegas tradicionales del valle de Ica.</p>
            <button type="button" class="exp-btn" (click)="preguntarAPisco('¿Qué bodegas de Pisco recomiendas visitar en Ica?')">
              Preguntar a Pisco →
            </button>
          </div>

          <div class="card exp-card exp-sun">
            <span class="exp-icon">🏛️</span>
            <h3>Cercado y Gastronomía</h3>
            <p>Plaza de Armas, Santuario del Señor de Luren, tejas iqueñas y carapulcra con sopa seca a pocos pasos.</p>
            <button type="button" class="exp-btn" (click)="preguntarAPisco('¿Qué platos típicos y lugares del Cercado de Ica recomiendas?')">
              Preguntar a Pisco →
            </button>
          </div>
        </div>
      </section>
    </div>

    <!-- Widget Flotante Concierge Virtual "Pisco" -->
    <div class="pisco-widget">
      <button class="pisco-fab" (click)="chatAbierto.set(!chatAbierto())">
        <span class="fab-dot"></span>
        {{ chatAbierto() ? '✕ Cerrar Pisco' : '🍇 Pisco • Concierge IA' }}
      </button>

      <div *ngIf="chatAbierto()" class="pisco-window card">
        <div class="pisco-header">
          <div class="pisco-avatar">🍇</div>
          <div>
            <strong>Pisco — Concierge Virtual</strong>
            <small>Asistente Multilingüe • Hotel San Francisco Ica</small>
          </div>
        </div>

        <div class="pisco-quick">
          <button type="button" (click)="preguntarAPisco('¿Qué habitaciones tienen disponibles para hoy y cuáles son las tarifas?')">Tarifas</button>
          <button type="button" (click)="preguntarAPisco('¿A qué hora es el check-in y check-out?')">Horarios</button>
          <button type="button" (click)="preguntarAPisco('¿Qué tours hay en Huacachina?')">Huacachina</button>
        </div>

        <div class="pisco-messages">
          <div *ngFor="let m of mensajesChat()" [class]="'msg ' + m.remitente">
            {{ m.texto }}
          </div>
          <div *ngIf="enviandoChat()" class="msg pisco typing">Pisco está escribiendo...</div>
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
      position: relative;
      background: linear-gradient(155deg, #24120c 0%, #7c2d12 45%, #d97706 88%, #f59e0b 100%);
      color: #fff;
      padding: 3.4rem 1.5rem 6.5rem;
      text-align: center;
      overflow: hidden;
    }
    .hero-content {
      position: relative;
      z-index: 2;
      max-width: 780px;
      margin: 0 auto;
    }
    .badge {
      display: inline-block;
      background: rgba(254, 243, 199, 0.16);
      border: 1px solid rgba(253, 230, 138, 0.4);
      color: #fde68a;
      padding: 0.32rem 0.95rem;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .hero h1 {
      font-size: clamp(2.2rem, 4.5vw, 3.25rem);
      margin: 0.75rem 0 0.65rem;
      color: #fffdf9;
      text-shadow: 0 4px 18px rgba(31, 22, 18, 0.35);
    }
    .hero-lead {
      font-size: 1.05rem;
      color: #fef3c7;
      max-width: 640px;
      margin: 0 auto 1.25rem;
      opacity: 0.95;
    }
    .hero-chips {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 0.6rem;
    }
    .hero-chip {
      background: rgba(31, 22, 18, 0.42);
      border: 1px solid rgba(255, 255, 255, 0.18);
      backdrop-filter: blur(4px);
      padding: 0.35rem 0.8rem;
      border-radius: 999px;
      font-size: 0.82rem;
      color: #fef3c7;
    }
    .hero-dunes {
      position: absolute;
      left: 0;
      bottom: -1px;
      width: 100%;
      height: 135px;
      z-index: 1;
      pointer-events: none;
    }

    .search-box {
      position: relative;
      z-index: 5;
      margin-top: -3.2rem;
      margin-bottom: 2rem;
      border: 1px solid #e2cfa9;
      box-shadow: var(--shadow-md);
    }
    .section-heading {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }
    .eyebrow {
      display: block;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.09em;
      color: var(--accent);
      margin-bottom: 0.2rem;
    }
    .section-heading h2 {
      font-size: 1.5rem;
      color: var(--espresso);
    }
    .policy-tag {
      background: var(--accent-light);
      color: var(--primary-dark);
      border: 1px solid #fcd34d;
      padding: 0.3rem 0.75rem;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 700;
    }
    .search-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 1rem;
      align-items: end;
    }
    .search-btn { width: 100%; padding: 0.72rem 1.25rem; }
    .field { display: flex; flex-direction: column; gap: 0.35rem; }
    .field label { font-size: 0.82rem; font-weight: 600; color: var(--muted); }
    .field input, .field select {
      padding: 0.62rem 0.8rem;
      border: 1px solid var(--border);
      border-radius: 10px;
      font-size: 0.94rem;
    }

    .results-section { margin-bottom: 2.25rem; }
    .results-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 1rem;
    }
    .rooms-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(285px, 1fr));
      gap: 1.15rem;
    }
    .room-card {
      display: flex;
      flex-direction: column;
      border-top: 4px solid var(--accent);
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .room-card:hover {
      transform: translateY(-3px);
      box-shadow: var(--shadow-md);
    }
    .room-ribbon {
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--oasis);
      margin-bottom: 0.35rem;
    }
    .room-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; }
    .room-type { font-family: 'Playfair Display', Georgia, serif; font-weight: 700; color: var(--primary); font-size: 1.2rem; }
    .room-num { font-size: 0.82rem; font-weight: 600; background: var(--bg-alt); color: var(--text); padding: 0.22rem 0.6rem; border-radius: 999px; }
    .room-desc { font-size: 0.88rem; color: var(--muted); margin-bottom: 1.15rem; flex: 1; }
    .room-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 0.75rem; border-top: 1px dashed var(--border); }
    .price { font-size: 1.25rem; color: var(--espresso); }
    .per-night { font-size: 0.82rem; color: var(--muted); }

    .booking-panel {
      margin-bottom: 2rem;
      border: 2px solid var(--primary);
      box-shadow: var(--shadow-md);
    }
    .booking-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; gap: 1rem; }
    .ocr-box {
      background: linear-gradient(135deg, #fffbeb, #fef3c7);
      border: 1.5px dashed #d97706;
      padding: 1rem;
      border-radius: 12px;
      margin-bottom: 1.25rem;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 1rem;
      align-items: center;
    }
    .ocr-info { display: flex; align-items: center; gap: 0.75rem; }
    .ocr-info p { font-size: 0.82rem; color: var(--muted); margin-top: 0.15rem; }
    .ocr-badge {
      background: var(--primary);
      color: #fff;
      font-size: 0.72rem;
      font-weight: 700;
      padding: 0.25rem 0.55rem;
      border-radius: 6px;
      text-transform: uppercase;
    }
    .ocr-actions { display: flex; flex-direction: column; gap: 0.35rem; }
    .ocr-ok { color: #15803d; font-weight: 700; font-size: 0.84rem; }
    .booking-form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(205px, 1fr));
      gap: 1rem;
      align-items: end;
    }

    .success-banner {
      display: flex;
      align-items: center;
      gap: 1rem;
      background: #ecfdf5;
      border: 1.5px solid #10b981;
      margin-bottom: 2rem;
    }
    .success-icon {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: #10b981;
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.35rem;
      font-weight: 700;
      flex-shrink: 0;
    }
    .success-amounts { display: flex; gap: 0.6rem; flex-wrap: wrap; margin-top: 0.3rem; font-size: 0.92rem; }
    .error-text { color: #b91c1c; margin-top: 0.75rem; font-size: 0.9rem; font-weight: 500; }

    /* Showcase de Categorías */
    .showcase-section { margin: 2.25rem 0; }
    .categories-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(215px, 1fr));
      gap: 1rem;
    }
    .category-card {
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      transition: transform 0.2s, border-color 0.2s, box-shadow 0.2s;
    }
    .category-card:hover {
      transform: translateY(-4px);
      border-color: var(--accent);
      box-shadow: var(--shadow-md);
    }
    .cat-top { display: flex; justify-content: space-between; align-items: center; font-size: 0.75rem; }
    .cat-tag {
      background: #fef3c7;
      color: #9a3412;
      font-weight: 700;
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
    }
    .cat-cap { color: var(--muted); font-weight: 600; }
    .category-card h3 { font-size: 1.15rem; color: var(--espresso); }
    .category-card p { font-size: 0.84rem; color: var(--muted); flex: 1; }
    .cat-bottom {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 0.65rem;
      border-top: 1px solid var(--border);
    }
    .cat-price { font-weight: 700; color: var(--primary); font-size: 1.05rem; }
    .cat-price small { font-weight: 400; color: var(--muted); font-size: 0.78rem; }
    .cat-link { font-size: 0.8rem; font-weight: 700; color: var(--accent); }

    /* Experiencias en Ica */
    .ica-experiences { margin-top: 2.5rem; }
    .exp-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
      gap: 1.15rem;
    }
    .exp-card {
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      border-bottom: 4px solid var(--border);
    }
    .exp-oasis { border-bottom-color: var(--oasis); }
    .exp-wine { border-bottom-color: var(--wine); }
    .exp-sun { border-bottom-color: var(--accent); }
    .exp-icon { font-size: 1.9rem; line-height: 1; }
    .exp-card h3 { font-size: 1.18rem; color: var(--espresso); }
    .exp-card p { font-size: 0.88rem; color: var(--muted); flex: 1; }
    .exp-btn {
      align-self: flex-start;
      background: transparent;
      border: none;
      color: var(--primary);
      font-weight: 700;
      font-size: 0.86rem;
      cursor: pointer;
      padding: 0.25rem 0;
    }
    .exp-btn:hover { color: var(--accent); text-decoration: underline; }

    /* Concierge Pisco */
    .pisco-widget {
      position: fixed;
      bottom: 1.5rem;
      right: 1.5rem;
      z-index: 1000;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 0.75rem;
    }
    .pisco-fab {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      background: linear-gradient(135deg, #6b1d2f, #9a3412);
      color: #fef3c7;
      border: 1.5px solid #f59e0b;
      border-radius: 999px;
      padding: 0.85rem 1.35rem;
      font-weight: 700;
      font-size: 0.92rem;
      box-shadow: 0 8px 24px rgba(107, 29, 47, 0.35);
      cursor: pointer;
      transition: transform 0.2s;
    }
    .pisco-fab:hover { transform: translateY(-2px); }
    .fab-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #34d399;
      box-shadow: 0 0 0 3px rgba(52, 211, 153, 0.25);
    }
    .pisco-window {
      width: 365px;
      max-width: 92vw;
      padding: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      height: 460px;
      border: 1px solid #d6c2a5;
      box-shadow: 0 16px 40px rgba(31, 22, 18, 0.28);
    }
    .pisco-header {
      background: linear-gradient(135deg, #1f1612, #6b1d2f);
      color: #fff;
      padding: 0.9rem 1rem;
      display: flex;
      align-items: center;
      gap: 0.7rem;
    }
    .pisco-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: rgba(245, 158, 11, 0.2);
      border: 1px solid #f59e0b;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
    }
    .pisco-header small { display: block; color: #fde68a; font-size: 0.74rem; }
    .pisco-quick {
      display: flex;
      gap: 0.4rem;
      padding: 0.55rem 0.75rem;
      background: #f5ebd9;
      border-bottom: 1px solid var(--border);
      overflow-x: auto;
    }
    .pisco-quick button {
      background: #fff;
      border: 1px solid #dcc8ab;
      color: var(--primary-dark);
      border-radius: 999px;
      padding: 0.25rem 0.65rem;
      font-size: 0.75rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }
    .pisco-quick button:hover { background: var(--accent-light); border-color: var(--accent); }
    .pisco-messages {
      flex: 1;
      padding: 0.9rem;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      background: #faf5ec;
    }
    .msg { padding: 0.65rem 0.85rem; border-radius: 12px; font-size: 0.87rem; max-width: 85%; white-space: pre-wrap; }
    .msg.pisco { background: #fff; border: 1px solid var(--border); color: var(--text); align-self: flex-start; border-bottom-left-radius: 4px; }
    .msg.usuario { background: linear-gradient(135deg, var(--primary), #b45309); color: #fff; align-self: flex-end; border-bottom-right-radius: 4px; }
    .msg.typing { font-style: italic; color: var(--muted); }
    .pisco-input { display: flex; gap: 0.5rem; padding: 0.7rem; border-top: 1px solid var(--border); background: #fff; }
    .pisco-input input { flex: 1; padding: 0.55rem 0.75rem; border: 1px solid var(--border); border-radius: 8px; }
  `]
})
export class PortalHuespedComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);

  readonly categoriasDestacadas: CategoriaDestacada[] = [
    {
      nombre: 'Simple',
      tarifa: 60,
      capacidad: '1 persona',
      etiqueta: 'Ejecutiva',
      detalle: 'Ideal para viajeros solos: TV cable, Wi-Fi de alta velocidad y baño privado.'
    },
    {
      nombre: 'Matrimonial',
      tarifa: 80,
      capacidad: '2 personas',
      etiqueta: 'Parejas',
      detalle: 'Cama Queen size con ambiente cálido en el corazón del Cercado de Ica.'
    },
    {
      nombre: 'Doble',
      tarifa: 100,
      capacidad: '2 personas',
      etiqueta: 'Amigos / Familia',
      detalle: 'Dos camas de plaza y media, escritorio de trabajo y aire acondicionado.'
    },
    {
      nombre: 'Suite Junior',
      tarifa: 180,
      capacidad: 'Hasta 3 personas',
      etiqueta: 'Confort Plus',
      detalle: 'Amplia suite con sala de estar, minibar y vista panorámica de la ciudad.'
    },
    {
      nombre: 'Suite Ejecutiva',
      tarifa: 250,
      capacidad: 'Hasta 4 personas',
      etiqueta: 'Experiencia VIP',
      detalle: 'Suite de lujo con jacuzzi, sala de reuniones privada y desayuno incluido.'
    }
  ];

  fechaCheckin = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  fechaCheckout = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];
  tipoFiltro = '';

  buscando = signal(false);
  creandoReserva = signal(false);
  procesandoOcr = signal(false);
  confianzaOcr = signal<number | null>(null);
  documentoStorageKey = signal<string | undefined>(undefined);
  errorMsg = signal('');
  habitaciones = signal<HabitacionDto[]>([]);
  habitacionSeleccionada = signal<HabitacionDto | null>(null);
  reservaPrecheckin = signal<ReservaResponse | null>(null);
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

  ngOnInit(): void {
    const codigoPrecheckin = this.route.snapshot.queryParamMap.get('precheckin');
    if (codigoPrecheckin) {
      this.api.obtenerReservaPorCodigo(codigoPrecheckin).subscribe({
        next: (res) => this.reservaPrecheckin.set(res),
        error: () => this.errorMsg.set(`No se encontró la reserva ${codigoPrecheckin} para Pre-Check-In.`)
      });
    }
  }

  enviarPreCheckin(): void {
    const res = this.reservaPrecheckin();
    if (!res) return;
    this.creandoReserva.set(true);
    this.errorMsg.set('');

    this.api.completarPreCheckin(res.codigoReserva, {
      tipoDocumento: this.reservaForm.tipoDocumento,
      numeroDocumento: this.reservaForm.numeroDocumento,
      nombres: this.reservaForm.nombres,
      apellidoPaterno: this.reservaForm.apellidoPaterno,
      apellidoMaterno: this.reservaForm.apellidoMaterno || undefined,
      nacionalidad: this.reservaForm.nacionalidad || undefined,
      fechaNacimiento: this.reservaForm.fechaNacimiento || undefined,
      sexo: this.reservaForm.sexo || undefined,
      nivelConfianzaOcr: this.confianzaOcr() ?? undefined,
      documentoStorageKey: this.documentoStorageKey()
    }).subscribe({
      next: (actualizada) => {
        this.reservaConfirmada.set(actualizada);
        this.reservaPrecheckin.set(null);
        this.creandoReserva.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err.error?.message || 'No se pudo completar el Pre-Check-In.');
        this.creandoReserva.set(false);
      }
    });
  }

  filtrarYBuscar(categoria: string): void {
    this.tipoFiltro = categoria;
    this.buscar();
    window.scrollTo({ top: 260, behavior: 'smooth' });
  }

  preguntarAPisco(pregunta: string): void {
    this.chatAbierto.set(true);
    this.mensajeUsuario = pregunta;
    this.enviarChat();
  }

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
        this.documentoStorageKey.set(ocr.documento_storage_key);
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
      nivelConfianzaOcr: this.confianzaOcr() ?? undefined,
      documentoStorageKey: this.documentoStorageKey()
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
