package com.hotelsanfrancisco.dto;

public record AuthResponse(
        String token,
        String username,
        String nombreCompleto,
        String rol,
        long expiresInMs
) {}
