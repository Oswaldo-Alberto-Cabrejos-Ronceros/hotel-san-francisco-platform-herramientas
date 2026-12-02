package com.hotelsanfrancisco.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Entity
@Table(name = "pagos")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Pago {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reserva_id", nullable = false)
    private Reserva reserva;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal monto;

    @Column(name = "metodo_pago", nullable = false, length = 30)
    private String metodoPago;

    @Column(name = "tipo_pago", nullable = false, length = 30)
    private String tipoPago;

    @Column(name = "referencia_operacion", length = 100)
    private String referenciaOperacion;

    @Column(nullable = false, length = 20)
    private String estado = "COMPLETADO";

    @Column(name = "fecha_pago", updatable = false)
    private OffsetDateTime fechaPago;

    @PrePersist
    protected void onCreate() {
        this.fechaPago = OffsetDateTime.now();
        if (this.estado == null) {
            this.estado = "COMPLETADO";
        }
    }
}
