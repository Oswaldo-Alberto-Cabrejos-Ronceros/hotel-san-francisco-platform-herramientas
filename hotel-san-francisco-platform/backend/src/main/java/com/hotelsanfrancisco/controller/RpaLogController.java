package com.hotelsanfrancisco.controller;

import com.hotelsanfrancisco.entity.EjecucionRpaLog;
import com.hotelsanfrancisco.repository.EjecucionRpaLogRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/rpa")
@RequiredArgsConstructor
@Tag(name = "Monitor RPA", description = "Consulta de auditoría y reportes generados por el Worker RPA")
public class RpaLogController {

    private final EjecucionRpaLogRepository rpaLogRepository;

    @GetMapping("/logs")
    @Operation(summary = "Obtener últimas 50 ejecuciones de bots RPA")
    public ResponseEntity<List<EjecucionRpaLog>> listarLogs() {
        return ResponseEntity.ok(rpaLogRepository.findTop50ByOrderByEjecutadoEnDesc());
    }
}
