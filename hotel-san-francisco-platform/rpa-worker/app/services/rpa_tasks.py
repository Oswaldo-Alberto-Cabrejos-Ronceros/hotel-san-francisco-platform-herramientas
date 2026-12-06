import io
import os
import smtplib
import time
from datetime import date, datetime, timedelta, timezone
from email.message import EmailMessage
from typing import Any
from zoneinfo import ZoneInfo

import pandas as pd
from fpdf import FPDF

from app.utils.db import db_cursor, get_s3_client


LIMA_TZ = ZoneInfo("America/Lima")


def _hoy_lima() -> date:
    return datetime.now(LIMA_TZ).date()


def _enviar_correo_smtp(
    destinatario: str,
    asunto: str,
    cuerpo: str,
    adjuntos: list[tuple[bytes, str, str, str]] | None = None,
) -> bool:
    """Envía un correo electrónico vía SMTP si las credenciales están configuradas."""
    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER")
    smtp_password = os.getenv("SMTP_PASSWORD")

    if not all([smtp_host, smtp_user, smtp_password, destinatario]):
        return False

    msg = EmailMessage()
    msg["From"] = smtp_user
    msg["To"] = destinatario
    msg["Subject"] = asunto
    msg.set_content(cuerpo)

    for adjunto_bytes, nombre_adjunto, maintype, subtype in (adjuntos or []):
        msg.add_attachment(
            adjunto_bytes,
            maintype=maintype,
            subtype=subtype,
            filename=nombre_adjunto,
        )

    with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
        server.starttls()
        server.login(smtp_user, smtp_password)
        server.send_message(msg)
    return True


def _generar_pdf_cierre(
    hoy: date,
    total_hab: int,
    ocupadas: int,
    en_limpieza: int,
    disponibles: int,
    ingresos_dia: float,
    habitaciones: list[dict[str, Any]],
) -> bytes:
    """Genera el reporte gerencial de cierre nocturno en formato PDF."""
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 15)
    pdf.cell(0, 10, 'Hotel "San Francisco" - Cercado de Ica', ln=True)
    pdf.set_font("Helvetica", "", 11)
    pdf.cell(0, 7, f"Reporte de Cierre Nocturno | Fecha: {hoy.isoformat()}", ln=True)
    pdf.ln(4)

    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 8, "Resumen Gerencial", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(0, 6, f"Total Habitaciones: {total_hab} | Ocupadas: {ocupadas} | En Limpieza: {en_limpieza} | Disponibles: {disponibles}", ln=True)
    pdf.cell(0, 6, f"Ingresos del Dia (PEN): S/ {ingresos_dia:.2f}", ln=True)
    pdf.ln(5)

    pdf.set_font("Helvetica", "B", 10)
    pdf.cell(28, 7, "Habitacion", border=1)
    pdf.cell(20, 7, "Piso", border=1)
    pdf.cell(45, 7, "Tipo", border=1)
    pdf.cell(45, 7, "Estado", border=1)
    pdf.cell(35, 7, "Tarifa (PEN)", border=1, ln=True)

    pdf.set_font("Helvetica", "", 9)
    for hab in habitaciones:
        pdf.cell(28, 6, str(hab.get("numero", "")), border=1)
        pdf.cell(20, 6, str(hab.get("piso", "")), border=1)
        pdf.cell(45, 6, str(hab.get("tipo", ""))[:22], border=1)
        pdf.cell(45, 6, str(hab.get("estado", "")), border=1)
        pdf.cell(35, 6, f"S/ {float(hab.get('tarifa_noche', 0)):.2f}", border=1, ln=True)

    return bytes(pdf.output())


def _subir_reporte_s3(s3_client, bucket: str, storage_path: str, data_bytes: bytes, content_type: str) -> str:
    s3_client.put_object(
        Bucket=bucket,
        Key=storage_path,
        Body=data_bytes,
        ContentType=content_type,
    )
    public_base_url = os.getenv("S3_PUBLIC_BASE_URL")
    if public_base_url:
        return f"{public_base_url.rstrip('/')}/{storage_path}"
    return s3_client.generate_presigned_url(
        "get_object",
        Params={"Bucket": bucket, "Key": storage_path},
        ExpiresIn=604800,
    )


