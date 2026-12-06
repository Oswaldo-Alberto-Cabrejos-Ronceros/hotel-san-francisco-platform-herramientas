import json
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.services.gemini_concierge import consultar_disponibilidad_hotel
from app.services.gemini_ocr import DocumentoIdentidadOCR

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_cierre_nocturno_requiere_authorization_header():
    response = client.post("/tasks/cierre-nocturno")
    assert response.status_code == 401


@patch("app.main.ejecutar_cierre_nocturno")
def test_cierre_nocturno_con_bearer_valido(mock_cierre):
    mock_cierre.return_value = {
        "status": "EXITO",
        "ocupadas": 4,
        "en_limpieza": 1,
        "ingresos_dia_pen": 420.0,
    }
    response = client.post(
        "/tasks/cierre-nocturno",
        headers={"Authorization": "Bearer oidc-token-cloud-scheduler"},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "EXITO"
    assert response.json()["ingresos_dia_pen"] == 420.0


@patch("app.services.gemini_concierge.httpx.Client")
def test_funcion_disponibilidad_concierge_consulta_backend(mock_httpx_client):
    mock_resp = MagicMock()
    mock_resp.json.return_value = [{"numero": "104", "tipoNombre": "Matrimonial", "tarifaNoche": 80.0}]
    mock_resp.raise_for_status.return_value = None
    mock_httpx_client.return_value.__enter__.return_value.get.return_value = mock_resp

    resultado = consultar_disponibilidad_hotel("2026-12-10", "2026-12-12", "Matrimonial")
    assert resultado["disponibles_count"] == 1
    assert resultado["habitaciones"][0]["numero"] == "104"


@patch("app.main.extraer_datos_documento")
def test_ocr_documento_retorna_schema_estricto(mock_ocr):
    mock_ocr.return_value = DocumentoIdentidadOCR(
        tipo_documento="DNI",
        numero_documento="45678912",
        nombres="LUCIA",
        apellido_paterno="QUISPE",
        apellido_materno="RAMOS",
        nacionalidad="PERUANA",
        fecha_nacimiento="1995-03-15",
        sexo="F",
        nivel_confianza_ocr=97.5,
    )
    response = client.post(
        "/api/ocr/documento",
        files={"file": ("dni.jpg", b"fake-jpeg-bytes", "image/jpeg")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["tipo_documento"] == "DNI"
    assert body["numero_documento"] == "45678912"
    assert body["nivel_confianza_ocr"] == 97.5


@patch("app.services.rpa_tasks._enviar_correo_smtp", return_value=False)
@patch("app.services.rpa_tasks._registrar_log_rpa")
@patch("app.services.rpa_tasks.get_s3_client")
@patch("app.services.rpa_tasks.db_cursor")
def test_cierre_nocturno_sube_reporte_via_s3(mock_db_cursor, mock_get_s3, mock_log_rpa, mock_smtp):
    from app.services.rpa_tasks import ejecutar_cierre_nocturno

    mock_cur = MagicMock()
    mock_cur.fetchall.return_value = [
        {"numero": "101", "piso": 1, "estado": "OCUPADA", "tipo": "Simple", "tarifa_noche": 60.0}
    ]
    mock_cur.fetchone.return_value = {"ingresos_dia": 60.0, "total_pagos": 1}
    mock_db_cursor.return_value.__enter__.return_value = mock_cur

    mock_s3 = MagicMock()
    mock_s3.generate_presigned_url.return_value = "https://storage.googleapis.com/reportes-gerenciales/signed.xlsx"
    mock_get_s3.return_value = mock_s3

    resultado = ejecutar_cierre_nocturno()

    assert resultado["status"] == "EXITO"
    assert resultado["archivo_url"] == "https://storage.googleapis.com/reportes-gerenciales/signed.xlsx"
    assert resultado["archivo_pdf_url"] == "https://storage.googleapis.com/reportes-gerenciales/signed.xlsx"
    assert mock_s3.put_object.call_count == 2
    keys_uploaded = [c.kwargs["Key"] for c in mock_s3.put_object.call_args_list]
    assert any(k.endswith(".xlsx") for k in keys_uploaded)
    assert any(k.endswith(".pdf") for k in keys_uploaded)
