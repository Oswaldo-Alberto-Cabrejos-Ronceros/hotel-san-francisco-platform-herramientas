package com.hotelsanfrancisco.dto;

import com.hotelsanfrancisco.entity.EstadoReserva;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

public record ReservaResponse(
        Long id,
        String codigoReserva,
        String habitacionNumero,
        String tipoHabitacion,
        String huespedNombreCompleto,
        String numeroDocumento,
        LocalDate fechaCheckin,
        LocalDate fechaCheckout,
        EstadoReserva estado,
        BigDecimal montoTotal,
        BigDecimal adelantoRequerido,
        String documentoStorageKey,
        OffsetDateTime createdAt
) {}