def _registrar_log_rpa(bot_nombre: str, estado: str, detalle: str, archivo_url: str | None, registros: int, duracion_ms: int) -> None:
    with db_cursor() as cur:
        cur.execute(
            """
            INSERT INTO ejecuciones_rpa_logs (bot_nombre, estado, detalle, archivo_url, registros_procesados, duracion_ms, ejecutado_en)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            (bot_nombre, estado, detalle, archivo_url, registros, duracion_ms, datetime.now(timezone.utc)),
        )


def ejecutar_cierre_nocturno() -> dict[str, Any]:
    """Bot RPA Cierre Nocturno (23:59):
    1. Consulta ocupación, habitaciones en limpieza e ingresos del día en Supabase PostgreSQL.
    2. Genera reporte Excel (.xlsx) con pandas + xlsxwriter.
    3. Sube el archivo al bucket 'reportes-gerenciales' en Google Cloud Storage vía API S3.
    4. Registra auditoría en ejecuciones_rpa_logs y envía resumen SMTP a Gerencia.
    """
    inicio = time.perf_counter()
    hoy = _hoy_lima()
    nombre_archivo = f"cierre_nocturno_{hoy.isoformat()}.xlsx"
    nombre_pdf = f"cierre_nocturno_{hoy.isoformat()}.pdf"
    archivo_url: str | None = None
    archivo_pdf_url: str | None = None

    try:
        with db_cursor() as cur:
            cur.execute(
                """
                SELECT h.numero, h.piso, h.estado, t.nombre AS tipo, t.tarifa_noche
                FROM habitaciones h
                JOIN tipos_habitacion t ON h.tipo_habitacion_id = t.id
                ORDER BY h.piso, h.numero
                """
            )
            habitaciones = cur.fetchall()

            cur.execute(
                """
                SELECT COALESCE(SUM(monto), 0) AS ingresos_dia, COUNT(*) AS total_pagos
                FROM pagos
                WHERE DATE(fecha_pago AT TIME ZONE 'America/Lima') = %s
                  AND estado = 'COMPLETADO'
                """,
                (hoy,),
            )
            ingresos_row = cur.fetchone() or {"ingresos_dia": 0, "total_pagos": 0}

        df_hab = pd.DataFrame(habitaciones)
        total_hab = len(df_hab)
        ocupadas = int((df_hab["estado"] == "OCUPADA").sum()) if total_hab else 0
        en_limpieza = int((df_hab["estado"] == "EN_LIMPIEZA").sum()) if total_hab else 0
        disponibles = int((df_hab["estado"] == "DISPONIBLE").sum()) if total_hab else 0
        ingresos_dia = float(ingresos_row["ingresos_dia"])

        resumen_df = pd.DataFrame(
            [
                {
                    "Fecha": hoy.isoformat(),
                    "Total Habitaciones": total_hab,
                    "Ocupadas": ocupadas,
                    "En Limpieza": en_limpieza,
                    "Disponibles": disponibles,
                    "Ingresos del Dia (PEN)": ingresos_dia,
                }
            ]
        )

        excel_buffer = io.BytesIO()
        with pd.ExcelWriter(excel_buffer, engine="xlsxwriter") as writer:
            resumen_df.to_excel(writer, sheet_name="Resumen Gerencial", index=False)
            if not df_hab.empty:
                df_hab.to_excel(writer, sheet_name="Detalle Habitaciones", index=False)
        excel_bytes = excel_buffer.getvalue()
        pdf_bytes = _generar_pdf_cierre(
            hoy=hoy,
            total_hab=total_hab,
            ocupadas=ocupadas,
            en_limpieza=en_limpieza,
            disponibles=disponibles,
            ingresos_dia=ingresos_dia,
            habitaciones=habitaciones,
        )

        s3_client = get_s3_client()
        bucket = os.getenv("S3_STORAGE_BUCKET", "reportes-gerenciales")
        if s3_client:
            base_path = f"{hoy.year}/{hoy.month:02d}"
            archivo_url = _subir_reporte_s3(
                s3_client,
                bucket,
                f"{base_path}/{nombre_archivo}",
                excel_bytes,
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            )
            archivo_pdf_url = _subir_reporte_s3(
                s3_client,
                bucket,
                f"{base_path}/{nombre_pdf}",
                pdf_bytes,
                "application/pdf",
            )

        gerencia_email = os.getenv("GERENCIA_EMAIL", "")
        correo_enviado = _enviar_correo_smtp(
            destinatario=gerencia_email,
            asunto=f"[Hotel San Francisco Ica] Cierre Nocturno {hoy.isoformat()}",
            cuerpo=(
                f"Resumen del Cierre Nocturno ({hoy.isoformat()}):\n"
                f"- Habitaciones Ocupadas: {ocupadas}/{total_hab}\n"
                f"- En Limpieza: {en_limpieza}\n"
                f"- Ingresos del día: S/ {ingresos_dia:.2f}\n"
                f"- Reporte Excel (Storage): {archivo_url or 'Local'}\n"
                f"- Reporte PDF (Storage): {archivo_pdf_url or 'Local'}\n"
            ),
            adjuntos=[
                (excel_bytes, nombre_archivo, "application", "vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
                (pdf_bytes, nombre_pdf, "application", "pdf"),
            ],
        )

        duracion_ms = int((time.perf_counter() - inicio) * 1000)
        detalle = f"Ocupadas: {ocupadas}, Limpieza: {en_limpieza}, Ingresos: S/ {ingresos_dia:.2f}, SMTP: {correo_enviado}"
        _registrar_log_rpa("cierre_nocturno_23_59", "EXITO", detalle, archivo_url, total_hab, duracion_ms)

        return {
            "status": "EXITO",
            "fecha": hoy.isoformat(),
            "ocupadas": ocupadas,
            "en_limpieza": en_limpieza,
            "ingresos_dia_pen": ingresos_dia,
            "archivo_url": archivo_url,
            "archivo_pdf_url": archivo_pdf_url,
            "correo_enviado": correo_enviado,
            "duracion_ms": duracion_ms,
        }
    except Exception as exc:
        duracion_ms = int((time.perf_counter() - inicio) * 1000)
        try:
            _registrar_log_rpa("cierre_nocturno_23_59", "ERROR", str(exc), None, 0, duracion_ms)
        except Exception:
            pass
        raise


def ejecutar_recordatorio_precheckin() -> dict[str, Any]:
    """Bot RPA Pre-Check-In: busca reservas que ingresan en 24 horas y envía enlace de carga de documento."""
    inicio = time.perf_counter()
    manana = _hoy_lima() + timedelta(days=1)
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:4200").rstrip("/")
    enviados = 0

    with db_cursor() as cur:
        cur.execute(
            """
            SELECT r.id, r.codigo_reserva, h.nombres, h.email
            FROM reservas r
            JOIN huespedes h ON r.huesped_id = h.id
            WHERE r.fecha_checkin = %s
              AND r.estado = 'CONFIRMADA'
              AND r.recordatorio_precheckin_enviado = FALSE
              AND h.email IS NOT NULL
            """,
            (manana,),
        )
        reservas = cur.fetchall()

        for res in reservas:
            enlace = f"{frontend_url}/portal-huesped?precheckin={res['codigo_reserva']}"
            ok = _enviar_correo_smtp(
                destinatario=res["email"],
                asunto=f"Pre-Check-In Hotel San Francisco (Ica) - Reserva {res['codigo_reserva']}",
                cuerpo=(
                    f"Hola {res['nombres']},\n\n"
                    f"Te esperamos mañana en el Hotel San Francisco (Cercado de Ica). "
                    f"Recuerda que el Check-in inicia a las 14:00 horas.\n"
                    f"Agiliza tu ingreso subiendo tu DNI o Pasaporte aquí: {enlace}\n"
                ),
            )
            cur.execute(
                "UPDATE reservas SET recordatorio_precheckin_enviado = TRUE WHERE id = %s",
                (res["id"],),
            )
            if ok:
                enviados += 1

    duracion_ms = int((time.perf_counter() - inicio) * 1000)
    _registrar_log_rpa(
        "recordatorio_precheckin_24h",
        "EXITO",
        f"Reservas procesadas: {len(reservas)}, correos enviados: {enviados}",
        None,
        len(reservas),
        duracion_ms,
    )

    return {
        "status": "EXITO",
        "fecha_objetivo": manana.isoformat(),
        "reservas_encontradas": len(reservas),
        "correos_enviados": enviados,
        "duracion_ms": duracion_ms,
    }
