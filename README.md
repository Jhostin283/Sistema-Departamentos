# InmoGeo — Plataforma de Venta de Departamentos con Geolocalización

Aplicación web full-stack para la comercialización de departamentos inmobiliarios, que integra la **ubicación geográfica interactiva** de cada proyecto residencial junto con el **detalle completo de cada departamento dentro de los edificios** (torre, piso, áreas, vista, orientación, precio y estado comercial).

---

## 1. Alcance del Proyecto
- **Visualización geoespacial:** Ubicación real de edificios mediante coordenadas (`latitud`, `longitud`) sobre mapas de OpenStreetMap con Leaflet.
- **Gestión por edificio y unidad:** Exploración de amenidades del edificio y catálogo detallado de departamentos por piso y torre.
- **Flujo comercial:** Registro de solicitudes de compra o reserva con validación de disponibilidad (`disponible`, `reservado`, `vendido`).
- **Seguridad OWASP:** Auditoría documentada (PR 1) y endurecimiento técnico completo (PR 2).
- **Ingeniería y Trazabilidad:** Desarrollo guiado por especificaciones (`specs/`), **Arquitectura Hexagonal**, principios **SOLID** y harness de validación (`harness/`).

---

## 2. Funcionalidades Principales
1. **Mapa Geográfico Interactivo (`FEAT-01`):** Marcadores por edificio, popup con disponibilidad y precio mínimo en USD, y centrado automático al seleccionar un proyecto.
2. **Detalle de Edificio (`FEAT-02`):** Dirección, distrito, año de entrega, total de pisos, amenidades y unidades ordenadas por piso.
3. **Catálogo de Departamentos (`FEAT-03`):** Código de unidad, torre/bloque, piso, área total y techada ($m^2$), dormitorios, baños, cocheras, vista, orientación y estado.
4. **Filtros y Búsqueda Combinada (`FEAT-04`):** Filtrado por distrito, edificio, dormitorios, estado, rango de precios y búsqueda por texto.
5. **Solicitudes de Compra / Reserva (`FEAT-05`):** Formulario modal con modalidad de financiamiento (`contado`, `credito_hipotecario`, `leasing`) y bloqueo automático en unidades `vendido`.
6. **Auditoría y Mitigaciones OWASP (`FEAT-06` y `FEAT-07`):** Helmet, CORS restrictivo, validación `zod`, `express-rate-limit`, límite JSON `16kb`, protección PII con `X-Admin-Key` y manejo centralizado de errores sin fuga de `stack`.

---

