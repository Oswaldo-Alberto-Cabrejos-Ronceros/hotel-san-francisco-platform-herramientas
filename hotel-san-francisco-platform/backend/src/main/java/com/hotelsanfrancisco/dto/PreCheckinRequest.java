package com.hotelsanfrancisco.dto;

import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PreCheckinRequest(
        @NotBlank String tipoDocumento,
        @NotBlank String numeroDocumento,
        @NotBlank String nombres,
        @NotBlank String apellidoPaterno,
        String apellidoMaterno,
        String nacionalidad,
        LocalDate fechaNacimiento,
        String sexo,
        BigDecimal nivelConfianzaOcr,
        String documentoStorageKey
) {}
