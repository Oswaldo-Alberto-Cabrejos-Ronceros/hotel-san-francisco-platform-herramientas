package com.hotelsanfrancisco.repository;

import com.hotelsanfrancisco.entity.Reserva;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface ReservaRepository extends JpaRepository<Reserva, Long> {

    Optional<Reserva> findByCodigoReserva(String codigoReserva);

    List<Reserva> findAllByOrderByCreatedAtDesc();

    @Query("""
        SELECT COUNT(r) > 0 FROM Reserva r
        WHERE r.habitacion.id = :habitacionId
          AND r.estado IN (
              com.hotelsanfrancisco.entity.EstadoReserva.PENDIENTE,
              com.hotelsanfrancisco.entity.EstadoReserva.CONFIRMADA,
              com.hotelsanfrancisco.entity.EstadoReserva.PRE_REGISTRADO,
              com.hotelsanfrancisco.entity.EstadoReserva.CHECKIN
          )
          AND r.fechaCheckin < :fechaCheckout
          AND r.fechaCheckout > :fechaCheckin
        """)
    boolean existsOverlappingReserva(
            @Param("habitacionId") Long habitacionId,
            @Param("fechaCheckin") LocalDate fechaCheckin,
            @Param("fechaCheckout") LocalDate fechaCheckout
    );
}