## 3. Arquitectura y Stack Tecnológico
Ver especificación detallada en [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

- **Frontend:** React 18 + TypeScript + Vite + Leaflet (`react-leaflet`) + Nginx (en Docker).
- **Backend:** Node.js 22 + Express + TypeScript bajo **Arquitectura Hexagonal** (`domain/`, `application/`, `infrastructure/`).
- **Base de Datos:** **PostgreSQL 16** en contenedor Docker (`DATABASE_URL`) y **SQLite (`node:sqlite`)** en memoria para pruebas rápidas.
- **Pruebas y Validación:** Vitest + Supertest + scripts Python del harness (`harness/init.py`, `harness/check.py`, `harness/check_coverage.py`).

---

## 4. Estructura del Repositorio
```text
├── .claude/agents/          # Perfiles de agentes (backend, frontend, security)
├── backend/                 # API REST Hexagonal (TypeScript + Express + Dockerfile)
├── frontend/                # SPA React + Vite + Leaflet + Nginx (Dockerfile)
├── docs/                    # ARCHITECTURE.md, evidencias OWASP y reporte de mitigaciones
├── harness/                 # WORKFLOW.md, features.json, TRACEABILITY.md, PROGRESS.md, scripts Python
├── pruebas/                 # BANCO-DE-PRUEBAS.md
├── skills/                  # Skills académicos (backend, frontend, devops, qa, specs)
├── specs/                   # Especificaciones modulares por funcionalidad
├── AGENTS.md                # Reglas de ingeniería, SOLID y flujo del harness
└── docker-compose.yml       # Orquestación de 3 contenedores (db, backend, frontend)
```

---

## 5. Cómo Desplegar el Sistema

### Opción A: Despliegue Completo Dockerizado (Recomendado)
Levanta los 3 contenedores (**PostgreSQL 16 + Backend API + Frontend Nginx**):

1. Clonar el repositorio y ubicarse en la raíz del proyecto:
   ```bash
   git clone <URL_DE_TU_REPO>
   cd <NOMBRE_CARPETA>
   ```
2. Construir y levantar los servicios en segundo plano:
   ```bash
   docker compose up -d --build
   ```
3. Verificar el estado de los contenedores:
   ```bash
   docker compose ps
   ```
4. Acceder a la aplicación:
   - **Frontend (Web + Mapa):** `http://localhost:5173`
   - **Backend (Healthcheck API):** `http://localhost:4000/api/health`
   - **Base de Datos PostgreSQL:** `localhost:5432` (usuario `inmogeo`, base `inmogeo`)

5. Detener los servicios (conservando el volumen de datos `inmogeo_pgdata`):
   ```bash
   docker compose down
   ```

> **Variables de entorno recomendadas para producción:**
> - `ADMIN_API_KEY`: Clave para consultar `GET /api/inquiries` mediante cabecera `X-Admin-Key`.
> - `ALLOWED_ORIGINS`: Lista de orígenes permitidos por CORS separados por coma.

---

### Opción B: Ejecución en Desarrollo Local (sin Docker)
Requiere **Node.js 22+**. En dos terminales:

```bash
# Terminal 1 — Backend (usa SQLite local si no se define DATABASE_URL)
cd backend
npm install
npm run dev
```

```bash
# Terminal 2 — Frontend (Vite con proxy hacia /api -> localhost:4000)
cd frontend
npm install
npm run dev
```

---

## 6. Pruebas y Validación del Harness
```bash
# Pruebas funcionales y de seguridad del backend (12/12)
cd backend
npm test
npm run build

# Compilación del frontend
cd ../frontend
npm run build

# Validación del harness de especificaciones y trazabilidad
cd ..
python harness/init.py
python harness/check.py
```

---

## 7. Estrategia de Ramas y Pull Requests
- `main` / `developer`: Ramas base del proyecto.
- `pr-1-evidencias`: Primera entrega con la aplicación funcional y evidencias de auditoría OWASP (`docs/security-audit-evidences.md`).
- `pr-2-mitigaciones`: Segunda entrega con mitigaciones de seguridad, Arquitectura Hexagonal, PostgreSQL dockerizado y harness completo.

---

## 8. Guía de Evidencias e Imágenes de Pentesting (PR 1 y PR 2)

Guarda las capturas de pantalla en `docs/evidencias-capturas/` organizadas por rama/entrega:

```text
docs/evidencias-capturas/
├── pr1/   # Estado inicial vulnerable + auditoría OWASP
└── pr2/   # Estado mitigado + verificación limpia
```

### Evidencias para PR 1 (`docs/evidencias-capturas/pr1/`)
| Archivo | Qué debe mostrar la captura | Prueba / Hallazgo asociado |
|---|---|---|
| `01-zap-pr1-api.png` | Reporte `docs/zap/zap-report-pr1-api.html` en el navegador mostrando alertas iniciales de la API. | OWASP ZAP Baseline (`:4000`) |
| `02-zap-pr1-web.png` | Reporte `docs/zap/zap-report-pr1-web.html` mostrando alertas iniciales del Frontend. | OWASP ZAP Baseline (`:5173`) |
| `03-headers-cors-pr1.png` | DevTools (*Network*) en `GET /api/buildings` mostrando `Access-Control-Allow-Origin: *` y ausencia de cabeceras de seguridad. | `HALLAZGO-01`, `HALLAZGO-02` (`A05:2021`) |
| `04-stack-trace-pr1.png` | Respuesta JSON de `GET http://localhost:4000/api/debug-error` exponiendo el `stack` interno. | `HALLAZGO-04` (`A05:2021`) |
| `05-pii-sin-auth-pr1.png` | Respuesta de `GET http://localhost:4000/api/inquiries` sin cabecera de autorización exponiendo correos y teléfonos. | `HALLAZGO-05` (`A01:2021`) |
| `06-vitest-auditoria-pr1.png` | Terminal ejecutando `cd backend && npm test` en `pr-1-evidencias` (12/12 pruebas de auditoría). | Suite `security-audit.test.ts` |

### Evidencias para PR 2 (`docs/evidencias-capturas/pr2/`)
| Archivo | Qué debe mostrar la captura | Prueba / Mitigación asociada |
|---|---|---|
| `01-zap-pr2-api-limpio.png` | Reporte `docs/zap/zap-report-pr2-api.html` mostrando **0 High / 0 Medium / 0 Low**. | `MITIGADO-01`, `MITIGADO-02`, `MITIGADO-05` |
| `02-zap-pr2-web-limpio.png` | Reporte `docs/zap/zap-report-pr2-web.html` mostrando CSP endurecida, `COOP/COEP/CORP` y `Permissions-Policy`. | Hardening Nginx (`frontend/nginx.conf`) |
| `03-headers-seguros-pr2.png` | DevTools (*Network*) mostrando `Content-Security-Policy`, `X-Frame-Options: SAMEORIGIN`, `nosniff`, `Cache-Control: no-store` y `RateLimit-Limit`. | `MITIGADO-01`, `MITIGADO-07` |
| `04-bloqueos-401-400-409.png` | Pruebas en navegador/Postman/curl mostrando `401` en `/api/inquiries` sin clave, `400` en `minPrice=-5000` y `409` en unidad `vendido`. | `MITIGADO-03`, `MITIGADO-05`, `MITIGADO-06` |
| `05-vitest-audit-harness-pr2.png` | Terminal mostrando `npm test` (**13/13**), `npm audit --omit=dev` (**0 vulnerabilidades**) y `python harness/check.py` (**7/7 válidas**). | `A06:2021` + Harness Anthropic |
| `06-docker-compose-ps.png` | Terminal ejecutando `docker compose ps` con los 3 contenedores activos (`inmogeo-db`, `inmogeo-backend`, `inmogeo-frontend`). | Arquitectura Dockerizada |
| `07-portal-tingo-maria.png` | Portal web en `http://localhost:5173` mostrando mapa de Tingo María, precios en `S/`, galería de ambientes y formulario lateral de reserva por día. | `FEAT-01` a `FEAT-05` |

### Cómo incrustarlas en el README o en la descripción del PR
```markdown
![Reporte OWASP ZAP PR 2](docs/evidencias-capturas/pr2/01-zap-pr2-api-limpio.png)
![Pruebas Vitest y Harness](docs/evidencias-capturas/pr2/05-vitest-audit-harness-pr2.png)
```
