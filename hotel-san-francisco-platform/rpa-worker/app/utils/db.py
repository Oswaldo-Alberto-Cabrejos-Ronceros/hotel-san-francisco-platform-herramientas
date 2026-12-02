import os
from contextlib import contextmanager
from typing import Optional

import psycopg
from psycopg.rows import dict_row
from supabase import Client, create_client


def get_db_connection():
    """Crea una conexión a PostgreSQL Supabase (PgBouncer Transaction Pooler)."""
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError("La variable de entorno DATABASE_URL no está configurada.")
    # prepare_threshold=None desactiva prepared statements para compatibilidad con PgBouncer
    return psycopg.connect(database_url, row_factory=dict_row, prepare_threshold=None)


@contextmanager
def db_cursor():
    conn = get_db_connection()
    try:
        with conn.cursor() as cur:
            yield cur
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def get_supabase_client() -> Optional[Client]:
    """Inicializa el cliente oficial de Supabase para subir reportes a Storage."""
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        return None
    return create_client(url, key)
