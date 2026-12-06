-- ==============================================================================
-- V4__add_documento_storage_key.sql
-- Almacena la ruta del documento DNI/Pasaporte subido en Cloud Storage
-- ==============================================================================

ALTER TABLE huespedes
    ADD COLUMN IF NOT EXISTS documento_storage_key VARCHAR(255);
