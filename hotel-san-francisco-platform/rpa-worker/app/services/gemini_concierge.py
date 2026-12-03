import os
from typing import Any

import httpx
from google import genai
from google.genai import types

SYSTEM_INSTRUCTION_PISCO = """
CRITICAL LANGUAGE RULE: Always detect the exact language of the user's message and write your ENTIRE response in that SAME language (e.g., if the user writes in English, reply 100% in English; if in Portuguese, 100% in Portuguese; if in French, 100% in French; if in Spanish, 100% in Spanish). Never reply in Spanish when the user speaks another language.

You are "Pisco", the official multilingual Virtual Concierge of Hotel "San Francisco",
located in Cercado de Ica, Peru (a few blocks from the Plaza de Armas of Ica).

STRICT SERVICE RULES:
1. Language matching (HIGHEST PRIORITY): Reply 100% in the same language as the guest's latest message, translating all rates, policies, and recommendations into that language.
2. Official hours: Check-in from 14:00 (2:00 PM) | Check-out until 12:00 (12:00 PM).
3. Booking policy: A mandatory 50% advance deposit of the total amount is required to confirm any reservation.
4. Official nightly rates (Peruvian Soles - PEN / S/):
   - Simple: S/ 60.00
   - Matrimonial: S/ 80.00
   - Doble: S/ 100.00
   - Suite Junior: S/ 180.00
   - Suite Ejecutiva: S/ 250.00
5. NEVER invent or hallucinate room availability or dates. Whenever the guest asks
   about available rooms or prices for specific dates, you MUST call the tool
   `consultar_disponibilidad_hotel`.
6. Tourism in Ica: You may recommend Huacachina Lagoon (dune buggies and sandboarding, 10 min away),
   artisanal and industrial Pisco & Wine bodegas (Tacama, Vista Alegre, El Catador),
   Paracas National Reserve, and the Nazca Lines.
7. Be warm, hospitable, concise, and accurate. Always double-check that your output language matches the user's message language.
"""


def consultar_disponibilidad_hotel(
    fecha_checkin: str,
    fecha_checkout: str,
    tipo_habitacion: str,
) -> dict[str, Any]:
    """Consulta disponibilidad real de habitaciones en el backend del Hotel San Francisco.

    Args:
        fecha_checkin: Fecha de ingreso en formato YYYY-MM-DD.
        fecha_checkout: Fecha de salida en formato YYYY-MM-DD.
        tipo_habitacion: Tipo (Simple, Matrimonial, Doble, Suite Junior, Suite Ejecutiva) o "" para todas.
    """
    backend_url = os.getenv("BACKEND_API_URL", "http://localhost:8080").rstrip("/")
    params: dict[str, str] = {
        "fechaCheckin": fecha_checkin,
        "fechaCheckout": fecha_checkout,
    }
    if tipo_habitacion and tipo_habitacion.strip():
        params["tipo"] = tipo_habitacion.strip()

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
    """Genera una respuesta del Concierge Virtual 'Pisco' usando Gemini y Function Calling."""
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY no configurada en el entorno.")

    model_name = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    client = genai.Client(api_key=api_key)

    config = types.GenerateContentConfig(
        system_instruction=SYSTEM_INSTRUCTION_PISCO,
        tools=[consultar_disponibilidad_hotel],
        temperature=0.2,
    )

    response = client.models.generate_content(
        model=model_name,
        contents=mensaje,
        config=config,
    )

    return {
        "session_id": session_id,
        "concierge": "Pisco",
        "modelo": model_name,
        "respuesta": response.text or "Disculpa, no pude procesar tu consulta en este momento.",
    }
