package com.hotelsanfrancisco.controller;

import com.hotelsanfrancisco.dto.CrearReservaRequest;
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

    @PatchMapping("/{id}/estado")
    @Operation(summary = "Actualizar estado de reserva (CHECKIN, CHECKOUT, CANCELADA)")
    public ResponseEntity<ReservaResponse> actualizarEstado(
            @PathVariable Long id,
            @RequestParam EstadoReserva estado
    ) {
        return ResponseEntity.ok(reservaService.actualizarEstadoReserva(id, estado));
    }
}
