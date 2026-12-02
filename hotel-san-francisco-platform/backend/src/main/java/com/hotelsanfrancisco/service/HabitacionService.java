package com.hotelsanfrancisco.service;

import com.hotelsanfrancisco.dto.HabitacionDto;
import com.hotelsanfrancisco.entity.EstadoHabitacion;
import com.hotelsanfrancisco.entity.Habitacion;
import com.hotelsanfrancisco.entity.TipoHabitacion;
import com.hotelsanfrancisco.repository.HabitacionRepository;
import com.hotelsanfrancisco.repository.TipoHabitacionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class HabitacionService {

    private final HabitacionRepository habitacionRepository;
    private final TipoHabitacionRepository tipoHabitacionRepository;

    @Transactional(readOnly = true)
    public List<HabitacionDto> listarTodasParaTablero() {
        return habitacionRepository.findAllByOrderByPisoAscNumeroAsc()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<HabitacionDto> buscarDisponibles(LocalDate fechaCheckin, LocalDate fechaCheckout, String tipo) {
        if (fechaCheckin == null || fechaCheckout == null || !fechaCheckout.isAfter(fechaCheckin)) {
            throw new IllegalArgumentException("El rango de fechas es inválido: fechaCheckout debe ser posterior a fechaCheckin.");
        }
        String tipoFiltro = (tipo != null && !tipo.isBlank()) ? tipo.trim() : null;
        return habitacionRepository.findDisponiblesEnFechas(fechaCheckin, fechaCheckout, tipoFiltro)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TipoHabitacion> listarTarifasOficiales() {
        return tipoHabitacionRepository.findAll();
    }

    @Transactional
    public HabitacionDto cambiarEstado(Long habitacionId, EstadoHabitacion nuevoEstado, String observaciones) {
        Habitacion habitacion = habitacionRepository.findById(habitacionId)
                .orElseThrow(() -> new IllegalArgumentException("Habitación no encontrada con ID: " + habitacionId));
        habitacion.setEstado(nuevoEstado);
        if (observaciones != null) {
            habitacion.setObservaciones(observaciones);
        }
        return toDto(habitacionRepository.save(habitacion));
    }

    private HabitacionDto toDto(Habitacion h) {
        return new HabitacionDto(
                h.getId(),
                h.getNumero(),
                h.getPiso(),
                h.getEstado(),
                h.getTipoHabitacion().getNombre(),
                h.getTipoHabitacion().getDescripcion(),
                h.getTipoHabitacion().getTarifaNoche(),
                h.getTipoHabitacion().getCapacidadMaxima(),
                h.getObservaciones()
        );
    }
}
