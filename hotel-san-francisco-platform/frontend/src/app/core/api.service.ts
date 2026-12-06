import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type EstadoHabitacion = 'DISPONIBLE' | 'OCUPADA' | 'RESERVADA' | 'EN_LIMPIEZA' | 'MANTENIMIENTO';

export interface HabitacionDto {
  id: number;
  numero: string;
  piso: number;
  estado: EstadoHabitacion;
  tipoNombre: string;
  tipoDescripcion: string;
  tarifaNoche: number;
  capacidadMaxima: number;
  observaciones?: string;
}

export interface CrearReservaPayload {
  habitacionId: number;
  fechaCheckin: string;
  fechaCheckout: string;
  tipoDocumento: string;
  numeroDocumento: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
  nacionalidad?: string;
  fechaNacimiento?: string;
  sexo?: string;
  email?: string;
  telefono?: string;
  nivelConfianzaOcr?: number;
  documentoStorageKey?: string;
  notas?: string;
}

export interface ReservaResponse {
  id: number;
  codigoReserva: string;
  habitacionNumero: string;
  tipoHabitacion: string;
  huespedNombreCompleto: string;
  numeroDocumento: string;
  fechaCheckin: string;
  fechaCheckout: string;
  estado: string;
  montoTotal: number;
  adelantoRequerido: number;
  documentoStorageKey?: string;
}

export interface EjecucionRpaLog {
  id: number;
  botNombre: string;
  estado: 'EXITO' | 'ERROR' | 'EN_PROCESO';
  detalle: string;
  archivoUrl?: string;
  registrosProcesados: number;
  duracionMs: number;
  ejecutadoEn: string;
}

export interface OcrDocumentoResponse {
  tipo_documento: string;
  numero_documento: string;
  nombres: string;
  apellido_paterno: string;
  apellido_materno?: string;
  nacionalidad: string;
  fecha_nacimiento?: string;
  sexo?: string;
  nivel_confianza_ocr: number;
  documento_storage_key?: string;
}

export interface PreCheckinPayload {
  tipoDocumento: string;
  numeroDocumento: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
  nacionalidad?: string;
  fechaNacimiento?: string;
  sexo?: string;
  nivelConfianzaOcr?: number;
  documentoStorageKey?: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  buscarDisponibilidad(fechaCheckin: string, fechaCheckout: string, tipo?: string): Observable<HabitacionDto[]> {
    let params = new HttpParams()
      .set('fechaCheckin', fechaCheckin)
      .set('fechaCheckout', fechaCheckout);
    if (tipo) {
      params = params.set('tipo', tipo);
    }
    return this.http.get<HabitacionDto[]>(`${environment.apiUrl}/habitaciones/disponibles`, { params });
  }

  crearReserva(payload: CrearReservaPayload): Observable<ReservaResponse> {
    return this.http.post<ReservaResponse>(`${environment.apiUrl}/reservas`, payload);
  }

  listarReservas(): Observable<ReservaResponse[]> {
    return this.http.get<ReservaResponse[]>(`${environment.apiUrl}/reservas`);
  }

  actualizarEstadoReserva(id: number, estado: string): Observable<ReservaResponse> {
    const params = new HttpParams().set('estado', estado);
    return this.http.patch<ReservaResponse>(`${environment.apiUrl}/reservas/${id}/estado`, null, { params });
  }

  obtenerReservaPorCodigo(codigoReserva: string): Observable<ReservaResponse> {
    return this.http.get<ReservaResponse>(`${environment.apiUrl}/reservas/codigo/${encodeURIComponent(codigoReserva)}`);
  }

  completarPreCheckin(codigoReserva: string, payload: PreCheckinPayload): Observable<ReservaResponse> {
    return this.http.post<ReservaResponse>(
      `${environment.apiUrl}/reservas/precheckin/${encodeURIComponent(codigoReserva)}`,
      payload
    );
  }

  obtenerTableroHabitaciones(): Observable<HabitacionDto[]> {
    return this.http.get<HabitacionDto[]>(`${environment.apiUrl}/habitaciones`);
  }

  cambiarEstadoHabitacion(id: number, estado: EstadoHabitacion, observaciones?: string): Observable<HabitacionDto> {
    return this.http.patch<HabitacionDto>(`${environment.apiUrl}/habitaciones/${id}/estado`, {
      estado,
      observaciones
    });
  }

  obtenerLogsRpa(): Observable<EjecucionRpaLog[]> {
    return this.http.get<EjecucionRpaLog[]>(`${environment.apiUrl}/rpa/logs`);
  }

  enviarMensajeConcierge(mensaje: string, sessionId = 'web-guest'): Observable<{ respuesta: string }> {
    return this.http.post<{ respuesta: string }>(`${environment.rpaWorkerUrl}/api/concierge/chat`, {
      mensaje,
      session_id: sessionId
    });
  }

  extraerOcrDocumento(file: File): Observable<OcrDocumentoResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<OcrDocumentoResponse>(`${environment.rpaWorkerUrl}/api/ocr/documento`, formData);
  }

  obtenerUrlDocumento(key: string): Observable<{ url: string }> {
    const params = new HttpParams().set('key', key);
    return this.http.get<{ url: string }>(`${environment.rpaWorkerUrl}/api/ocr/documento/url`, { params });
  }
}
