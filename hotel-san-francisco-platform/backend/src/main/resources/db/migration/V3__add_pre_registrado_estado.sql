-- ==============================================================================
-- V3__add_pre_registrado_estado.sql
-- Agrega el estado PRE_REGISTRADO para el flujo RPA de Pre-Check-In con OCR
-- ==============================================================================

ALTER TABLE reservas DROP CONSTRAINT IF EXISTS chk_estado_reserva;

ALTER TABLE reservas ADD CONSTRAINT chk_estado_reserva CHECK (
    estado IN ('PENDIENTE', 'CONFIRMADA', 'PRE_REGISTRADO', 'CHECKIN', 'CHECKOUT', 'CANCELADA')
);
