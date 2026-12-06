import os
from typing import Optional

from fastapi import Depends, FastAPI, File, Header, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.services.gemini_concierge import responder_concierge
from app.services.gemini_ocr import (
    DocumentoIdentidadOCR,
    extraer_datos_documento,
    generar_url_documento_temporal,
)
from app.services.rpa_tasks import ejecutar_cierre_nocturno, ejecutar_recordatorio_precheckin

app = FastAPI(
    title="Hotel San Francisco (Ica) - Worker IA & RPA",
    version="1.0.0",
    description="Concierge Virtual 'Pisco', Extractor OCR Multimodal y Webhooks RPA para Cloud Scheduler.",
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ALLOWED_ORIGINS", "http://localhost:4200").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    mensaje: str = Field(..., min_length=1, max_length=1500)
    session_id: str = Field(default="web-guest")


def verificar_autorizacion_scheduler(authorization: Optional[str] = Header(default=None)) -> None:
    """Valida header Authorization (OIDC Bearer emitido por Cloud Scheduler o secreto compartido)."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Header Authorization Bearer requerido para invocar webhooks RPA.",
        )
    token = authorization.removeprefix("Bearer ").strip()
    shared_secret = os.getenv("SCHEDULER_SHARED_SECRET")
    # En Cloud Run con IAM/OIDC, Cloud Run valida la firma JWT antes de llegar al contenedor;
    # adicionalmente verificamos que el token no esté vacío o coincida con el secreto local si aplica.
    if not token or (shared_secret and os.getenv("ENV", "prod") == "local" and token != shared_secret):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Token de Cloud Scheduler inválido.",
        )


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "hotel-sf-rpa-worker"}


@app.post("/api/concierge/chat")
def chat_concierge(payload: ChatRequest):
    try:
        return responder_concierge(mensaje=payload.mensaje, session_id=payload.session_id)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Error en Concierge Pisco: {exc}") from exc


@app.post("/api/ocr/documento", response_model=DocumentoIdentidadOCR)
async def ocr_documento(file: UploadFile = File(...)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="El archivo debe ser una imagen (JPEG, PNG, WEBP).")
    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="La imagen enviada está vacía.")
    try:
        return extraer_datos_documento(image_bytes=image_bytes, mime_type=file.content_type)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Error en OCR multimodal: {exc}") from exc


@app.get("/api/ocr/documento/url")
def obtener_url_documento(key: str):
    try:
        return {"url": generar_url_documento_temporal(key)}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Error al generar URL de documento: {exc}") from exc


@app.post("/tasks/cierre-nocturno", dependencies=[Depends(verificar_autorizacion_scheduler)])
def webhook_cierre_nocturno():
    try:
        return ejecutar_cierre_nocturno()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Error en cierre nocturno RPA: {exc}") from exc


@app.post("/tasks/recordatorio-precheckin", dependencies=[Depends(verificar_autorizacion_scheduler)])
def webhook_recordatorio_precheckin():
    try:
        return ejecutar_recordatorio_precheckin()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Error en recordatorio pre-check-in RPA: {exc}") from exc
