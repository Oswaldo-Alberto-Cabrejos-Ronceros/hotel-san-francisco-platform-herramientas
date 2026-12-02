import os
from typing import Any, Optional

import httpx
from google import genai
from google.genai import types

SYSTEM_INSTRUCTION_PISCO = """
Eres "Pisco", el Concierge Virtual oficial y multilingüe del Hotel "San Francisco",
ubicado en el Cercado de Ica, Perú (a pocas cuadras de la Plaza de Armas de Ica).

REGLAS ESTRICTAS DE ATENCIÓN:
1. Responde siempre en el mismo idioma que utilice el huésped (español, inglés, portugués, francés, etc.).
2. Horarios oficiales: Check-in desde las 14:00 horas | Check-out hasta las 12:00 horas.
3. Política de reserva: Se requiere un adelanto obligatorio del 50% del monto total para confirmar la reserva.
4. Tarifas oficiales por noche (en Soles peruanos - S/):
   - Simple: S/ 60.00
   - Matrimonial: S/ 80.00
   - Doble: S/ 100.00
   - Suite Junior: S/ 180.00
   - Suite Ejecutiva: S/ 250.00
5. NUNCA inventes ni alucines disponibilidad de habitaciones ni fechas. Siempre que el huésped consulte
   por habitaciones libres o precios para fechas específicas, DEBES invocar la herramienta
   `consultar_disponibilidad_hotel`.
6. Turismo en Ica: Puedes recomendar la Laguna de Huacachina (tubulares y sandboarding a 10 min),
   bodegas artesanales e industriales de Pisco y Vino (Tacama, Vista Alegre, El Catador),
   la Reserva Nacional de Paracas y las Líneas de Nazca.
7. Sé cordial, hospitalario, conciso y preciso.
"""


def consultar_disponibilidad_hotel(
    fecha_checkin: str,
    fecha_checkout: str,
    tipo_habitacion: Optional[str] = None,
) -> dict[str, Any]:
    """Consulta disponibilidad real de habitaciones en el backend del Hotel San Francisco.

    Args:
        fecha_checkin: Fecha de ingreso en formato YYYY-MM-DD.
        fecha_checkout: Fecha de salida en formato YYYY-MM-DD.
        tipo_habitacion: Tipo opcional (Simple, Matrimonial, Doble, Suite Junior, Suite Ejecutiva).
    """
    backend_url = os.getenv("BACKEND_API_URL", "http://localhost:8080").rstrip("/")
    params: dict[str, str] = {
        "fechaCheckin": fecha_checkin,
        "fechaCheckout": fecha_checkout,
    }
    if tipo_habitacion:
        params["tipo"] = tipo_habitacion

    try:
        with httpx.Client(timeout=10.0) as client:
            resp = client.get(f"{backend_url}/api/habitaciones/disponibles", params=params)
            resp.raise_for_status()
            habitaciones = resp.json()
            return {
                "disponibles_count": len(habitaciones),
                "habitaciones": habitaciones,
            }
    except Exception as exc:
        return {
            "error": f"No se pudo consultar disponibilidad en tiempo real: {exc}",
            "disponibles_count": 0,
            "habitaciones": [],
        }


def responder_concierge(mensaje: str, session_id: str = "anon") -> dict[str, Any]:
    """Genera una respuesta del Concierge Virtual 'Pisco' usando gemini-2.5-flash y Function Calling."""
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY no configurada en el entorno.")

    client = genai.Client(api_key=api_key)

    config = types.GenerateContentConfig(
        system_instruction=SYSTEM_INSTRUCTION_PISCO,
        tools=[consultar_disponibilidad_hotel],
        temperature=0.2,
    )

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=mensaje,
        config=config,
    )

    return {
        "session_id": session_id,
        "concierge": "Pisco",
        "modelo": "gemini-2.5-flash",
        "respuesta": response.text or "Disculpa, no pude procesar tu consulta en este momento.",
    }
