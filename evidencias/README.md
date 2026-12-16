# Evidencias de Auditoría, CI/CD en AWS EKS y Pentesting - InmoGeo

Este directorio reúne en orden cronológico todas las evidencias de **auditoría de seguridad**, **pruebas funcionales**, **despliegue automatizado CI/CD en AWS (ECR + EKS 1.35)** y **pruebas de penetración manuales en la nube**.

### Herramientas de Análisis y Validación Utilizadas
- **OWASP ZAP Baseline (`2.17.1`) - Análisis automatizado (DAST):** Escaneo de superficie sobre frontend y API para detectar cabeceras ausentes, fugas de versión y directivas `CSP` incompletas (PR #1), y comprobar su cierre limpio (PR #2).
- **Vitest + Supertest - Verificación continua (CI):** Regresión automatizada de controles OWASP antes de construir imágenes hacia AWS ECR.
- **Postman (`InmoGeo-OWASP-Tests`) - Comprobación funcional y de API REST:** Ejecución de los 16 casos de contrato y seguridad (`400`, `401`, `409`, `200`, PII) en local y sobre EKS.
- **Burp Suite (Proxy, Repeater e Intruder) - Pentesting manual en la nube:** Interceptación y alteración directa de tokens JWT, cabeceras, payloads SQLi/XSS y ráfagas de fuerza bruta (`429`) contra el `LoadBalancer` desplegado en Amazon EKS.

### Metodología OWASP WSTG y Áreas Evaluadas
El proceso partió de un análisis en **entorno local (Docker)** con **OWASP ZAP** para detectar las fallas iniciales (PR #1), continuó con la remediación y re-escaneo limpio en local (PR #2), pasó por el despliegue automatizado **CI/CD** hacia **Amazon EKS** tras el merge a `main`, y cerró con la validación en producción mediante **Postman** y **Burp Suite** (`BS-01` a `BS-06`) para confirmar que todos los escenarios mitigados se cumplieran en la nube.

Se aplicó el protocolo **OWASP WSTG** en 6 fases (**1. Reconocimiento** de servicios locales `5173/4000/5432`, rutas `/api/*` y URL pública EKS -> **2. Análisis** en local -> **3. Escaneo con OWASP ZAP** en local PR #1 y PR #2 -> **4. Explotación controlada** tras CI/CD con Postman y Burp Suite en EKS -> **5. Evaluación** bajo OWASP Top 10 / API Top 10 -> **6. Informe y evidencias**) cubriendo las 8 áreas críticas: **Autenticación**, **Autorización**, **Inyección SQL**, **XSS**, **API REST**, **Gestión de sesiones**, **Configuración** e **Información sensible**.

- **Controles clave aplicados:** **`zod`** (validación estricta de tipos y rangos antes de SQL), **`helmet`** (cabeceras HTTP defensivas), **`express-rate-limit`** (bloqueo `429` ante fuerza bruta/spam), **`CORS`** por lista blanca, **`JWT HMAC-SHA256`** + `crypto.timingSafeEqual` y **`server_tokens off`** en Nginx.

---

## Estructura Organizada

```text
evidencias/
├── README.md                    # Este informe paso a paso con todas las evidencias
├── 01-owasp-zap/                # Fase 1 y 2: Escaneos OWASP ZAP Baseline (PR #1 y PR #2)
├── 02-postman/                  # Fase 3: Colección Postman (local y nube EKS)
├── 03-cicd-aws-eks/             # Fase 4: Infraestructura AWS ECR, EKS 1.35 y nodos EC2
└── 04-burp-suite-eks/           # Fase 5: Pruebas de penetración en Burp Suite contra EKS
```

---

## Fase 1: Auditoría Inicial con OWASP ZAP (`pr-1-evidencias` - PR #1)

### Qué se hizo
Se ejecutó el escáner **OWASP ZAP Baseline (`2.17.1`)** sobre el frontend (`http://host.docker.internal:5173`) y la API (`http://host.docker.internal:4000`) antes de aplicar endurecimiento, documentando las vulnerabilidades en [docs/security-audit-evidences.md](../docs/security-audit-evidences.md).

### Qué se encontró (impacto real y archivo modificado)

| Ámbito | Alerta / Problema Reportado | Qué podría ocasionar | Qué se modificó y archivo |
| :--- | :--- | :--- | :--- |
| Web (Nginx) | Ausencia de `Content-Security-Policy` (CSP) | Un atacante inyecta un `<script>` malicioso y el navegador lo ejecuta para robar el JWT de sesión del asesor (**XSS**). | Se agregó `CSP` (`default-src 'self'; script-src 'self'`) en [nginx.conf](../frontend/nginx.conf). |
| Web (Nginx) | Ausencia de `X-Frame-Options` | Un sitio falso incrusta InmoGeo en un `<iframe>` oculto para capturar clics sin consentimiento (**Clickjacking**). | Se agregó `X-Frame-Options: SAMEORIGIN` y `frame-ancestors 'self'` en [nginx.conf](../frontend/nginx.conf). |
| Web (Nginx) | Ausencia de `X-Content-Type-Options` | El navegador reinterpreta archivos estáticos con formato ambiguo como JavaScript ejecutable (*MIME Sniffing*). | Se agregó `X-Content-Type-Options: nosniff` en [nginx.conf](../frontend/nginx.conf). |
| Web (Nginx) | Ausencia de `Permissions-Policy` y `COOP / COEP / CORP` | Terceros podrían intentar solicitar permisos de cámara, micrófono o ubicación, o interactuar con la pestaña abierta. | Se agregaron `Permissions-Policy`, `COOP: same-origin`, `COEP: credentialless` y `CORP: same-origin` en [nginx.conf](../frontend/nginx.conf). |
| Web (Nginx) | Exposición de versión `nginx/1.27.5` (`Server`) | Divulgar la versión exacta facilita buscar exploits públicos específicos de esa compilación (*Information Disclosure*). | Se configuró `server_tokens off;` en [nginx.conf](../frontend/nginx.conf). |
| API (Express) | `CSP: Failure to Define Directive with No Fallback` *(ZAP)* | Sin directivas explícitas de respaldo, una falla secundaria permitiría redirigir formularios o incrustar respuestas. | Se definieron `frameAncestors`, `formAction` y `baseUri` en `"'self'"` dentro de [createHttpApp.ts](../backend/src/infrastructure/http/createHttpApp.ts). |
| API (Express) | `Permissions Policy Header Not Set` *(ZAP)* | Las respuestas del backend no bloqueaban explícitamente el acceso a sensores del cliente (cámara, micrófono, ubicación). | Se agregó `Permissions-Policy: geolocation=(), microphone=(), camera=()` y `Cache-Control: no-store` en [createHttpApp.ts](../backend/src/infrastructure/http/createHttpApp.ts). |
| API (Express) | Exposición pública de PII en `GET /api/inquiries` *(OWASP A01)* | Cualquier usuario anónimo podía extraer nombres, correos y teléfonos de compradores interesados. | Se exigió JWT o `X-Admin-Key` (`timingSafeEqual`) y enmascaramiento PII en [createHttpApp.ts](../backend/src/infrastructure/http/createHttpApp.ts) y [ListInquiriesUseCase.ts](../backend/src/application/use-cases/ListInquiriesUseCase.ts). |
| API (Express) | Modificación de unidades sin autorización en `PATCH /api/apartments/:id` *(OWASP A01/A07)* | Un atacante podía cambiar precios o estados de departamentos sin iniciar sesión como asesor. | Se añadió `POST /api/auth/login` con JWT HS256 y protección `401` en [jwt.ts](../backend/src/infrastructure/http/jwt.ts) y [createHttpApp.ts](../backend/src/infrastructure/http/createHttpApp.ts). |
| API (Express) | Sin Rate Limiting, validación estricta ni control de errores *(OWASP API4/A03/A05)* | Permitía fuerza bruta en login, spam de reservas, parámetros inválidos y fuga de `stack` en errores `500`. | Se incorporaron `apiLimiter`/`inquiryLimiter`/`loginLimiter`, `zod`, límite `16kb`, CORS whitelist y error handler genérico en [createHttpApp.ts](../backend/src/infrastructure/http/createHttpApp.ts). |

| # | Evidencia | Qué demuestra | Captura |
|---|---|---|---|
| 1 | Resumen ZAP Web (PR #1) | Conteo inicial de alertas en frontend (`1 High, 2 Medium, 6 Low`) | ![ZAP Web PR1 Resumen](./01-owasp-zap/01-pr1-zap-web-resumen.jpg) |
| 2 | Detalle de alertas Web (PR #1) | Listado de cabeceras defensivas faltantes y exposición de versión Nginx | ![ZAP Web PR1 Alertas](./01-owasp-zap/02-pr1-zap-web-alertas.jpg) |
| 3 | Resumen ZAP API (PR #1) | Conteo inicial de alertas en el backend Express | ![ZAP API PR1 Resumen](./01-owasp-zap/03-pr1-zap-api-resumen.jpg) |
| 4 | Detalle de alertas API (PR #1) | Alertas de `CSP` incompleto y `Permissions-Policy` ausente | ![ZAP API PR1 Alertas](./01-owasp-zap/04-pr1-zap-api-alertas.jpg) |

---

## Fase 2: Mitigaciones y Re-escaneo Limpio (`pr-2-mitigaciones` - PR #2)

### Qué se tuvo que hacer
Se aplicaron las remediaciones descritas en [docs/security-mitigations-report.md](../docs/security-mitigations-report.md):
- **Backend ([createHttpApp.ts](../backend/src/infrastructure/http/createHttpApp.ts)):** `helmet` con `CSP` estricto (`frame-ancestors 'self'`, `form-action 'self'`, `base-uri 'self'`), `Permissions-Policy`, `Cache-Control: no-store`, `app.disable('x-powered-by')`, CORS por lista blanca, validación `zod`, autenticación JWT HS256 (`POST /api/auth/login`) + `X-Admin-Key` con `crypto.timingSafeEqual`, enmascaramiento PII (`maskBuyerEmail`), límite JSON `16kb` y `express-rate-limit` independiente (`apiLimiter`: 500, `inquiryLimiter`: 15, `loginLimiter`: 20).
- **Frontend Nginx ([nginx.conf](../frontend/nginx.conf)):** `server_tokens off`, `Content-Security-Policy` (`script-src 'self'`), `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `COOP`, `COEP: credentialless`, `CORP` y `Permissions-Policy`.

| # | Evidencia | Qué demuestra | Captura |
|---|---|---|---|
| 5 | Consola ZAP Automation (PR #2) | Ejecución limpia con `PASS: 67` y `FAIL-NEW: 0` | ![ZAP Terminal PR2](./01-owasp-zap/05-pr2-zap-api-terminal.jpg) |
| 6 | Reporte ZAP API limpio (PR #2) | `0 High, 0 Medium, 0 Low` (`1 Info` esperado por `Cache-Control: no-store`) | ![ZAP API PR2 Limpio](./01-owasp-zap/06-pr2-zap-api-limpio.jpg) |
| 7 | Reporte ZAP Web limpio (PR #2) | `0 High, 0 Medium, 0 Low` en el portal Nginx endurecido | ![ZAP Web PR2 Limpio](./01-owasp-zap/07-pr2-zap-web-limpio.jpg) |

---

## Fase 3: Pruebas Funcionales y de Seguridad en Postman (`02-postman/`)

### Qué se probó
Validación automatizada de la colección [InmoGeo-OWASP-Tests.postman_collection.json](../docs/postman/InmoGeo-OWASP-Tests.postman_collection.json) (16 peticiones) tanto contra el entorno dockerizado local como contra el `LoadBalancer` desplegado en Amazon EKS.

| # | Caso Probado | Qué se validó y resultado | Captura |
|---|---|---|---|
| 8 | `GET /api/health` (`A05 / API4`) | `200 OK` con `Permissions-Policy`, `Cache-Control: no-store` y `RateLimit-Limit: 500` | ![Postman Headers](./02-postman/08-postman-headers-seguridad.jpg) |
| 9 | `GET /api/apartments?minPrice=-5000` (`A03`) | Validación `zod` rechaza precios negativos con `400 Bad Request` | ![Postman minPrice](./02-postman/09-postman-validacion-minprice.jpg) |
| 10 | `GET /api/inquiries` sin credenciales (`A01`) | Bloqueo de acceso no autorizado a PII de compradores con `401 Unauthorized` | ![Postman 401](./02-postman/10-postman-pii-sin-auth-401.jpg) |
| 11 | `GET /api/inquiries` con autorización (`A01/A02`) | `200 OK` con correo enmascarado (`ca***@ejemplo.pe`) y sin teléfono expuesto | ![Postman PII Enmascarado](./02-postman/11-postman-pii-con-auth-enmascarado.jpg) |
| 12 | `GET /api/apartments?status=invalido&buildingId=abc` (`A03`) | Rechazo de tipos y enums inválidos con `400 Bad Request` antes de llegar a SQL | ![Postman Status Inválido](./02-postman/12-postman-consulta-status-invalido-400.jpg) |
| 13 | Ejecución completa en la nube EKS | Collection Runner ejecutado contra AWS ELB con todos los casos en verde | ![Postman Run EKS](./02-postman/13-postman-collection-run-eks.jpg) |

---

## Fase 4: Infraestructura CI/CD en AWS ECR y Amazon EKS (`03-cicd-aws-eks/`)

### Qué se hizo y qué se tuvo que resolver
1. **Provisionamiento automatizado:** Mediante GitHub Actions ([infra-eks.yml](../.github/workflows/infra-eks.yml)) se crearon los repositorios privados en **Amazon ECR** (`inmogeo-backend`, `inmogeo-frontend`) y el clúster **Amazon EKS `1.35`** (`inmogeo-eks`) en `us-east-1` con instancias **`c7i-flex.large`** elegibles para AWS Free Tier.
2. **Corrección de permisos IAM (`eks:DescribeClusterVersions`):** El usuario IAM de CI (`inmogeo-github-ci`) requería permisos `eks:*`, `ssm:GetParameter`, `autoscaling:*` y `logs:*` para que `eksctl` pudiera consultar versiones y crear el clúster.
3. **Corrección de almacenamiento en EKS (`k8s/postgres.yaml`):** En el primer despliegue, `inmogeo-db` agotó el tiempo de rollout (`0 of 1 updated replicas`) porque EKS 1.35 no incluye `aws-ebs-csi-driver` para aprovisionar un `PersistentVolumeClaim`. Se actualizó [postgres.yaml](../k8s/postgres.yaml) para usar `emptyDir: {}`, logrando el rollout exitoso de los 3 pods (`inmogeo-db`, `inmogeo-backend`, `inmogeo-frontend`) y la exposición pública vía `LoadBalancer`.

| # | Servicio / Pipeline | Qué demuestra | Captura |
|---|---|---|---|
| 14 | GitHub Actions - Provisión EKS | Ejecución exitosa de [infra-eks.yml](../.github/workflows/infra-eks.yml) creando ECR y EKS `1.35` | ![Provision Cluster](./03-cicd-aws-eks/01-provision-cluster-github-actions.jpg) |
| 15 | GitHub Actions - CI/CD completo | Pipeline `ci` -> `build-ecr` -> `deploy-eks` en verde desplegando en EKS | ![GitHub Actions CI/CD](./03-cicd-aws-eks/02-github-actions-cicd-eks.jpg) |
| 16 | Amazon ECR | Repositorios `inmogeo-backend` e `inmogeo-frontend` con imágenes publicadas por CI/CD | ![AWS ECR](./03-cicd-aws-eks/03-ecr-repositorios.jpg) |
| 17 | Amazon EKS (`1.35`) | Clúster `inmogeo-eks` en estado `ACTIVE` | ![AWS EKS](./03-cicd-aws-eks/04-eks-cluster.jpg) |
| 18 | Instancias EC2 (`c7i-flex.large`) | Nodos trabajadores activos del clúster EKS en `us-east-1` | ![AWS EC2](./03-cicd-aws-eks/05-ec2-nodos.jpg) |

---

## Fase 5: Pruebas de Penetración Manuales en Burp Suite contra EKS (`04-burp-suite-eks/`)

**Objetivo evaluado en la nube:** `http://a2ce7dfdfd2f646e8ab56c66b620d73c-2017154571.us-east-1.elb.amazonaws.com`

### Resumen de Casos Ejecutados (`BS-01` a `BS-06`)

#### `BS-01` - Autenticación y Manipulación de JWT (`OWASP A07:2021`)
- **Qué se probó:** Se obtuvo un token JWT válido mediante `POST /api/auth/login` (`BS-01a`) y luego se alteró la firma del header `Authorization: Bearer <jwt>` en **Burp Repeater** (`BS-01b`) para verificar si el servidor aceptaba tokens manipulados.
- **Resultado comprobado:** Con token válido responde **`200 OK`**; al modificar 1 carácter del token responde **`401 Unauthorized`** (validación criptográfica HMAC-SHA256 en [jwt.ts](../backend/src/infrastructure/http/jwt.ts)).
- **Evidencias:**
  - **Token válido (`200 OK`):**

    ![BS-01a Token Válido](./04-burp-suite-eks/BS-01a-token-valido.jpg)

  - **Token alterado (`401 Unauthorized`):**

    ![BS-01b Token Inválido](./04-burp-suite-eks/BS-01b-token-invalido-401.jpg)

#### `BS-02` - Autorización y Control de Acceso Administrativo (`OWASP A01:2021`)
- **Qué se probó:** Se envió `PATCH /api/apartments/1` con `{"price_usd": 350000}` **sin** cabeceras `Authorization` ni `X-Admin-Key` desde **Burp Repeater** para comprobar si un usuario anónimo podía modificar precios o estados de departamentos.
- **Resultado comprobado:** El endpoint rechaza la modificación con **`401 Unauthorized`**.
- **Evidencia:**
  ![BS-02 Autorización PATCH 401](./04-burp-suite-eks/BS-02-autorizacion-patch-401.jpg)

#### `BS-03` - Inyección SQL (`OWASP A03:2021`)
- **Qué se probó:** Se inyectó el payload `1' OR 1=1--` en el parámetro de ruta (`GET /api/apartments/1'%20OR%201=1--`) para intentar manipular la consulta PostgreSQL y provocar errores SQL o volcado de registros.
- **Resultado comprobado:** La validación estricta de `zod` rechaza la entrada no numérica con **`400 Bad Request`** antes de llegar al repositorio SQL (donde además todas las consultas usan parámetros `$1, $2...`).
- **Evidencia:**
  ![BS-03 SQL Injection Bloqueado](./04-burp-suite-eks/BS-03-sqli-bloqueado.jpg)

#### `BS-04` - Cross-Site Scripting / XSS (`OWASP A03:2021`)
- **Qué se probó:** Se realizaron dos pruebas sobre `POST /api/inquiries` con el payload `<script>alert(1)</script>`:
  1. **`BS-04a` (en campo de texto `notes`):** Comprueba que la API responde estrictamente en `application/json` (`201 Created`) con `X-Content-Type-Options: nosniff` y `Content-Security-Policy` (`script-src 'self'`), impidiendo ejecución inline o en el DOM.
  2. **`BS-04b` (en campo tipado `buyerEmail`):** Comprueba que `zod` rechaza el payload XSS directamente con **`400 Bad Request`**.
- **Evidencias:**
  - **XSS en `notes` mitigado por JSON + `CSP`:**

    ![BS-04a XSS JSON CSP](./04-burp-suite-eks/BS-04a-xss-json-csp.jpg)

  - **XSS en `buyerEmail` rechazado (`400 Bad Request`):**

    ![BS-04b XSS Rechazado 400](./04-burp-suite-eks/BS-04b-xss-rechazado-400.jpg)

#### `BS-05` - Fuerza Bruta y Rate Limiting (`OWASP API4:2023`)
- **Qué se probó:** Se ejecutaron ráfagas repetitivas contra `POST /api/auth/login` usando **Burp Intruder** y **Burp Repeater** para superar el umbral del `loginLimiter` (`20` intentos por IP cada 15 minutos, considerando el balanceo entre nodos detrás del ELB de AWS).
- **Qué se observó:** Las cabeceras `RateLimit-Limit: 20` y `RateLimit-Remaining` decrecieron hasta `0`, momento en el cual las peticiones posteriores fueron bloqueadas con **`429 Too Many Requests`** y el mensaje `"Demasiados intentos de acceso. Intente nuevamente más tarde."`.
- **Evidencias:**
  - **Ejecución de ráfaga en Burp hasta agotar cuota (`RateLimit-Remaining: 0`):**

    ![BS-05 Rate Limit 429](./04-burp-suite-eks/BS-05-rate-limit-429.jpg)

  - **Bloqueo efectivo `429 Too Many Requests`:**

    ![BS-05 Rate Limit 429 - 1](./04-burp-suite-eks/BS-05-rate-limit-429-1.jpg)

  - **Detalle JSON de respuesta bloqueada (`429`):**

    ![BS-05 Rate Limit 429 - 2](./04-burp-suite-eks/BS-05-rate-limit-429-2.jpg)

#### `BS-06` - Configuración Segura y Cabeceras HTTP (`OWASP A05:2021`)
- **Qué se probó:** Inspección de cabeceras de respuesta en `GET /` (Nginx) y `GET /api/inquiries` (Express) en **Burp Repeater / Proxy**.
- **Resultado comprobado:**
  - `Server: nginx` sin número de versión expuesto y ausencia de `X-Powered-By`.
  - `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy` (`script-src 'self'`) y `Cache-Control: no-store` presentes.
- **Evidencia:**
  ![BS-06 Cabeceras de Seguridad](./04-burp-suite-eks/BS-06-cabeceras-seguridad.jpg)
