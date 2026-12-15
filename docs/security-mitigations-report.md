# Reporte de Mitigaciones de Seguridad (PR 2)

**Proyecto:** InmoGeo — Plataforma de Venta de Departamentos  
**Fecha:** 2026-12-15  
**Rama:** `pr-2-mitigaciones`

---

## 1. Resumen de Remediación
Se implementaron controles técnicos para mitigar los **7 hallazgos** documentados en `docs/security-audit-evidences.md` (PR 1).

| ID | Control Implementado | Archivo / Mecanismo | Estado |
|---|---|---|---|
| **HALLAZGO-01** | Cabeceras de seguridad HTTP (`CSP`, `X-Frame-Options`, `nosniff`, ocultamiento de `X-Powered-By`) | `helmet` en `backend/src/app.ts` | **Mitigado** |
| **HALLAZGO-02** | CORS restringido a lista blanca (`ALLOWED_ORIGINS`) y métodos `GET, POST` | `cors` en `backend/src/app.ts` | **Mitigado** |
| **HALLAZGO-03** | Validación estricta de tipos, rangos y formatos en `params`, `query` y `body` | `zod` en `backend/src/app.ts` | **Mitigado** |
| **HALLAZGO-04** | Manejador centralizado de errores sin exposición de `stack` | Middleware de error en `backend/src/app.ts` | **Mitigado** |
| **HALLAZGO-05** | Control de acceso (`X-Admin-Key`) y enmascaramiento de PII en `GET /api/inquiries` | `maskEmail` + header check en `backend/src/app.ts` | **Mitigado** |
| **HALLAZGO-06** | Validación de existencia y disponibilidad (`status !== 'vendido'`, `409 Conflict`) | Regla de negocio en `POST /api/inquiries` | **Mitigado** |
| **HALLAZGO-07** | *Rate limiting* (`100 req/15m` general, `15 req/15m` en reservas) y límite JSON `16kb` | `express-rate-limit` + `express.json` | **Mitigado** |

## 2. Verificación Automatizada
Todas las pruebas funcionales (`tests/app.test.ts`) y de verificación de seguridad (`tests/security-audit.test.ts`) fueron ejecutadas tras la remediación con resultado **100% aprobado (12/12)**.
