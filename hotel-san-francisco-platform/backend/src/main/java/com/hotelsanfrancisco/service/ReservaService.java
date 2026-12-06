package com.hotelsanfrancisco.service;

import com.hotelsanfrancisco.dto.CrearReservaRequest;
import com.hotelsanfrancisco.dto.PreCheckinRequest;
import com.hotelsanfrancisco.dto.ReservaResponse;
import com.hotelsanfrancisco.entity.*;
import com.hotelsanfrancisco.repository.HabitacionRepository;
import com.hotelsanfrancisco.repository.HuespedRepository;
import com.hotelsanfrancisco.repository.ReservaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ReservaService {

    private static final BigDecimal PORCENTAJE_ADELANTO = new BigDecimal("0.50");

    private final ReservaRepository reservaRepository;
    private final HabitacionRepository habitacionRepository;
    private final HuespedRepository huespedRepository;

    /**
     * Crea una reserva aplicando bloqueo pesimista (SELECT ... FOR UPDATE) sobre la habitación
     * para garantizar serialización estricta y erradicar el overbooking.
     */
    @Transactional
    public ReservaResponse crearReserva(CrearReservaRequest request) {
        if (!request.fechaCheckout().isAfter(request.fechaCheckin())) {
            throw new IllegalArgumentException("La fecha de check-out debe ser posterior a la fecha de check-in.");
        }
        if (request.fechaCheckin().isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("La fecha de check-in no puede ser en el pasado.");
        }

        // 1. Bloqueo pesimista sobre la habitación (PESSIMISTIC_WRITE)
        Habitacion habitacion = habitacionRepository.findByIdWithPessimisticLock(request.habitacionId())
                .orElseThrow(() -> new IllegalArgumentException("Habitación no encontrada."));

        if (habitacion.getEstado() == EstadoHabitacion.MANTENIMIENTO) {
            throw new IllegalStateException("La habitación " + habitacion.getNumero() + " se encuentra en mantenimiento.");
        }

        // 2. Verificar traslape de fechas bajo el candado transaccional
        boolean existeTraslape = reservaRepository.existsOverlappingReserva(
                habitacion.getId(),
                request.fechaCheckin(),
                request.fechaCheckout()
        );
        if (existeTraslape) {
            throw new IllegalStateException(
                    "Overbooking evitado: la habitación " + habitacion.getNumero() + " ya tiene una reserva en esas fechas."
            );
        }

        // 3. Registrar o actualizar huésped
        Huesped huesped = huespedRepository.findByNumeroDocumento(request.numeroDocumento().trim())
                .orElseGet(() -> Huesped.builder()
                        .tipoDocumento(request.tipoDocumento().trim().toUpperCase())
                        .numeroDocumento(request.numeroDocumento().trim())
                        .build());

        huesped.setNombres(request.nombres().trim());
        huesped.setApellidoPaterno(request.apellidoPaterno().trim());
        huesped.setApellidoMaterno(request.apellidoMaterno() != null ? request.apellidoMaterno().trim() : null);
        huesped.setNacionalidad(request.nacionalidad() != null ? request.nacionalidad().trim() : "PERUANA");
        huesped.setFechaNacimiento(request.fechaNacimiento());
        huesped.setSexo(request.sexo());
        huesped.setEmail(request.email());
        huesped.setTelefono(request.telefono());
        huesped.setNivelConfianzaOcr(request.nivelConfianzaOcr());
        if (request.documentoStorageKey() != null && !request.documentoStorageKey().isBlank()) {
            huesped.setDocumentoStorageKey(request.documentoStorageKey().trim());
        }
        huesped = huespedRepository.save(huesped);

        // 4. Calcular monto total y adelanto obligatorio del 50%
        long noches = ChronoUnit.DAYS.between(request.fechaCheckin(), request.fechaCheckout());
        BigDecimal tarifaNoche = habitacion.getTipoHabitacion().getTarifaNoche();
        BigDecimal montoTotal = tarifaNoche.multiply(BigDecimal.valueOf(noches)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal adelanto = montoTotal.multiply(PORCENTAJE_ADELANTO).setScale(2, RoundingMode.HALF_UP);

        // 5. Persistir reserva y actualizar estado visual si ingresa hoy
        String codigo = "HSF-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Reserva reserva = Reserva.builder()
                .codigoReserva(codigo)
                .habitacion(habitacion)
                .huesped(huesped)
                .fechaCheckin(request.fechaCheckin())
                .fechaCheckout(request.fechaCheckout())
                .estado(EstadoReserva.CONFIRMADA)
                .montoTotal(montoTotal)
                .adelantoRequerido(adelanto)
                .notas(request.notas())
                .build();

        if (request.fechaCheckin().equals(LocalDate.now()) && habitacion.getEstado() == EstadoHabitacion.DISPONIBLE) {
            habitacion.setEstado(EstadoHabitacion.RESERVADA);
            habitacionRepository.save(habitacion);
        }

        reserva = reservaRepository.save(reserva);
        return toResponse(reserva);
    }

    @Transactional(readOnly = true)
    public List<ReservaResponse> listarTodas() {
        return reservaRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ReservaResponse actualizarEstadoReserva(Long id, EstadoReserva nuevoEstado) {
        Reserva reserva = reservaRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Reserva no encontrada."));
        reserva.setEstado(nuevoEstado);

        Habitacion habitacion = reserva.getHabitacion();
        if (nuevoEstado == EstadoReserva.CHECKIN) {
            habitacion.setEstado(EstadoHabitacion.OCUPADA);
        } else if (nuevoEstado == EstadoReserva.CHECKOUT) {
            habitacion.setEstado(EstadoHabitacion.EN_LIMPIEZA);
        } else if (nuevoEstado == EstadoReserva.CANCELADA && habitacion.getEstado() == EstadoHabitacion.RESERVADA) {
            habitacion.setEstado(EstadoHabitacion.DISPONIBLE);
        }
        habitacionRepository.save(habitacion);

        return toResponse(reservaRepository.save(reserva));
    }

    @Transactional(readOnly = true)
    public ReservaResponse obtenerPorCodigo(String codigoReserva) {
        Reserva reserva = reservaRepository.findByCodigoReserva(codigoReserva.trim().toUpperCase())
                .orElseThrow(() -> new IllegalArgumentException("Reserva no encontrada para el código: " + codigoReserva));
        return toResponse(reserva);
    }

    @Transactional
    public ReservaResponse completarPreCheckin(String codigoReserva, PreCheckinRequest request) {
        Reserva reserva = reservaRepository.findByCodigoReserva(codigoReserva.trim().toUpperCase())
                .orElseThrow(() -> new IllegalArgumentException("Reserva no encontrada para el código: " + codigoReserva));

        if (reserva.getEstado() == EstadoReserva.CANCELADA || reserva.getEstado() == EstadoReserva.CHECKOUT) {
            throw new IllegalStateException("La reserva " + reserva.getCodigoReserva() + " no admite pre-check-in en estado " + reserva.getEstado());
        }

        Huesped huesped = reserva.getHuesped();
        huesped.setTipoDocumento(request.tipoDocumento().trim().toUpperCase());
        huesped.setNumeroDocumento(request.numeroDocumento().trim());
        huesped.setNombres(request.nombres().trim());
        huesped.setApellidoPaterno(request.apellidoPaterno().trim());
        huesped.setApellidoMaterno(request.apellidoMaterno() != null ? request.apellidoMaterno().trim() : null);
        if (request.nacionalidad() != null && !request.nacionalidad().isBlank()) {
            huesped.setNacionalidad(request.nacionalidad().trim().toUpperCase());
        }
        if (request.fechaNacimiento() != null) {
            huesped.setFechaNacimiento(request.fechaNacimiento());
        }
        if (request.sexo() != null && !request.sexo().isBlank()) {
            huesped.setSexo(request.sexo().trim().toUpperCase());
        }
        if (request.nivelConfianzaOcr() != null) {
            huesped.setNivelConfianzaOcr(request.nivelConfianzaOcr());
        }
        if (request.documentoStorageKey() != null && !request.documentoStorageKey().isBlank()) {
            huesped.setDocumentoStorageKey(request.documentoStorageKey().trim());
        }
        huespedRepository.save(huesped);

        reserva.setEstado(EstadoReserva.PRE_REGISTRADO);
        return toResponse(reservaRepository.save(reserva));
    }

    private ReservaResponse toResponse(Reserva r) {
        String nombreCompleto = (r.getHuesped().getNombres() + " " + r.getHuesped().getApellidoPaterno()
                + (r.getHuesped().getApellidoMaterno() != null ? " " + r.getHuesped().getApellidoMaterno() : "")).trim();
        return new ReservaResponse(
                r.getId(),
                r.getCodigoReserva(),
                r.getHabitacion().getNumero(),
                r.getHabitacion().getTipoHabitacion().getNombre(),
                nombreCompleto,
                r.getHuesped().getNumeroDocumento(),
                r.getFechaCheckin(),
                r.getFechaCheckout(),
                r.getEstado(),
                r.getMontoTotal(),
                r.getAdelantoRequerido(),
                r.getHuesped().getDocumentoStorageKey(),
                r.getCreatedAt()
        );
    }
}
