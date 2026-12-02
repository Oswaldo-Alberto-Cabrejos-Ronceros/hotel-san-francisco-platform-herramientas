package com.hotelsanfrancisco.dto;

import com.hotelsanfrancisco.entity.EstadoHabitacion;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record HabitacionDto(
        Long id,
        String numero,
        Integer piso,
        EstadoHabitacion estado,
        String tipoNombre,
        String tipoDescripcion,
        BigDecimal tarifaNoche,
        Integer capacidadMaxima,
        String observaciones
) {}
