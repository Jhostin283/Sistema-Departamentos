# Reporte Técnico de Mitigaciones OWASP Top 10 (PR 2)

**Proyecto:** InmoGeo — Plataforma de Venta de Departamentos (Tingo María, Perú)  
**Rama evaluada:** `pr-2-mitigaciones`  
**Fecha:** 2026-12-15  

---

## 1. Protocolo, Alcance y Verificación
Se aplicaron las remediaciones correspondientes a los hallazgos del PR 1 ([security-audit-evidences.md](./security-audit-evidences.md)) cubriendo las **10 categorías de OWASP Top 10 (2021)** y **OWASP API Security Top 10 (2023)** sobre la Arquitectura Hexagonal del backend (`domain/`, `application/`, `infrastructure/`).

- **Suite automatizada:** `cd backend && npm run test:coverage` (`vitest run --coverage`) — **25/25 pruebas aprobadas** (`9` unitarias `CP-U01`..`CP-U09` + `6` funcionales + `10` de seguridad `MITIGADO-01`..`MITIGADO-10`), con **`88.35 %` de cobertura de líneas** validada por `python harness/check_coverage.py`.
- **Auditoría de dependencias:** `npm audit --omit=dev` en `backend/` y `frontend/` — **0 vulnerabilidades**.
- **Reporte OWASP ZAP:** Reportes limpios en [docs/zap/zap-report-pr2-api.html](./zap/zap-report-pr2-api.html) y [docs/zap/zap-report-pr2-web.html](./zap/zap-report-pr2-web.html) (`0 High / 0 Medium / 0 Low`).

---

## 2. Tabla Detallada de Pruebas, Valores Probados y Soluciones Implementadas

| ID | Categoría OWASP | Qué Exige la Regla | Endpoint y Valores Probados | Solución Implementada | Resultado Verificado (PR 2) |
|---|---|---|---|---|---|
| **MITIGADO-01** | `A05:2021` | Enviar cabeceras defensivas (`CSP`, `X-Frame-Options`, `nosniff`) y ocultar tecnología del servidor. | `GET /api/health` | Middleware `helmet()` con CSP explícito (`img-src 'self' data: https://*.tile.openstreetmap.org`) y `app.disable('x-powered-by')`. | `200 OK`, `x-content-type-options: nosniff`, `x-frame-options: SAMEORIGIN`, `content-security-policy` presente, `x-powered-by: undefined`. |
| **MITIGADO-02** | `A05:2021` | Permitir CORS únicamente desde orígenes confiables en lista blanca. | `GET /api/buildings` con `Origin: https://sitio-no-autorizado.example` vs `Origin: http://localhost:5173` | `cors()` con callback que valida contra `ALLOWED_ORIGINS` y restringe métodos a `GET, POST`. | Origen externo **no recibe** `access-control-allow-origin`; `http://localhost:5173` sí es permitido. |
| **MITIGADO-03** | `A03:2021` / `API3:2023` | Validar tipo, rango y formato de toda entrada antes de procesarla; parametrizar SQL. | `GET /api/apartments?minPrice=-5000`, `GET /api/buildings/abc`, `minPrice=500000&maxPrice=100000` | Esquemas `zod` (`positiveIntSchema`, `apartmentQuerySchema`, `inquiryBodySchema`) + SQL parametrizado. | Todos los casos inválidos responden **`400 Bad Request`** con detalle de campo. |
| **MITIGADO-04** | `A05:2021` / `A09:2021` | Nunca exponer `stack` ni detalles internos; registrar eventos de seguridad sin PII. | `GET /api/debug-error` | Middleware centralizado de errores + `logSecurityEvent()` en JSON estructurado. | Responde `500` con `{ "error": "Error interno del servidor" }` y **`stack: undefined`**. |
| **MITIGADO-05** | `A01:2021` / `A02:2021` / `A07:2021` | Proteger acceso a PII con autenticación segura, tiempo constante y sin caché HTTP. | `GET /api/inquiries` sin clave vs `X-Admin-Key: inmogeo-admin-2026` | `safeCompareKeys()` (`crypto.timingSafeEqual`), `Cache-Control: no-store` y `maskBuyerEmail()`. | Sin clave devuelve **`401`**; con clave devuelve `200`, `cache-control: no-store`, correo `ca***@ejemplo.pe` y sin `buyer_phone`. |
| **MITIGADO-06** | `A04:2021` / `API6:2023` | Garantizar invariantes de negocio en reservas y rechazar datos inválidos. | `POST /api/inquiries` sobre unidad `vendido`, sobre `id: 9999`, y con `buyerEmail: "correo-invalido"`, `buyerPhone: "123"` | `ApartmentPolicy.assertAllowsInquiry()` en dominio + `inquiryBodySchema` (`zod`). | Unidad `vendido` devuelve **`409 Conflict`**; inexistente **`404`**; correo/teléfono inválidos **`400`**. |
| **MITIGADO-07** | `API4:2023` / `A08:2021` | Limitar tasa de solicitudes y tamaño máximo de payload JSON. | `GET /api/buildings` y `POST /api/inquiries` | `express-rate-limit` (`500 req/15m` lectura, `15 req/15m` reservas, `20 req/15m` login) + `express.json({ limit: '16kb', strict: true })`. | Cabeceras `ratelimit-limit` y `ratelimit-remaining` activas en respuestas. |
| **MITIGADO-08** | `A03:2021` | Resistencia de filtros y búsqueda ante enums inválidos o comillas. | `GET /api/apartments?status=invalido&buildingId=abc` y `?search=301'` | Esquema `zod` + consultas SQL parametrizadas (`LIKE ?`). | `status=invalido` devuelve **`400`**; `search=301'` devuelve **`200`** seguro sin error SQL. |
| **MITIGADO-09** | `A01:2021` | Restringir edición de departamentos al rol administrador. | `PATCH /api/apartments/1` sin clave vs con `X-Admin-Key` / `Bearer` | `isAuthorizedAdmin()` + `UpdateApartmentUseCase` + validación `zod`. | Sin autorización devuelve **`401`**; autorizado actualiza precio/estado (`200 OK`). |
| **MITIGADO-10** | `A07:2021` | Autenticación segura con JWT firmado y rechazo de tokens alterados. | `POST /api/auth/login` (`ventas@inmogeo.pe` / `admin`) y `GET /api/inquiries` con token alterado | JWT HS256 (`jwt.ts`), `crypto.timingSafeEqual` y `loginLimiter` independiente (`20 req/15m`). | Clave errónea o token manipulado devuelve **`401`**; token válido autoriza (`200 OK`). |

---

## 3. Cobertura Adicional OWASP Top 10 (A06 y A10)
- **`A06:2021` (Componentes Vulnerables):** Ejecución de `npm audit --omit=dev` en `backend/` y `frontend/` con resultado **0 vulnerabilidades** en producción.
- **`A10:2021` (SSRF):** La arquitectura del backend no realiza llamadas HTTP salientes usando URLs provistas por el usuario; todas las consultas externas de mapas ocurren únicamente desde el navegador hacia OpenStreetMap.
