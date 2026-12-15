# Evidencias de Auditoría de Seguridad (PR 1)

**Proyecto:** InmoGeo — Plataforma de Venta de Departamentos  
**Fecha:** 2026-12-15  
**Marco de referencia:** OWASP Top 10 (2021) & OWASP API Security Top 10 (2023)  
**Estado evaluado:** Versión inicial funcional (`pr-1-evidencias`)

---

## 1. Resumen Ejecutivo
Se ejecutó una evaluación de seguridad (revisión estática de código, análisis de configuración HTTP/API y suite automatizada `backend/tests/security-audit.test.ts`) sobre el backend Express/TypeScript y la configuración de despliegue.

Se identificaron **7 hallazgos de seguridad** (2 Altos, 4 Medios, 1 Bajo) que serán mitigados en el segundo Pull Request (`pr-2-mitigaciones`).

---

## 2. Matriz de Hallazgos y Evidencias

| ID | Categoría OWASP | Severidad | Descripción del Hallazgo | Evidencia Verificada |
|---|---|---|---|---|
| **HALLAZGO-01** | `A05:2021` Security Misconfiguration | Media | Ausencia de cabeceras HTTP de seguridad (`Helmet`). No se envían `X-Content-Type-Options`, `X-Frame-Options` ni `Content-Security-Policy`. | Prueba `security-audit.test.ts` confirma cabeceras `undefined` en `GET /api/health`. |
| **HALLAZGO-02** | `A05:2021` Security Misconfiguration | Media | Política CORS abierta (`Access-Control-Allow-Origin: *`). Permite peticiones desde cualquier origen externo no autorizado. | Petición con `Origin: https://sitio-no-autorizado.example` recibe `Access-Control-Allow-Origin: *`. |
| **HALLAZGO-03** | `A03:2021` Injection / `API3:2023` | Media | Ausencia de validación estricta de esquemas en parámetros de consulta (`query`) y cuerpo (`body`). Acepta valores negativos (`minPrice=-5000`) o formatos inválidos. | `GET /api/apartments?minPrice=-5000` responde `200 OK` en lugar de `400 Bad Request`. |
| **HALLAZGO-04** | `A05:2021` Security Misconfiguration | Media | Fuga de información interna (`stack trace`) en respuestas de error HTTP `500`. | `GET /api/debug-error` devuelve JSON con la propiedad `stack` exponiendo rutas del servidor. |
| **HALLAZGO-05** | `A01:2021` Broken Access Control | **Alta** | Exposición pública de datos personales (PII: correos electrónicos y teléfonos de compradores) en `GET /api/inquiries` sin autenticación ni enmascaramiento. | `GET /api/inquiries` devuelve `200 OK` con `buyer_email` y `buyer_phone` en texto plano. |
| **HALLAZGO-06** | `API6:2023` Unrestricted Access to Sensitive Business Flows | **Alta** | Fallo de lógica de negocio e integridad: permite registrar solicitudes de compra sobre departamentos en estado `vendido` y sin validar formato de correo/teléfono. | `POST /api/inquiries` sobre unidad `1801-A` (`vendido`) responde `201 Created`. |
| **HALLAZGO-07** | `API4:2023` Unrestricted Resource Consumption | Baja | Ausencia de *Rate Limiting* y de límite estricto de tamaño de payload JSON (`16kb`), exponiendo la API a abuso o spam de solicitudes. | Respuestas carecen de cabeceras `RateLimit-Limit` / `X-RateLimit-Limit`. |

---

## 3. Evidencia de Ejecución de Pruebas (`vitest run`)
Ejecución realizada sobre `backend/`:
- `tests/app.test.ts`: **5/5 pruebas funcionales aprobadas**.
- `tests/security-audit.test.ts`: **7/7 pruebas de auditoría aprobadas** (confirmando la presencia de los 7 hallazgos listados arriba).
- `frontend`: `tsc -b && vite build` compilado sin errores.

---

## 4. Plan de Remediación (PR 2)
En la rama `pr-2-mitigaciones` se aplicarán las siguientes correcciones:
1. Middleware `helmet()` para cabeceras HTTP seguras.
2. CORS restringido mediante lista blanca (`ALLOWED_ORIGINS`).
3. Validación estricta con `zod` en `params`, `query` y `body`.
4. Middleware centralizado de errores sin exposición de `stack`.
5. Protección de PII en `GET /api/inquiries` (control mediante `X-Admin-Key` o enmascaramiento).
6. `express-rate-limit` + `express.json({ limit: '16kb' })`.
7. Validación de existencia y disponibilidad (`status !== 'vendido'`) antes de registrar reservas.
