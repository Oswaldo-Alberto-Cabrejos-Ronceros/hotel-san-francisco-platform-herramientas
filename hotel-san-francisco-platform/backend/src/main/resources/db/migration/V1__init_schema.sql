-- ==============================================================================
-- V1__init_schema.sql
-- Esquema inicial para Hotel "San Francisco" (Cercado de Ica, Perú)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS tipos_habitacion (
    id BIGSERIAL PRIMARY KEY,
    nombre VARCHAR(60) NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    tarifa_noche NUMERIC(10, 2) NOT NULL,
    capacidad_maxima INT NOT NULL DEFAULT 2
);

CREATE TABLE IF NOT EXISTS habitaciones (
    id BIGSERIAL PRIMARY KEY,
    numero VARCHAR(10) NOT NULL UNIQUE,
    piso INT NOT NULL,
    estado VARCHAR(25) NOT NULL DEFAULT 'DISPONIBLE',
    tipo_habitacion_id BIGINT NOT NULL REFERENCES tipos_habitacion(id),
    observaciones VARCHAR(255),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_estado_habitacion CHECK (
        estado IN ('DISPONIBLE', 'OCUPADA', 'RESERVADA', 'EN_LIMPIEZA', 'MANTENIMIENTO')
    )
);

CREATE TABLE IF NOT EXISTS usuarios (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nombre_completo VARCHAR(120) NOT NULL,
    rol VARCHAR(30) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_rol_usuario CHECK (
        rol IN ('ADMIN', 'RECEPCIONISTA', 'LIMPIEZA', 'HUESPED')
    )
);

