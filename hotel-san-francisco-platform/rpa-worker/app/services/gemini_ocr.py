import json
import os
from typing import Optional

from google import genai
from google.genai import types
from pydantic import BaseModel, Field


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


def extraer_datos_documento(image_bytes: bytes, mime_type: str = "image/jpeg") -> DocumentoIdentidadOCR:
    """Extrae datos estructurados de DNI o Pasaporte usando Gemini 2.5 Flash con JSON Schema estricto."""
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY no configurada en el entorno.")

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
    return DocumentoIdentidadOCR(**data)
