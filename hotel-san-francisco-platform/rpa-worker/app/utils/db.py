import os
from contextlib import contextmanager
from typing import Optional

import boto3
from botocore.config import Config
import psycopg
from psycopg.rows import dict_row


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


def get_s3_client():
    """Inicializa el cliente S3 compatible con Google Cloud Storage (XML API / HMAC)."""
    access_key = os.getenv("S3_ACCESS_KEY_ID")
    secret_key = os.getenv("S3_SECRET_ACCESS_KEY")
    if not access_key or not secret_key:
        return None

    endpoint_url = os.getenv("S3_ENDPOINT_URL", "https://storage.googleapis.com")
    region_name = os.getenv("S3_REGION", "southamerica-west1")

    return boto3.client(
        "s3",
        endpoint_url=endpoint_url,
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        region_name=region_name,
        config=Config(signature_version="s3v4"),
    )
