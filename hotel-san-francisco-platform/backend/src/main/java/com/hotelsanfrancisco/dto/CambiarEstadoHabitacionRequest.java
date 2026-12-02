package com.hotelsanfrancisco.dto;

import com.hotelsanfrancisco.entity.EstadoHabitacion;
import jakarta.validation.constraints.NotNull;

public record CambiarEstadoHabitacionRequest(
        @NotNull(message = "El nuevo estado es obligatorio")
        EstadoHabitacion estado,
        String observaciones
) {}
