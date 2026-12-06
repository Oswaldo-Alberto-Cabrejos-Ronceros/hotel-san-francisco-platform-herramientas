import json
import os
import uuid
from typing import Optional

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from app.utils.db import get_s3_client


class DocumentoIdentidadOCR(BaseModel):
    tipo_documento: str = Field(description="Tipo de documento: DNI, PASAPORTE o CARNET_EXTRANJERIA")
    numero_documento: str = Field(description="Número de documento sin espacios")
    nombres: str = Field(description="Nombres completos del huésped")
    apellido_paterno: str = Field(description="Primer apellido / apellido paterno")
    apellido_materno: Optional[str] = Field(default=None, description="Segundo apellido / apellido materno si aplica")
    nacionalidad: str = Field(description="Nacionalidad en mayúsculas, ej. PERUANA")
    fecha_nacimiento: Optional[str] = Field(default=None, description="Fecha de nacimiento en formato YYYY-MM-DD")
    sexo: Optional[str] = Field(default=None, description="M o F")
    nivel_confianza_ocr: float = Field(description="Nivel de confianza estimado entre 0.0 y 100.0")
    documento_storage_key: Optional[str] = Field(default=None, description="Ruta temporal en Cloud Storage si fue almacenado")


def _subir_documento_temporal_s3(image_bytes: bytes, mime_type: str) -> Optional[str]:
    """Almacena temporalmente la imagen del documento en Cloud Storage (API S3)."""
    s3_client = get_s3_client()
    if not s3_client:
        return None
    bucket = os.getenv("S3_STORAGE_BUCKET", "reportes-gerenciales")
    ext = mime_type.split("/")[-1].replace("jpeg", "jpg")
    storage_key = f"precheckin-temp/{uuid.uuid4().hex}.{ext}"
    s3_client.put_object(
        Bucket=bucket,
        Key=storage_key,
        Body=image_bytes,
        ContentType=mime_type,
    )
    return storage_key


def extraer_datos_documento(image_bytes: bytes, mime_type: str = "image/jpeg") -> DocumentoIdentidadOCR:
    """Almacena temporalmente el documento en Cloud Storage y extrae datos con Gemini JSON Schema estricto."""
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY no configurada en el entorno.")

    storage_key = _subir_documento_temporal_s3(image_bytes, mime_type)

    model_name = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    client = genai.Client(api_key=api_key)

    prompt = (
        "Analiza la imagen del documento de identidad (DNI peruano, Pasaporte o Carné de Extranjería). "
        "Extrae con máxima precisión todos los campos solicitados. Si algún campo opcional no es visible, "
        "devuelve null. Calcula nivel_confianza_ocr de 0 a 100 según la nitidez de la imagen."
    )

    response = client.models.generate_content(
        model=model_name,
        contents=[
            types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
            prompt,
        ],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=DocumentoIdentidadOCR,
            temperature=0.0,
        ),
    )

    data = json.loads(response.text)
    data["documento_storage_key"] = storage_key
    return DocumentoIdentidadOCR(**data)


def generar_url_documento_temporal(storage_key: str) -> str:
    """Genera una URL prefirmada (15 min) para visualizar el documento almacenado en Cloud Storage."""
    if not storage_key or not storage_key.startswith("precheckin-temp/"):
        raise ValueError("Clave de documento inválida.")
    s3_client = get_s3_client()
    if not s3_client:
        raise RuntimeError("Almacenamiento S3 / Cloud Storage no configurado.")
    bucket = os.getenv("S3_STORAGE_BUCKET", "reportes-gerenciales")
    public_base_url = os.getenv("S3_PUBLIC_BASE_URL")
    if public_base_url:
        return f"{public_base_url.rstrip('/')}/{storage_key}"
    return s3_client.generate_presigned_url(
        "get_object",
        Params={"Bucket": bucket, "Key": storage_key},
        ExpiresIn=900,
    )
