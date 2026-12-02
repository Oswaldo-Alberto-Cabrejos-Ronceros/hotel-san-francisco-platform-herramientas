package com.hotelsanfrancisco.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.OffsetDateTime;

@Entity
@Table(name = "ejecuciones_rpa_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EjecucionRpaLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "bot_nombre", nullable = false, length = 80)
    private String botNombre;

    @Column(nullable = false, length = 20)
    private String estado;

    @Column(columnDefinition = "TEXT")
    private String detalle;

    @Column(name = "archivo_url", columnDefinition = "TEXT")
    private String archivoUrl;

    @Column(name = "registros_procesados", nullable = false)
    private Integer registrosProcesados;

    @Column(name = "duracion_ms", nullable = false)
    private Long duracionMs;

    @Column(name = "ejecutado_en")
    private OffsetDateTime ejecutadoEn;
}
