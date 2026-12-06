package com.hotelsanfrancisco;

import com.hotelsanfrancisco.dto.CrearReservaRequest;
import com.hotelsanfrancisco.dto.ReservaResponse;
import com.hotelsanfrancisco.entity.*;
import com.hotelsanfrancisco.repository.HabitacionRepository;
import com.hotelsanfrancisco.repository.HuespedRepository;
import com.hotelsanfrancisco.repository.ReservaRepository;
import com.hotelsanfrancisco.service.ReservaService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReservaServiceTest {

    @Mock
    private ReservaRepository reservaRepository;
    @Mock
    private HabitacionRepository habitacionRepository;
    @Mock
    private HuespedRepository huespedRepository;

    @InjectMocks
    private ReservaService reservaService;

    @Test
    void crearReserva_conBloqueoPesimista_calculaAdelanto50PorCiento() {
        TipoHabitacion tipo = TipoHabitacion.builder()
                .id(2L)
                .nombre("Matrimonial")
                .tarifaNoche(new BigDecimal("80.00"))
                .capacidadMaxima(2)
                .build();

        Habitacion hab = Habitacion.builder()
                .id(4L)
                .numero("104")
                .piso(1)
                .estado(EstadoHabitacion.DISPONIBLE)
                .tipoHabitacion(tipo)
                .build();

        LocalDate checkin = LocalDate.now().plusDays(1);
        LocalDate checkout = LocalDate.now().plusDays(4); // 3 noches * 80 = 240.00

        CrearReservaRequest req = new CrearReservaRequest(
                4L, checkin, checkout, "DNI", "45678912",
                "Carlos", "Mendoza", "Quispe", "PERUANA",
                LocalDate.of(1992, 5, 10), "M", "carlos@example.com", "956123456",
                new BigDecimal("98.50"), null, "Llegada tarde"
        );

        when(habitacionRepository.findByIdWithPessimisticLock(4L)).thenReturn(Optional.of(hab));
        when(reservaRepository.existsOverlappingReserva(4L, checkin, checkout)).thenReturn(false);
        when(huespedRepository.findByNumeroDocumento("45678912")).thenReturn(Optional.empty());
        when(huespedRepository.save(any(Huesped.class))).thenAnswer(inv -> {
            Huesped h = inv.getArgument(0);
            h.setId(10L);
            return h;
        });
        when(reservaRepository.save(any(Reserva.class))).thenAnswer(inv -> {
            Reserva r = inv.getArgument(0);
            r.setId(99L);
            return r;
        });

        ReservaResponse response = reservaService.crearReserva(req);

        assertNotNull(response);
        assertEquals(new BigDecimal("240.00"), response.montoTotal());
        assertEquals(new BigDecimal("120.00"), response.adelantoRequerido());
        verify(habitacionRepository).findByIdWithPessimisticLock(4L);
    }

    @Test
    void crearReserva_cuandoExisteTraslape_lanzaExcepcionAntiOverbooking() {
        Habitacion hab = Habitacion.builder()
                .id(4L)
                .numero("104")
                .estado(EstadoHabitacion.DISPONIBLE)
                .tipoHabitacion(TipoHabitacion.builder().nombre("Matrimonial").tarifaNoche(new BigDecimal("80.00")).build())
                .build();

        LocalDate checkin = LocalDate.now().plusDays(2);
        LocalDate checkout = LocalDate.now().plusDays(3);

        CrearReservaRequest req = new CrearReservaRequest(
                4L, checkin, checkout, "DNI", "45678912",
                "Ana", "Torres", null, "PERUANA", null, "F", null, null, null, null, null
        );

        when(habitacionRepository.findByIdWithPessimisticLock(4L)).thenReturn(Optional.of(hab));
        when(reservaRepository.existsOverlappingReserva(4L, checkin, checkout)).thenReturn(true);

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> reservaService.crearReserva(req));
        assertTrue(ex.getMessage().contains("Overbooking evitado"));
        verify(reservaRepository, never()).save(any());
    }
}
