package com.hotelsanfrancisco.controller;

import com.hotelsanfrancisco.dto.CrearReservaRequest;
import com.hotelsanfrancisco.dto.PreCheckinRequest;
import com.hotelsanfrancisco.dto.ReservaResponse;
import com.hotelsanfrancisco.entity.EstadoReserva;
import com.hotelsanfrancisco.service.ReservaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reservas")
@RequiredArgsConstructor
@Tag(name = "Reservas", description = "Gestión transaccional de reservas con bloqueo pesimista anti-overbooking")
public class ReservaController {

    private final ReservaService reservaService;

    @PostMapping
    @Operation(summary = "Crear reserva (usa SELECT FOR UPDATE para evitar overbooking)")
    public ResponseEntity<ReservaResponse> crearReserva(@Valid @RequestBody CrearReservaRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reservaService.crearReserva(request));
    }

    @GetMapping
    @Operation(summary = "Listar reservas registradas")
    public ResponseEntity<List<ReservaResponse>> listarReservas() {
        return ResponseEntity.ok(reservaService.listarTodas());
    }

    @GetMapping("/codigo/{codigoReserva}")
    @Operation(summary = "Consultar reserva por código para flujo de Pre-Check-In")
    public ResponseEntity<ReservaResponse> obtenerPorCodigo(@PathVariable String codigoReserva) {
        return ResponseEntity.ok(reservaService.obtenerPorCodigo(codigoReserva));
    }

    @PostMapping("/precheckin/{codigoReserva}")
    @Operation(summary = "Completar Pre-Check-In con datos OCR y pasar la reserva a estado PRE_REGISTRADO")
    public ResponseEntity<ReservaResponse> completarPreCheckin(
            @PathVariable String codigoReserva,
            @Valid @RequestBody PreCheckinRequest request
    ) {
        return ResponseEntity.ok(reservaService.completarPreCheckin(codigoReserva, request));
    }

    @PatchMapping("/{id}/estado")
    @Operation(summary = "Actualizar estado de reserva (CHECKIN, CHECKOUT, CANCELADA)")
    public ResponseEntity<ReservaResponse> actualizarEstado(
            @PathVariable Long id,
            @RequestParam EstadoReserva estado
    ) {
        return ResponseEntity.ok(reservaService.actualizarEstadoReserva(id, estado));
    }
}
