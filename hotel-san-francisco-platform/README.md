# Hotel "San Francisco" (Cercado de Ica, Perú) — Plataforma Serverless Multinube

Monorepo del sistema automatizado de gestión hotelera, Concierge Virtual IA y automatización RPA bajo arquitectura serverless multinube.

## Arquitectura Multinube

| Capa | Tecnología | Proveedor Cloud |
| :--- | :--- | :--- |
| **Frontend (`frontend/`)** | Angular 17+ (Standalone, TypeScript) | **Vercel Edge Network** |
| **Backend Core (`backend/`)** | Java 21, Spring Boot 3.2+, Spring Security (JWT + RBAC), Flyway | **Google Cloud Run** |
| **Worker IA & RPA (`rpa-worker/`)** | Python 3.12, FastAPI, `google-genai` (`gemini-2.5-flash`), `pandas`, `xlsxwriter` | **Google Cloud Run** + **Cloud Scheduler** |
| **Base de Datos & Storage** | PostgreSQL 16 (PgBouncer Transaction Pooler) + Bucket `reportes-gerenciales` | **Supabase** |

---

## Reglas de Negocio Clave
- **Cero Overbooking:** `ReservaService.crearReserva` aplica bloqueo pesimista (`@Lock(LockModeType.PESSIMISTIC_WRITE)` / `SELECT ... FOR UPDATE`) sobre la fila de la habitación antes de validar traslapes.
- **Tarifas Oficiales (Soles - PEN):** Simple (`S/ 60`), Matrimonial (`S/ 80`), Doble (`S/ 100`), Suite Junior (`S/ 180`), Suite Ejecutiva (`S/ 250`).
- **Políticas:** Check-in `14:00` | Check-out `12:00` | Adelanto obligatorio del `50%`.
- **Concierge Virtual "Pisco":** Multilingüe con `gemini-2.5-flash` y *Function Calling* conectado al endpoint `/api/habitaciones/disponibles`.
- **Extractor OCR Multimodal:** Procesa DNI/Pasaporte con `response_mime_type="application/json"` y `response_schema` estricto.

---

## Ejecución Local

1. Copiar `.env.example` a `.env` y completar credenciales de Supabase y `GEMINI_API_KEY`.
2. Levantar Backend + Worker IA/RPA:
   ```bash
   docker-compose up --build
   ```
3. Levantar Frontend Angular:
   ```bash
   cd frontend
   npm install
   npm start
   ```

---

## Guía de Despliegue (Supabase, GCP, Vercel)

### 1. Supabase
1. Crear proyecto en Supabase y copiar la cadena de conexión **Transaction Pooler (puerto 6543)** con `?prepareThreshold=0&sslmode=require`.
2. Crear el bucket **`reportes-gerenciales`** en Supabase Storage.
3. Flyway (`V1__init_schema.sql`) creará automáticamente las tablas y tarifas iniciales al iniciar el Backend.

### 2. Google Cloud Platform (Artifact Registry + Cloud Run + Cloud Scheduler)
1. Crear repositorio Docker en Artifact Registry:
   ```bash
   gcloud artifacts repositories create hotel-san-francisco-repo \
     --repository-format=docker --location=southamerica-west1
   ```
2. Configurar los secretos en **Google Secret Manager** (`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `JWT_SECRET`, `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `SCHEDULER_SHARED_SECRET`, `SMTP_PASSWORD`).
3. Programar **Cloud Scheduler** para los bots RPA:
   - **Cierre Nocturno (`0 23 * * *` America/Lima):** `POST https://<RPA_WORKER_URL>/tasks/cierre-nocturno` con autenticación OIDC.
   - **Recordatorio Pre-Check-In (`0 10 * * *` America/Lima):** `POST https://<RPA_WORKER_URL>/tasks/recordatorio-precheckin` con autenticación OIDC.

### 3. Vercel
1. Conectar el repositorio en Vercel apuntando al directorio raíz `frontend/`.
2. Configurar los secretos en GitHub (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`) y los de GCP (`GCP_PROJECT_ID`, `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_SERVICE_ACCOUNT`) para activar `.github/workflows/ci-cd-pipeline.yml`.
