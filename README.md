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
# Pruebas unitarias, funcionales y de seguridad del backend (25/25, cobertura 88.35%)
cd backend
npm run test:coverage
npm run build

# Compilación del frontend
cd ../frontend
npm run build

# Validación del harness de especificaciones, trazabilidad y cobertura (> 80%)
cd ..
python harness/init.py
python harness/check.py
python harness/check_coverage.py coverage backend/coverage/cobertura-coverage.xml
```

---

## 7. Estrategia de Ramas y Pull Requests
- `main` / `developer`: Ramas base del proyecto.
- `pr-1-evidencias`: Primera entrega con la aplicación funcional y evidencias de auditoría OWASP (`docs/security-audit-evidences.md`).
- `pr-2-mitigaciones`: Segunda entrega con mitigaciones de seguridad, Arquitectura Hexagonal, PostgreSQL dockerizado y harness completo.

---

## 8. Proceso y Evidencias de Auditoría y Mitigación OWASP (`Evidencias/`)

El proceso de evaluación y remediación se ejecutó en **3 fases ordenadas** bajo el protocolo **OWASP Top 10 (2021)**, **OWASP API Security Top 10 (2023)** y **OWASP ZAP Baseline (`2.17.1`)**:

### Fase 1: Auditoría Inicial sobre `pr-1-evidencias` (PR 1)
Se evaluó la versión inicial sin cabeceras defensivas, sin CSP completo y con CORS abierto (`*`), registrando los hallazgos en [docs/security-audit-evidences.md](./docs/security-audit-evidences.md):

1. **Escaneo ZAP Web (`http://host.docker.internal:5173`) — Resumen inicial (`1 High, 2 Medium, 6 Low, 2 Info`):**  
   ![ZAP Web PR 1 Resumen](Evidencias/01-pr1-zap-web-resumen.jpg)

2. **Detalle de alertas Web PR 1 (Ausencia de CSP, Anti-clickjacking, COOP/COEP/CORP, `Permissions-Policy`, `X-Content-Type-Options` y exposición de versión `nginx/1.27.5`):**  
   ![ZAP Web PR 1 Alertas](Evidencias/02-pr1-zap-web-alertas.jpg)

3. **Escaneo ZAP API (`http://host.docker.internal:4000`) — Resumen inicial (`0 High, 1 Medium, 1 Low, 1 Info`):**  
   ![ZAP API PR 1 Resumen](Evidencias/03-pr1-zap-api-resumen.jpg)

4. **Detalle de alertas API PR 1 (`CSP: Failure to Define Directive with No Fallback` y `Permissions Policy Header Not Set`):**  
   ![ZAP API PR 1 Alertas](Evidencias/04-pr1-zap-api-alertas.jpg)

---

### Fase 2: Implementación de Mitigaciones y Re-escaneo OWASP ZAP (`pr-2-mitigaciones`)
Se aplicaron las remediaciones definidas en [docs/security-mitigations-report.md](./docs/security-mitigations-report.md):
- **Backend (`createHttpApp.ts`):** `helmet` con `frame-ancestors 'self'`, `form-action 'self'`, `base-uri 'self'`, `Permissions-Policy`, `Cache-Control: no-store`, CORS por lista blanca, validación estricta `zod`, `crypto.timingSafeEqual` en `X-Admin-Key`, enmascaramiento PII, bloqueo `409` en unidades `vendido` y `express-rate-limit`.
- **Frontend Nginx (`frontend/nginx.conf`):** `server_tokens off`, `CSP` sin `'unsafe-inline'`, `COOP`, `COEP: credentialless`, `CORP`, `X-Frame-Options`, `nosniff` y `Permissions-Policy`.

5. **Ejecución de OWASP ZAP Automation Framework en consola (`PASS: 67`, `FAIL-NEW: 0`):**  
   ![ZAP Terminal PR 2](Evidencias/05-pr2-zap-api-terminal.jpg)

6. **Reporte ZAP API PR 2 limpio (`0 High, 0 Medium, 0 Low`, `1 Info: Non-Storable Content` por `Cache-Control: no-store`):**  
   ![ZAP API PR 2 Limpio](Evidencias/06-pr2-zap-api-limpio.jpg)

7. **Reporte ZAP Web PR 2 limpio (`0 High, 0 Medium, 0 Low`, `2 Info`):**  
   ![ZAP Web PR 2 Limpio](Evidencias/07-pr2-zap-web-limpio.jpg)

---

### Fase 3: Pruebas Funcionales y de Pentesting en Postman (`InmoGeo-OWASP-Tests`)
Validación directa sobre la API dockerizada usando [docs/postman/InmoGeo-OWASP-Tests.postman_collection.json](./docs/postman/InmoGeo-OWASP-Tests.postman_collection.json):

8. **Prueba #1 — `GET /api/health` (`A05:2021` y `API4:2023`):** Responde `200 OK` verificando cabeceras `Permissions-Policy`, `Cache-Control: no-store`, `X-Permitted-Cross-Domain-Policies: none` y `RateLimit-Limit: 500`.  
   ![Postman Cabeceras de Seguridad](Evidencias/08-postman-headers-seguridad.jpg)

9. **Prueba #3 — `GET /api/apartments?minPrice=-5000` (`A03:2021 / API3:2023`):** La validación `zod` rechaza precios negativos con `400 Bad Request`.  
   ![Postman Validación minPrice](Evidencias/09-postman-validacion-minprice.jpg)

10. **Prueba #6 — `GET /api/inquiries` sin `X-Admin-Key` (`A01:2021`):** Bloquea el acceso público a datos de compradores con `401 Unauthorized`.  
    ![Postman Inquiries sin Auth 401](Evidencias/10-postman-pii-sin-auth-401.jpg)

11. **Prueba #7 — `GET /api/inquiries` con `X-Admin-Key` (`A01:2021 / A02:2021 / A07:2021`):** Autoriza (`200 OK`) y devuelve el correo PII enmascarado (`ca***@ejemplo.pe`) sin exponer teléfono.  
    ![Postman Inquiries con Auth y PII enmascarado](Evidencias/11-postman-pii-con-auth-enmascarado.jpg)

12. **Prueba #11 — `GET /api/apartments?status=invalido&buildingId=abc` (`A03:2021`):** Rechaza tipos y enums inválidos en consulta con `400 Bad Request` antes de llegar a SQL.  
    ![Postman Consulta Status Inválido 400](Evidencias/12-postman-consulta-status-invalido-400.jpg)
