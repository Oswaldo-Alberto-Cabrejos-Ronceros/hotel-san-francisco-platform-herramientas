package com.hotelsanfrancisco.repository;

import com.hotelsanfrancisco.entity.EstadoHabitacion;
import com.hotelsanfrancisco.entity.Habitacion;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface HabitacionRepository extends JpaRepository<Habitacion, Long> {

    List<Habitacion> findAllByOrderByPisoAscNumeroAsc();

    List<Habitacion> findByEstado(EstadoHabitacion estado);

    /**
     * Bloqueo pesimista (SELECT ... FOR UPDATE) sobre la fila de habitación
     * durante la creación de una reserva para erradicar el overbooking concurrente.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT h FROM Habitacion h WHERE h.id = :id")
    Optional<Habitacion> findByIdWithPessimisticLock(@Param("id") Long id);

    @Query("""
        SELECT h FROM Habitacion h
        WHERE h.estado <> com.hotelsanfrancisco.entity.EstadoHabitacion.MANTENIMIENTO
          AND (:tipoNombre IS NULL OR LOWER(h.tipoHabitacion.nombre) = LOWER(:tipoNombre))
          AND h.id NOT IN (
              SELECT r.habitacion.id FROM Reserva r
              WHERE r.estado IN (
                  com.hotelsanfrancisco.entity.EstadoReserva.PENDIENTE,
                  com.hotelsanfrancisco.entity.EstadoReserva.CONFIRMADA,
                  com.hotelsanfrancisco.entity.EstadoReserva.CHECKIN
              )
              AND r.fechaCheckin < :fechaCheckout
              AND r.fechaCheckout > :fechaCheckin
          )
        ORDER BY h.tipoHabitacion.tarifaNoche ASC, h.numero ASC
        """)
    List<Habitacion> findDisponiblesEnFechas(
            @Param("fechaCheckin") LocalDate fechaCheckin,
            @Param("fechaCheckout") LocalDate fechaCheckout,
            @Param("tipoNombre") String tipoNombre
    );
}
