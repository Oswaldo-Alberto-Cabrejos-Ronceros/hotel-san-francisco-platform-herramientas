package com.hotelsanfrancisco.controller;

import com.hotelsanfrancisco.dto.CambiarEstadoHabitacionRequest;
import com.hotelsanfrancisco.dto.HabitacionDto;
import com.hotelsanfrancisco.entity.TipoHabitacion;
import com.hotelsanfrancisco.service.HabitacionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/habitaciones")
@RequiredArgsConstructor
@Tag(name = "Habitaciones", description = "Disponibilidad pública, tarifas oficiales y tablero cromático")
public class HabitacionController {

    private final HabitacionService habitacionService;

    @GetMapping("/tarifas")
    @Operation(summary = "Listar tarifas oficiales por tipo de habitación")
    public ResponseEntity<List<TipoHabitacion>> listarTarifas() {
        return ResponseEntity.ok(habitacionService.listarTarifasOficiales());
    }

    @GetMapping("/disponibles")
    @Operation(summary = "Consultar habitaciones disponibles en un rango de fechas")
    public ResponseEntity<List<HabitacionDto>> buscarDisponibles(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaCheckin,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaCheckout,
            @RequestParam(required = false) String tipo
    ) {
        return ResponseEntity.ok(habitacionService.buscarDisponibles(fechaCheckin, fechaCheckout, tipo));
    }

    @GetMapping
    @Operation(summary = "Listar todas las habitaciones para el Tablero Cromático (Requiere autenticación)")
    public ResponseEntity<List<HabitacionDto>> listarTablero() {
        return ResponseEntity.ok(habitacionService.listarTodasParaTablero());
    }

    @PatchMapping("/{id}/estado")
    @Operation(summary = "Cambiar estado de habitación en el Tablero Cromático")
    public ResponseEntity<HabitacionDto> cambiarEstado(
            @PathVariable Long id,
            @Valid @RequestBody CambiarEstadoHabitacionRequest request
    ) {
        return ResponseEntity.ok(habitacionService.cambiarEstado(id, request.estado(), request.observaciones()));
    }
}