CREATE TABLE IF NOT EXISTS huespedes (
    id BIGSERIAL PRIMARY KEY,
    tipo_documento VARCHAR(20) NOT NULL,
    numero_documento VARCHAR(30) NOT NULL UNIQUE,
    nombres VARCHAR(100) NOT NULL,
    apellido_paterno VARCHAR(80) NOT NULL,
    apellido_materno VARCHAR(80),
    nacionalidad VARCHAR(60) NOT NULL DEFAULT 'PERUANA',
    fecha_nacimiento DATE,
    sexo VARCHAR(15),
    email VARCHAR(120),
    telefono VARCHAR(30),
    nivel_confianza_ocr NUMERIC(5, 2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reservas (
    id BIGSERIAL PRIMARY KEY,
    codigo_reserva VARCHAR(20) NOT NULL UNIQUE,
    habitacion_id BIGINT NOT NULL REFERENCES habitaciones(id),
    huesped_id BIGINT NOT NULL REFERENCES huespedes(id),
    fecha_checkin DATE NOT NULL,
    fecha_checkout DATE NOT NULL,
    estado VARCHAR(25) NOT NULL DEFAULT 'CONFIRMADA',
    monto_total NUMERIC(10, 2) NOT NULL,
    adelanto_requerido NUMERIC(10, 2) NOT NULL,
    notas VARCHAR(500),
    recordatorio_precheckin_enviado BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_fechas_reserva CHECK (fecha_checkout > fecha_checkin),
    CONSTRAINT chk_estado_reserva CHECK (
        estado IN ('PENDIENTE', 'CONFIRMADA', 'CHECKIN', 'CHECKOUT', 'CANCELADA')
    )
);

CREATE TABLE IF NOT EXISTS pagos (
    id BIGSERIAL PRIMARY KEY,
    reserva_id BIGINT NOT NULL REFERENCES reservas(id),
    monto NUMERIC(10, 2) NOT NULL,
    metodo_pago VARCHAR(30) NOT NULL,
    tipo_pago VARCHAR(30) NOT NULL,
    referencia_operacion VARCHAR(100),
    estado VARCHAR(20) NOT NULL DEFAULT 'COMPLETADO',
    fecha_pago TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ejecuciones_rpa_logs (
    id BIGSERIAL PRIMARY KEY,
    bot_nombre VARCHAR(80) NOT NULL,
    estado VARCHAR(20) NOT NULL,
    detalle TEXT,
    archivo_url TEXT,
    registros_procesados INT NOT NULL DEFAULT 0,
    duracion_ms BIGINT NOT NULL DEFAULT 0,
    ejecutado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_estado_rpa CHECK (estado IN ('EXITO', 'ERROR', 'EN_PROCESO'))
);

CREATE TABLE IF NOT EXISTS concierge_conversaciones (
    id BIGSERIAL PRIMARY KEY,
    session_id VARCHAR(80) NOT NULL,
    idioma VARCHAR(10) NOT NULL DEFAULT 'es',
    mensaje_usuario TEXT NOT NULL,
    respuesta_ia TEXT NOT NULL,
    herramienta_invocada VARCHAR(80),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para acelerar consultas de disponibilidad y RPA
CREATE INDEX IF NOT EXISTS idx_reservas_habitacion_fechas
    ON reservas (habitacion_id, fecha_checkin, fecha_checkout, estado);
CREATE INDEX IF NOT EXISTS idx_rpa_logs_ejecutado_en
    ON ejecuciones_rpa_logs (ejecutado_en DESC);

-- ==============================================================================
-- Datos iniciales oficiales: Tarifas Hotel "San Francisco" (Soles - PEN)
-- ==============================================================================
INSERT INTO tipos_habitacion (nombre, descripcion, tarifa_noche, capacidad_maxima) VALUES
('Simple', 'Habitación confortable para 1 persona con TV cable, Wi-Fi y baño privado.', 60.00, 1),
('Matrimonial', 'Habitación con cama Queen size ideal para parejas en el corazón de Ica.', 80.00, 2),
('Doble', 'Habitación con dos camas de plaza y media, escritorio y aire acondicionado.', 100.00, 2),
('Suite Junior', 'Amplia suite con sala de estar, minibar y vista panorámica.', 180.00, 3),
('Suite Ejecutiva', 'Suite de lujo con jacuzzi, sala de reuniones privada y desayuno incluido.', 250.00, 4)
ON CONFLICT (nombre) DO NOTHING;

-- Habitaciones iniciales del hotel (Pisos 1, 2 y 3)
INSERT INTO habitaciones (numero, piso, estado, tipo_habitacion_id)
SELECT '101', 1, 'DISPONIBLE', id FROM tipos_habitacion WHERE nombre = 'Simple'
ON CONFLICT (numero) DO NOTHING;
INSERT INTO habitaciones (numero, piso, estado, tipo_habitacion_id)
SELECT '102', 1, 'OCUPADA', id FROM tipos_habitacion WHERE nombre = 'Simple'
ON CONFLICT (numero) DO NOTHING;
INSERT INTO habitaciones (numero, piso, estado, tipo_habitacion_id)
SELECT '103', 1, 'EN_LIMPIEZA', id FROM tipos_habitacion WHERE nombre = 'Matrimonial'
ON CONFLICT (numero) DO NOTHING;
INSERT INTO habitaciones (numero, piso, estado, tipo_habitacion_id)
SELECT '104', 1, 'DISPONIBLE', id FROM tipos_habitacion WHERE nombre = 'Matrimonial'
ON CONFLICT (numero) DO NOTHING;
INSERT INTO habitaciones (numero, piso, estado, tipo_habitacion_id)
SELECT '201', 2, 'RESERVADA', id FROM tipos_habitacion WHERE nombre = 'Doble'
ON CONFLICT (numero) DO NOTHING;
INSERT INTO habitaciones (numero, piso, estado, tipo_habitacion_id)
SELECT '202', 2, 'DISPONIBLE', id FROM tipos_habitacion WHERE nombre = 'Doble'
ON CONFLICT (numero) DO NOTHING;
INSERT INTO habitaciones (numero, piso, estado, tipo_habitacion_id)
SELECT '203', 2, 'MANTENIMIENTO', id FROM tipos_habitacion WHERE nombre = 'Suite Junior'
ON CONFLICT (numero) DO NOTHING;
INSERT INTO habitaciones (numero, piso, estado, tipo_habitacion_id)
SELECT '301', 3, 'DISPONIBLE', id FROM tipos_habitacion WHERE nombre = 'Suite Ejecutiva'
ON CONFLICT (numero) DO NOTHING;

-- Usuario administrador y recepcionista por defecto (password: Admin123! hash BCrypt)
INSERT INTO usuarios (username, email, password_hash, nombre_completo, rol) VALUES
('admin', 'admin@hotelsanfranciscoica.pe', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Administrador General', 'ADMIN'),
('recepcion', 'recepcion@hotelsanfranciscoica.pe', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Recepción Turno Día', 'RECEPCIONISTA')
ON CONFLICT (username) DO NOTHING;
