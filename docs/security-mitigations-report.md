# Reporte de Mitigaciones OWASP Top 10 (PR 2)

**Proyecto:** InmoGeo — Plataforma de Venta de Departamentos  
**Fecha:** 2026-12-15  
**Rama:** `pr-2-mitigaciones`

---

## 1. Cobertura Completa OWASP Top 10 (2021)

| Categoría OWASP Top 10 | Riesgo / Hallazgo Evaluado | Control Implementado | Evidencia Verificada | Estado |
|---|---|---|---|---|
| **A01:2021** Broken Access Control | Exposición pública de PII en `GET /api/inquiries` | Control por `X-Admin-Key` + enmascaramiento `maskBuyerEmail()` en dominio | `security-audit.test.ts` (`401` sin clave, `200` enmascarado) | **Mitigado** |
| **A02:2021** Cryptographic Failures | Almacenamiento en caché de respuestas con PII | Cabecera `Cache-Control: no-store` en `/api/inquiries` | `security-audit.test.ts` verifica `no-store` | **Mitigado** |
| **A03:2021** Injection | Parámetros y cuerpos sin validación estricta | Validación `zod` en frontera HTTP + SQL parametrizado (`?` / `$1`) | `security-audit.test.ts` (`400 Bad Request` en `minPrice=-5000` e IDs inválidos) | **Mitigado** |
| **A04:2021** Insecure Design | Reservas sobre unidades `vendido` o ya `reservado` | `ApartmentPolicy.assertAllowsInquiry()` en dominio (`409 Conflict`) | `security-audit.test.ts` (`409` en unidad vendida) + `app.test.ts` | **Mitigado** |
| **A05:2021** Security Misconfiguration | Sin `helmet`, CORS `*`, `X-Powered-By` y fuga de `stack` | `helmet`, CORS lista blanca (`ALLOWED_ORIGINS`), `x-powered-by` off, `500` genérico | `security-audit.test.ts` (`nosniff`, `SAMEORIGIN`, `CSP`, sin `stack`) | **Mitigado** |
| **A06:2021** Vulnerable Components | Dependencias de terceros desactualizadas | Auditoría `npm audit --omit=dev` en `backend/` y `frontend/` | **0 vulnerabilidades** en producción (`backend` y `frontend`) | **Verificado** |
| **A07:2021** Identification & Auth Failures | Comparación de clave administrativa vulnerable a *timing* | Comparación en tiempo constante con `crypto.timingSafeEqual` | `safeCompareKeys()` en `createHttpApp.ts` | **Mitigado** |
| **A08:2021** Software & Data Integrity | Payloads JSON malformados o sobredimensionados | `express.json({ limit: '16kb', strict: true })` + validación `zod` | Configurado en `createHttpApp.ts` | **Mitigado** |
| **A09:2021** Security Logging & Monitoring | Falta de trazabilidad ante accesos no autorizados o errores | `logSecurityEvent()` en JSON estructurado (sin registrar PII) | Eventos `UNAUTHORIZED_INQUIRIES_ACCESS` y `UNHANDLED_SERVER_ERROR` | **Mitigado** |
| **A10:2021** Server-Side Request Forgery (SSRF) | Peticiones salientes manipulables por el usuario | La API no realiza peticiones HTTP salientes con URLs de entrada | Revisión arquitectónica en `infrastructure/` | **Verificado** |

---

## 2. Verificación Automatizada
- `backend`: `vitest run` (**13/13 pruebas aprobadas**) y `tsc` sin errores.
- `frontend`: `tsc -b && vite build` sin errores.
- `npm audit --omit=dev`: **0 vulnerabilidades** en `backend/` y `frontend/`.
- `python harness/check.py`: **7/7 funcionalidades válidas**.
- Reporte pasivo complementario con OWASP ZAP: ver [zap-baseline-guide.md](./zap-baseline-guide.md).
