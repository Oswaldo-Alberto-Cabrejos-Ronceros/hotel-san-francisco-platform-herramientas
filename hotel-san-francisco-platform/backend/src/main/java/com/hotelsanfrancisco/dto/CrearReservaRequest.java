package com.hotelsanfrancisco.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record CrearReservaRequest(
        @NotNull(message = "El ID de habitación es obligatorio")
        Long habitacionId,

        @NotNull(message = "La fecha de check-in es obligatoria")
        LocalDate fechaCheckin,

        @NotNull(message = "La fecha de check-out es obligatoria")
        LocalDate fechaCheckout,

        @NotBlank(message = "El tipo de documento es obligatorio")
        String tipoDocumento,

        @NotBlank(message = "El número de documento es obligatorio")
        String numeroDocumento,

        @NotBlank(message = "Los nombres son obligatorios")
        String nombres,

        @NotBlank(message = "El apellido paterno es obligatorio")
        String apellidoPaterno,

        String apellidoMaterno,
        String nacionalidad,
        LocalDate fechaNacimiento,
        String sexo,

        @Email(message = "Formato de correo inválido")
        String email,

        String telefono,
        BigDecimal nivelConfianzaOcr,
        String documentoStorageKey,
        String notas
) {}
