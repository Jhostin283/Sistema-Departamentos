# InmoGeo - Plataforma de Venta de Departamentos con Geolocalización

Aplicación web full-stack para la comercialización de departamentos inmobiliarios, que integra la **ubicación geográfica interactiva** de cada proyecto residencial junto con el **detalle completo de cada departamento dentro de los edificios** (torre, piso, áreas, vista, orientación, precio y estado comercial).

---

## 1. Alcance del Proyecto
- **Visualización geoespacial:** Ubicación real de proyectos inmobiliarios en **Tingo María, Perú** mediante coordenadas (`latitud`, `longitud`) sobre mapas de OpenStreetMap con Leaflet.
- **Gestión por edificio y unidad:** Exploración de amenidades, vista dedicada por departamento (`#/departamento/:id`) y catálogo detallado por piso, torre y precios en **Soles (`S/`)**.
- **Flujo comercial y Portal Asesores:** Registro de visitas por fecha o reservas temporales (`disponible`, `reservado`, `vendido`) y panel administrativo protegido con JWT para editar precios/estados.
- **Seguridad OWASP y Pentesting:** Auditoría inicial (PR #1), endurecimiento completo (PR #2) y pruebas de penetración en producción con Postman y Burp Suite.
- **CI/CD en AWS y Trazabilidad:** Despliegue automatizado con GitHub Actions hacia **Amazon ECR + Amazon EKS `1.35`**, Arquitectura Hexagonal, **SOLID** y harness (`specs/`, `harness/`).

---

## 2. Funcionalidades Principales
1. **Mapa Geográfico Interactivo (`FEAT-01`):** Marcadores por edificio en Tingo María, popup con disponibilidad y precio mínimo en **Soles (`S/`)**, y centrado automático al seleccionar un proyecto.
2. **Detalle de Edificio (`FEAT-02`):** Dirección, distrito, año de entrega, total de pisos, amenidades y unidades ordenadas por piso.
3. **Catálogo y Ficha Dedicada (`FEAT-03`):** Código de unidad, torre/bloque, piso, área total y techada ($m^2$), dormitorios, baños, cocheras, vista, orientación, galería fotográfica y vista `#/departamento/:id`.
4. **Filtros y Búsqueda Combinada (`FEAT-04`):** Filtrado por distrito, edificio, dormitorios, estado, rango de precios y búsqueda por texto.
5. **Solicitudes de Visita y Reserva Temporal (`FEAT-05`):** Formulario modal/detalle con financiamiento (`contado`, `credito_hipotecario`, `leasing`), visita por fecha o reserva temporal por días (`1-30`) y bloqueo `409` en unidades `vendido`.
6. **Portal Asesores y Seguridad OWASP (`FEAT-06` y `FEAT-07`):** Login con JWT (`POST /api/auth/login`), edición administrativa (`PATCH /api/apartments/:id`), `helmet`, CORS whitelist, `zod`, `express-rate-limit` independiente y protección PII.

### Roles y Permisos del Sistema
| Rol | Acceso | Qué puede hacer | Qué tiene bloqueado |
| :--- | :--- | :--- | :--- |
| **Visitante / Comprador** | Público (sin iniciar sesión) | Explorar mapa y edificios, filtrar/buscar departamentos, ver ficha `#/departamento/:id` y enviar solicitudes de visita o reserva temporal (`POST /api/inquiries`). | Ver solicitudes de otros usuarios (`GET /api/inquiries` -> `401`) y editar precios o estados (`PATCH /api/apartments/:id` -> `401`). |
| **Asesor / Administrador** | Autenticado (**Portal Asesores** con JWT o `X-Admin-Key`) | Consultar el listado de solicitudes con correo enmascarado (`GET /api/inquiries`) y editar precios, mantenimiento, acabados, descripción y estado de departamentos (`PATCH /api/apartments/:id`). | - |

---

## 3. Arquitectura y Stack Tecnológico
Ver especificación detallada en [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

- **Frontend:** React 18 + TypeScript + Vite + Leaflet (`react-leaflet`) + Nginx endurecido (en Docker y Kubernetes).
- **Backend:** Node.js 22 + Express + TypeScript bajo **Arquitectura Hexagonal** (`domain/`, `application/`, `infrastructure/`).
- **Base de Datos:** **PostgreSQL 16** en Docker / Kubernetes (`DATABASE_URL`) y **SQLite (`node:sqlite`)** en memoria para pruebas rápidas.
- **CI/CD y Nube AWS:** GitHub Actions (`.github/workflows/`), **Amazon ECR** (imágenes Docker), **Amazon EKS `1.35`** (nodos EC2 `c7i-flex.large`) y manifiestos en `k8s/`.
- **Pruebas y Validación:** Vitest + Supertest (`25/25`, cobertura `88.35 %`), Postman, OWASP ZAP, Burp Suite y scripts Python del harness (`harness/`).

---

## 4. Estructura del Repositorio
```text
├── .claude/agents/          # Perfiles de agentes (backend, frontend, security)
├── .github/workflows/       # Pipelines CI/CD (infra-eks.yml, ci-cd.yml, destroy-eks.yml)
├── backend/                 # API REST Hexagonal (TypeScript + Express + Dockerfile)
├── frontend/                # SPA React + Vite + Leaflet + Nginx endurecido (Dockerfile)
├── k8s/                     # Manifiestos Kubernetes (namespace, postgres, backend, frontend)
├── docs/                    # ARCHITECTURE.md, colección Postman, reportes y guías OWASP
├── evidencias/              # Evidencias ordenadas (OWASP ZAP, Postman, AWS ECR/EKS, Burp Suite)
├── harness/                 # WORKFLOW.md, features.json, TRACEABILITY.md, PROGRESS.md, scripts Python
├── pruebas/                 # BANCO-DE-PRUEBAS.md
├── specs/                   # Especificaciones modulares por funcionalidad
├── AGENTS.md                # Reglas de ingeniería, SOLID y flujo del harness
└── docker-compose.yml       # Orquestación local de 3 contenedores (db, backend, frontend)
```

---

## 5. Cómo Desplegar el Sistema

### Opción A: Despliegue Completo Dockerizado (Local)
Levanta los 3 contenedores (**PostgreSQL 16 + Backend API + Frontend Nginx**):

1. Clonar el repositorio y ubicarse en la raíz del proyecto:
   ```bash
   git clone https://github.com/Jhostin283/Sistema-Departamentos.git
   cd Sistema-Departamentos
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
> - `ADMIN_EMAIL` / `ADMIN_PASSWORD`: Credenciales de acceso para `POST /api/auth/login` (**Portal Asesores**).
> - `JWT_SECRET`: Secreto HMAC-SHA256 para firmar y verificar tokens JWT.
> - `ADMIN_API_KEY`: Clave administrativa alternativa mediante cabecera `X-Admin-Key`.
> - `ALLOWED_ORIGINS`: Lista de orígenes permitidos por CORS separados por coma.

---

### Opción B: Ejecución en Desarrollo Local (sin Docker)
Requiere **Node.js 22+**. En dos terminales:

```bash
# Terminal 1 - Backend (usa SQLite local si no se define DATABASE_URL)
cd backend
npm install
npm run dev
```

```bash
# Terminal 2 - Frontend (Vite con proxy hacia /api -> localhost:4000)
cd frontend
npm install
npm run dev
```

---

### Opción C: Despliegue Automatizado en AWS (ECR + Amazon EKS `1.35`)
Mediante GitHub Actions (`.github/workflows/`):
1. **Infraestructura (`infra-eks.yml`):** Crea los repositorios en **Amazon ECR** y aprovisiona el clúster **Amazon EKS `1.35`** (`inmogeo-eks`) con nodos `c7i-flex.large`.
2. **CI/CD (`ci-cd.yml`):** En cada push a `main`, ejecuta pruebas (`Vitest` + build), publica imágenes en ECR y despliega `k8s/` exponiendo el frontend por `LoadBalancer`.
3. **Destrucción (`destroy-eks.yml`):** Elimina los recursos de EKS y ECR cuando finalizan las pruebas en la nube.

---

## 6. Pruebas y Validación del Harness
```bash
# Pruebas unitarias, funcionales y de seguridad del backend (25/25, cobertura 88.35%)
cd backend
npm run test:coverage
npm run build

# Compilación y verificación de tipos del frontend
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
- `main`: Rama principal y por defecto; cada push/merge dispara el pipeline **CI/CD** hacia AWS ECR y EKS.
- `developer`: Rama de integración sincronizada con `main`.
- `pr-1-evidencias` *(merged)*: Primera entrega con la aplicación funcional y evidencias iniciales de auditoría OWASP ([docs/security-audit-evidences.md](./docs/security-audit-evidences.md)).
- `pr-2-mitigaciones` *(merged)*: Segunda entrega con mitigaciones OWASP, Portal Asesores (JWT), Arquitectura Hexagonal, PostgreSQL dockerizado y harness completo.

---

## 8. Proceso y Evidencias de Auditoría, CI/CD en AWS EKS y Pentesting (`evidencias/`)

El detalle completo también se encuentra en [evidencias/README.md](./evidencias/README.md). El proceso siguió un flujo de validación progresiva desde entorno local hasta producción en la nube: primero se ejecutó el análisis con **OWASP ZAP** en **local (Docker)** para detectar las vulnerabilidades iniciales (`pr-1-evidencias`); luego se aplicaron las mitigaciones en el **PR #2 (`pr-2-mitigaciones`)** y se re-escaneó en local hasta obtener `0` alertas; una vez aprobado el Pull Request y fusionado a `main`, el pipeline **CI/CD** corrió las pruebas automatizadas, publicó las imágenes en **Amazon ECR** y desplegó en **Amazon EKS (`1.35`)**; finalmente, sobre el `LoadBalancer` en producción se validó con **Postman** y **Burp Suite** que todos los escenarios mitigados se cumplieran en la nube.

| Herramienta | Tipo / Rol | Qué permitió realizar en el proyecto |
| :--- | :--- | :--- |
| **OWASP ZAP Baseline (`2.17.1`)** | **Análisis automatizado (DAST)** | Escaneo pasivo y activo de superficie para identificar automáticamente cabeceras defensivas faltantes, fugas de versión (`nginx/1.27.5`) y directivas `CSP` incompletas (PR #1), y confirmar su remediación a `0` alertas (PR #2). |
| **Vitest + Supertest** | **Verificación continua (CI)** | Suite de pruebas automatizadas ([security-audit.test.ts](./backend/tests/security-audit.test.ts)) que valida en cada pipeline que las reglas `zod`, JWT, `X-Admin-Key`, CORS y `rate-limit` no sufran regresiones antes de publicar en AWS ECR. |
| **Postman (`InmoGeo-OWASP-Tests`)** | **Comprobación funcional y API REST** | Ejecución estructurada de los 16 casos de contrato y seguridad (`400`, `401`, `409`, `200`, enmascaramiento PII) en local y en EKS, además de enrutar las peticiones hacia Burp Suite. |
| **Burp Suite (Proxy, Repeater e Intruder)** | **Pentesting manual y validación en la nube** | Interceptación HTTP (**Proxy**), manipulación directa de firmas JWT, autorización, payloads SQLi y XSS (**Repeater**), y envío de ráfagas para comprobar el bloqueo `429` (**Intruder** / **Repeater**) sobre el `LoadBalancer` real en Amazon EKS. |

#### 8.1 Áreas Evaluadas en la Aplicación
| Área | Qué se comprobó en InmoGeo | Resultado / Control verificado |
| :--- | :--- | :--- |
| **Autenticación** | Si es posible acceder al panel administrativo sin iniciar sesión o con claves erróneas. | `POST /api/auth/login` exige credenciales válidas y `GET /api/inquiries` / `PATCH /api/apartments/:id` devuelven `401` sin sesión. |
| **Autorización** | Si un visitante anónimo puede ejecutar operaciones de administrador o modificar departamentos. | `PATCH /api/apartments/:id` bloquea peticiones sin token JWT o `X-Admin-Key` válido (`BS-02`). |
| **Inyección SQL** | Si las entradas (`:id`, `?search=`, `?status=`) permiten manipular consultas SQL. | `zod` rechaza formatos inválidos (`400`) y el repositorio usa consultas parametrizadas (`$1, $2...`) en PostgreSQL (`BS-03`). |
| **XSS** | Si es posible ejecutar scripts (`<script>alert(1)</script>`) mediante entradas del usuario. | La API responde JSON con `nosniff`, React escapa el DOM y `CSP` (`script-src 'self'`) bloquea scripts inline (`BS-04a` / `BS-04b`). |
| **API REST** | Si los endpoints exponen datos o aceptan operaciones sin validación ni límites. | Validación de esquemas, límite de cuerpo `16kb`, bloqueo `409` en unidades vendidas y `express-rate-limit` (`BS-05`). |
| **Gestión de sesiones** | Si los tokens JWT están protegidos contra alteración o expiración. | Firma criptográfica HMAC-SHA256 con expiración de 1 hora; cualquier alteración devuelve `401` (`BS-01b`). |
| **Configuración** | Si existen cabeceras inseguras o exposición de versiones del servidor. | `server_tokens off`, `CSP`, `X-Frame-Options: SAMEORIGIN`, `nosniff`, `Permissions-Policy` y `COOP/COEP/CORP` (`BS-06`). |
| **Información sensible** | Si se exponen contraseñas, tokens, teléfonos o trazas de error (`stack`). | Correos enmascarados (`ca***@ejemplo.pe`), sin teléfonos en listado, `Cache-Control: no-store` y errores `500` genéricos. |

#### 8.2 Protocolo de Trabajo (Metodología OWASP WSTG)
La guía **OWASP Web Security Testing Guide (WSTG)** establece un marco estándar y reproducible para evaluar la seguridad de aplicaciones web desde el reconocimiento inicial de la superficie hasta la validación de mitigaciones e informe final, evitando pruebas aisladas o desordenadas:

| Fase WSTG | Actividad | Aplicación en el proyecto |
| :--- | :--- | :--- |
| **1. Reconocimiento** | Identificar información, rutas y superficie de la aplicación. | Levantamiento de servicios en entorno local (`5173` frontend, `4000` API, `5432` PostgreSQL), inventario de rutas `/api/*`, formularios (visita/reserva y login) y posterior verificación de la URL pública del `LoadBalancer` en EKS (`puerto 80`). |
| **2. Análisis** | Identificar posibles vulnerabilidades en código y configuración. | Revisión en local de rutas sin autorización (`GET /api/inquiries`, `PATCH /api/apartments/:id`), cabeceras faltantes y validación de entradas antes del PR #2. |
| **3. Escaneo** | Utilizar **OWASP ZAP** para detección automatizada. | ZAP Baseline (`2.17.1`) en **local** sobre Docker:<br>• **As-Is (PR #1):** `1 High, 2 Medium, 6 Low, 2 Info` (Web) y `0 High, 1 Medium, 1 Low, 1 Info` (API).<br>• **To-Be (PR #2):** `0 High, 0 Medium, 0 Low` (`2 Info` en Web y `1 Info` en API por `Cache-Control: no-store`). |
| **4. Explotación controlada** | Comprobar vulnerabilidades y mitigaciones en el entorno desplegado. | Pruebas de seguridad y pentesting:<br>• **Vitest + Supertest (CI):** `10` pruebas OWASP (`MITIGADO-01` a `10`) en [security-audit.test.ts](./backend/tests/security-audit.test.ts).<br>• **Postman (Local y EKS):** `16` casos de seguridad/API en [InmoGeo-OWASP-Tests.postman_collection.json](./docs/postman/InmoGeo-OWASP-Tests.postman_collection.json).<br>• **Burp Suite (Producción EKS):** `6` escenarios de penetración (`BS-01` a `BS-06`) en [BANCO-DE-PRUEBAS.md](./pruebas/BANCO-DE-PRUEBAS.md). |
| **5. Evaluación** | Clasificar los riesgos encontrados. | Mapeo sobre las categorías aplicables de **OWASP Top 10 (2021)** (`A01`-`A07`, `A09`) y **OWASP API Security Top 10 (2023)** (`API1`, `API3`, `API4`, `API6`) en [docs/security-audit-evidences.md](./docs/security-audit-evidences.md). |
| **6. Informe** | Presentar evidencias y recomendaciones. | Documentación en [docs/security-mitigations-report.md](./docs/security-mitigations-report.md), [pruebas/BANCO-DE-PRUEBAS.md](./pruebas/BANCO-DE-PRUEBAS.md) y `evidencias/`. |

#### 8.3 Controles Técnicos Implementados (Qué es cada componente)
- **`zod`:** Librería de validación estricta de esquemas en TypeScript; verifica tipo, formato, longitud y rango de cada parámetro antes de que llegue a la lógica o a SQL.
- **`helmet`:** Middleware de Express que inyecta cabeceras HTTP defensivas (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`) y oculta `X-Powered-By`.
- **`express-rate-limit`:** Limitador de peticiones por IP (`apiLimiter`: 500, `inquiryLimiter`: 15, `loginLimiter`: 20 en ventanas de 15 minutos) para mitigar fuerza bruta y abuso (`429 Too Many Requests`).
- **`CORS` por lista blanca:** Política que restringe qué orígenes web tienen permiso para consumir la API desde el navegador.
- **`JWT HMAC-SHA256` y `crypto.timingSafeEqual`:** Tokens firmados criptográficamente para sesiones administrativas y comparación en tiempo constante de claves para evitar ataques de temporización.
- **`server_tokens off` (Nginx):** Directiva en [nginx.conf](./frontend/nginx.conf) que oculta el número de versión de Nginx en las respuestas HTTP.

A continuación se presenta en orden cronológico lo que se ejecutó, los hallazgos corregidos y cada captura explicada individualmente:

---

### Fase 1: Auditoría Inicial con OWASP ZAP (`pr-1-evidencias` - PR #1)
Se ejecutó **OWASP ZAP Baseline (`2.17.1`)** sobre la app antes del endurecimiento para identificar brechas de seguridad.

- **1.1 Resumen ZAP Web (PR #1):** Conteo inicial en el frontend (`1 High, 2 Medium, 6 Low, 2 Info`).

  ![ZAP Web PR 1 Resumen](evidencias/01-owasp-zap/01-pr1-zap-web-resumen.jpg)

- **1.2 Detalle de alertas Web (PR #1):** Hallazgos reportados por ZAP sobre el frontend Nginx y su impacto potencial:

  | Alerta / Problema Reportado | Qué podría ocasionar |
  | :--- | :--- |
  | Ausencia de `Content-Security-Policy` (CSP) | Si alguien logra meter código JavaScript malicioso en la web, el navegador lo ejecuta y puede robar la sesión del asesor. |
  | Ausencia de `X-Frame-Options` (Anti-clickjacking) | Una página falsa puede mostrar InmoGeo dentro de un cuadro invisible y engañar al usuario para que haga clic en botones sin darse cuenta. |
  | Ausencia de `X-Content-Type-Options` | El navegador puede confundir una imagen o archivo normal y ejecutarlo por error como si fuera código. |
  | Ausencia de `Permissions-Policy` y `COOP / COEP / CORP` | Otras pestañas o scripts externos podrían intentar pedir permiso de cámara, micrófono o ubicación, o leer datos de la ventana abierta. |
  | Exposición de versión `nginx/1.27.5` (`Server`) | Al mostrar la versión exacta del servidor, un atacante sabe qué fallas conocidas de esa versión puede intentar explotar. |

  ![ZAP Web PR 1 Alertas](evidencias/01-owasp-zap/02-pr1-zap-web-alertas.jpg)

- **1.3 Resumen ZAP API (PR #1):** Conteo inicial de hallazgos sobre el backend Express (`0 High, 1 Medium, 1 Low, 1 Info`).

  ![ZAP API PR 1 Resumen](evidencias/01-owasp-zap/03-pr1-zap-api-resumen.jpg)

- **1.4 Detalle de alertas API en ZAP (PR #1):** Alertas reportadas por **OWASP ZAP** sobre el backend Express en la captura inferior:

  | Alerta Reportada por ZAP | Qué podría ocasionar |
  | :--- | :--- |
  | `CSP: Failure to Define Directive with No Fallback` | Al faltar reglas de respaldo, si ocurriera otra falla en la web un atacante podría redirigir el envío de un formulario hacia otro sitio. |
  | `Permissions Policy Header Not Set` | Las respuestas de la API no dejan bloqueado de forma explícita el uso de cámara, micrófono o ubicación en el navegador. |

  ![ZAP API PR 1 Alertas](evidencias/01-owasp-zap/04-pr1-zap-api-alertas.jpg)

---

### Fase 2: Mitigaciones y Re-escaneo Limpio (`pr-2-mitigaciones` - PR #2)
Correcciones aplicadas en **Frontend** y **Backend** a partir de [docs/security-audit-evidences.md](./docs/security-audit-evidences.md) y [BANCO-DE-PRUEBAS.md](./pruebas/BANCO-DE-PRUEBAS.md):

#### Mitigaciones en Frontend (Nginx)
| Alerta Mitigada | Dónde aplica (Ejemplo) | Qué podría ocasionar | Qué se modificó y archivo |
| :--- | :--- | :--- | :--- |
| Ausencia de `Content-Security-Policy` (CSP) | Formulario de visita/reserva y **Portal Asesores** | Ejecución de código malicioso en el navegador para robar la sesión del asesor. | Se agregó `Content-Security-Policy` (`default-src 'self'; script-src 'self'`) en [nginx.conf](./frontend/nginx.conf). |
| Ausencia de `X-Frame-Options` | Página principal del catálogo y mapa (`/`) | Mostrar el portal dentro de un cuadro invisible en otra web para robar clics del usuario. | Se agregó `X-Frame-Options: SAMEORIGIN` y `frame-ancestors 'self'` en [nginx.conf](./frontend/nginx.conf). |
| Ausencia de `X-Content-Type-Options` | Carga de imágenes de departamentos (`/images/*.jpg`) | Que el navegador confunda un archivo o imagen y lo ejecute como código. | Se agregó `X-Content-Type-Options: nosniff` en [nginx.conf](./frontend/nginx.conf). |
| Ausencia de `Permissions-Policy` y `COOP / COEP / CORP` | Carga inicial del navegador al abrir la web (`/`) | Que terceros intenten pedir cámara, micrófono o ubicación, o interactuar con la pestaña abierta. | Se agregaron `Permissions-Policy`, `COOP: same-origin`, `COEP: credentialless` y `CORP: same-origin` en [nginx.conf](./frontend/nginx.conf). |
| Exposición de versión `nginx/1.27.5` | Respuesta HTTP de cualquier vista o imagen servida | Mostrar la versión exacta del servidor facilita que un atacante busque fallas conocidas de esa versión. | Se configuró `server_tokens off;` en [nginx.conf](./frontend/nginx.conf). |

#### Mitigaciones en Backend (API Express y Dominio)
| ID / Alerta Mitigada | Dónde aplica (Ejemplo) | Qué podría ocasionar | Qué se modificó y archivo |
| :--- | :--- | :--- | :--- |
| Alertas ZAP API (`CSP` fallback y `Permissions-Policy`) | Respuesta JSON de `GET /api/buildings` | Redirigir formularios hacia otro sitio o dejar sin bloquear sensores del navegador. | Se declararon `frameAncestors`, `formAction` y `baseUri` en `"'self'"`, `Permissions-Policy` y `Cache-Control: no-store` en [createHttpApp.ts](./backend/src/infrastructure/http/createHttpApp.ts). |
| **`HALLAZGO-01`** - Ausencia de cabeceras defensivas | Endpoint de estado `GET /api/health` | Permitir que otra web incruste respuestas o confunda el tipo de archivo devuelto. | Se configuró `helmet` completo y se deshabilitó `X-Powered-By` en [createHttpApp.ts](./backend/src/infrastructure/http/createHttpApp.ts). |
| **`HALLAZGO-02`** - CORS abierto (`*`) | Llamada del catálogo desde un dominio externo no autorizado | Cualquier página externa maliciosa podría consultar los datos de la API desde el navegador del usuario. | Se restringió `cors` a la lista blanca `ALLOWED_ORIGINS` en [createHttpApp.ts](./backend/src/infrastructure/http/createHttpApp.ts). |
| **`HALLAZGO-03` y `MITIGADO-08`** - Parámetros sin validar | Barra de búsqueda (`?search=`) y filtro de precio (`minPrice=-5000`) | Enviar precios negativos, estados inventados o texto con comillas (`'`) podría provocar errores en la base de datos o alterar búsquedas. | Se validaron `params`, `query` y `body` con esquemas `zod` (`400 Bad Request`) y consultas SQL parametrizadas en [createHttpApp.ts](./backend/src/infrastructure/http/createHttpApp.ts) y [SqlRealEstateRepository.ts](./backend/src/infrastructure/persistence/SqlRealEstateRepository.ts). |
| **`HALLAZGO-04`** - Fuga de `stack trace` en error `500` | Ruta de diagnóstico `GET /api/debug-error` | Mostrar el detalle técnico del error revela rutas de carpetas del servidor y librerías usadas. | Se incorporó manejador centralizado de errores que devuelve JSON genérico sin `stack` en [createHttpApp.ts](./backend/src/infrastructure/http/createHttpApp.ts). |
| **`HALLAZGO-05`** - Exposición pública de PII | Tabla de interesados en **Portal Asesores** (`GET /api/inquiries`) | Cualquier persona sin iniciar sesión podía ver nombres, correos y teléfonos completos de todos los compradores. | Se exigió autorización administrativa, `Cache-Control: no-store`, correo enmascarado (`maskBuyerEmail`) y omisión de teléfono en [ListInquiriesUseCase.ts](./backend/src/application/use-cases/ListInquiriesUseCase.ts). |
| **`HALLAZGO-06`** - Integridad comercial sin validar | Formulario de visita/reserva (`POST /api/inquiries`) | Permitía reservar departamentos ya vendidos y registrar correos o teléfonos inventados. | Se aplicó validación `zod` en correo/teléfono y regla de dominio `ConflictError` (`409`) en [ApartmentPolicy.ts](./backend/src/domain/services/ApartmentPolicy.ts) / [CreateInquiryUseCase.ts](./backend/src/application/use-cases/CreateInquiryUseCase.ts). |
| **`HALLAZGO-07`** - Sin Rate Limiting ni límite de payload | Formulario de login (`POST /api/auth/login`) y reservas (`POST /api/inquiries`) | Un atacante podía probar miles de contraseñas seguidas, llenar la base de reservas falsas o tumbar el servidor con mensajes enormes. | Se agregaron `apiLimiter` (500), `inquiryLimiter` (15), `loginLimiter` (20) y `express.json({ limit: '16kb' })` en [createHttpApp.ts](./backend/src/infrastructure/http/createHttpApp.ts). |
| **`MITIGADO-09` y `MITIGADO-10`** - Edición administrativa y sesión JWT | Inicio de sesión y edición de precio en **Portal Asesores** (`PATCH /api/apartments/1`) | Cualquier visitante podía cambiar el precio o estado de un departamento sin permiso, o entrar con un token falsificado. | Se implementó login con JWT HMAC-SHA256 (`1h`), `X-Admin-Key` con `crypto.timingSafeEqual` y bloqueo `401` en [jwt.ts](./backend/src/infrastructure/http/jwt.ts) y [createHttpApp.ts](./backend/src/infrastructure/http/createHttpApp.ts). |

- **2.1 Consola ZAP Automation (PR #2):** Ejecución automatizada sin fallos nuevos (`PASS: 67`, `FAIL-NEW: 0`).

  ![ZAP Terminal PR 2](evidencias/01-owasp-zap/05-pr2-zap-api-terminal.jpg)

- **2.2 Reporte ZAP API limpio (PR #2):** Resultado `0 High, 0 Medium, 0 Low` (`1 Info` esperado por `Cache-Control: no-store`).

  ![ZAP API PR 2 Limpio](evidencias/01-owasp-zap/06-pr2-zap-api-limpio.jpg)

- **2.3 Reporte ZAP Web limpio (PR #2):** Portal Nginx endurecido con `0 High, 0 Medium, 0 Low`.

  ![ZAP Web PR 2 Limpio](evidencias/01-owasp-zap/07-pr2-zap-web-limpio.jpg)

---

### Fase 3: Pruebas Funcionales y OWASP en Postman (`evidencias/02-postman/`)
Validación de los 16 casos de [InmoGeo-OWASP-Tests.postman_collection.json](./docs/postman/InmoGeo-OWASP-Tests.postman_collection.json) en local y contra el `LoadBalancer` en AWS EKS.

- **3.1 Cabeceras de seguridad (`GET /api/health`):** Verifica `200 OK`, `Permissions-Policy`, `Cache-Control: no-store` y `RateLimit-Limit: 500`.

  ![Postman Cabeceras](evidencias/02-postman/08-postman-headers-seguridad.jpg)

- **3.2 Validación de rango numérico (`minPrice=-5000`):** `zod` bloquea precios negativos con `400 Bad Request`.

  ![Postman minPrice](evidencias/02-postman/09-postman-validacion-minprice.jpg)

- **3.3 Bloqueo PII sin autorización (`GET /api/inquiries`):** Rechaza solicitudes sin credenciales con `401 Unauthorized`.

  ![Postman 401 sin Auth](evidencias/02-postman/10-postman-pii-sin-auth-401.jpg)

- **3.4 Acceso autorizado con PII enmascarado:** Con clave administrativa devuelve `200 OK`, correo enmascarado (`ca***@ejemplo.pe`) y sin teléfono.

  ![Postman PII enmascarado](evidencias/02-postman/11-postman-pii-con-auth-enmascarado.jpg)

- **3.5 Validación contra SQLi / tipos inválidos (`status=invalido&buildingId=abc`):** Responde `400 Bad Request` antes de llegar a la base de datos.

  ![Postman Status inválido](evidencias/02-postman/12-postman-consulta-status-invalido-400.jpg)

- **3.6 Ejecución completa en la nube EKS:** Collection Runner sobre el `LoadBalancer` de AWS pasando todos los casos.

  ![Postman Run EKS](evidencias/02-postman/13-postman-collection-run-eks.jpg)

---

### Fase 4: Infraestructura CI/CD en AWS ECR y Amazon EKS `1.35` (`evidencias/03-cicd-aws-eks/`)
Se automatizó la construcción y despliegue mediante GitHub Actions. Durante el proceso se añadieron permisos IAM `eks:*` para `eksctl` y se ajustó [k8s/postgres.yaml](./k8s/postgres.yaml) a `emptyDir: {}` porque EKS `1.35` no trae `aws-ebs-csi-driver` por defecto.

- **4.1 Workflow de Provisión (`Infraestructura AWS`):** Creación automatizada del clúster EKS `1.35` y repositorios ECR desde GitHub Actions.

  ![Provision Cluster GitHub Actions](evidencias/03-cicd-aws-eks/01-provision-cluster-github-actions.jpg)

- **4.2 Workflow CI/CD (`InmoGeo CI/CD`):** Pipeline completo en verde (`ci` -> `build-ecr` -> `deploy-eks`) desplegando las imágenes a Kubernetes.

  ![GitHub Actions CI/CD EKS](evidencias/03-cicd-aws-eks/02-github-actions-cicd-eks.jpg)

- **4.3 Amazon ECR:** Repositorios privados `inmogeo-backend` e `inmogeo-frontend` con las imágenes publicadas por CI/CD.

  ![AWS ECR](evidencias/03-cicd-aws-eks/03-ecr-repositorios.jpg)

- **4.4 Amazon EKS (`1.35`):** Clúster `inmogeo-eks` activo en `us-east-1` ejecutando los pods y servicios de Kubernetes.

  ![AWS EKS](evidencias/03-cicd-aws-eks/04-eks-cluster.jpg)

- **4.5 Instancias EC2 (`c7i-flex.large`):** Nodos trabajadores elegibles para AWS Free Tier soportando el clúster.

  ![AWS EC2](evidencias/03-cicd-aws-eks/05-ec2-nodos.jpg)

---

### Fase 5: Pruebas de Penetración en Burp Suite contra EKS (`evidencias/04-burp-suite-eks/`)
Pruebas manuales en **Burp Repeater / Intruder** directamente sobre `http://a2ce7dfdfd2f646e8ab56c66b620d73c-2017154571.us-east-1.elb.amazonaws.com`.

- **`BS-01a` - Autenticación JWT válida (`OWASP A07:2021`):** Con el token obtenido en `POST /api/auth/login`, `GET /api/inquiries` autoriza con `200 OK`.

  ![BS-01a Token Válido](evidencias/04-burp-suite-eks/BS-01a-token-valido.jpg)

- **`BS-01b` - Manipulación de firma JWT (`OWASP A07:2021`):** Al alterar 1 carácter del `Bearer`, el backend rechaza el token con **`401 Unauthorized`**.

  ![BS-01b Token Inválido](evidencias/04-burp-suite-eks/BS-01b-token-invalido-401.jpg)

- **`BS-02` - Autorización en edición administrativa (`OWASP A01:2021`):** Enviar `PATCH /api/apartments/1` sin `Authorization` ni `X-Admin-Key` es bloqueado con **`401 Unauthorized`**.

  ![BS-02 Autorización PATCH 401](evidencias/04-burp-suite-eks/BS-02-autorizacion-patch-401.jpg)

- **`BS-03` - Inyección SQL (`OWASP A03:2021`):** Enviar `1' OR 1=1--` en la ruta `/api/apartments/...` es rechazado por `zod` con **`400 Bad Request`** antes de llegar a PostgreSQL.

  ![BS-03 SQLi Bloqueado](evidencias/04-burp-suite-eks/BS-03-sqli-bloqueado.jpg)

- **`BS-04a` - XSS en campo de texto (`OWASP A03:2021`):** Enviar `<script>alert(1)</script>` en `notes` devuelve JSON puro (`application/json`) con `Content-Security-Policy` (`script-src 'self'`), impidiendo ejecución de scripts.

  ![BS-04a XSS JSON CSP](evidencias/04-burp-suite-eks/BS-04a-xss-json-csp.jpg)

- **`BS-04b` - XSS en campo tipado (`OWASP A03:2021`):** Enviar `<script>alert(1)</script>` en `buyerEmail` es rechazado directamente con **`400 Bad Request`**.

  ![BS-04b XSS Rechazado 400](evidencias/04-burp-suite-eks/BS-04b-xss-rechazado-400.jpg)

- **`BS-05a` - Rate Limiting en ráfaga (`OWASP API4:2023`):** Ejecución automatizada sobre `POST /api/auth/login` hasta agotar la cuota del `loginLimiter` (`RateLimit-Remaining: 0`).

  ![BS-05 Rate Limit 429](evidencias/04-burp-suite-eks/BS-05-rate-limit-429.jpg)

- **`BS-05b` - Bloqueo efectivo `429 Too Many Requests`:** Al superar los 20 intentos por IP en 15 minutos, el servidor bloquea con **`429`**.

  ![BS-05 Rate Limit 429 - 1](evidencias/04-burp-suite-eks/BS-05-rate-limit-429-1.jpg)

- **`BS-05c` - Respuesta JSON del bloqueo `429`:** Confirma el mensaje controlado sin filtrar detalles internos.

  ![BS-05 Rate Limit 429 - 2](evidencias/04-burp-suite-eks/BS-05-rate-limit-429-2.jpg)

- **`BS-06` - Cabeceras de seguridad Nginx/API (`OWASP A05:2021`):** `Server: nginx` sin versión, sin `X-Powered-By`, `nosniff`, `SAMEORIGIN`, `CSP` y `Cache-Control: no-store`.

  ![BS-06 Cabeceras Seguridad](evidencias/04-burp-suite-eks/BS-06-cabeceras-seguridad.jpg)
