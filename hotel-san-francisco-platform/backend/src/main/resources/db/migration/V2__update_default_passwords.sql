-- ==============================================================================
-- V2__update_default_passwords.sql
-- Actualiza el hash BCrypt de los usuarios iniciales para que coincida con Admin123!
-- ==============================================================================

UPDATE usuarios
SET password_hash = '$2a$10$r83CjRWmA8eoB97ZL4aF5u5ahlz1zRT7TQWVAuHI24Pu4S2f40JMy'
WHERE username IN ('admin', 'recepcion');
