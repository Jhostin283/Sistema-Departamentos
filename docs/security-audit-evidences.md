# Reporte Técnico de Auditoría de Seguridad y Evidencias (PR 1)

**Proyecto:** InmoGeo — Plataforma de Venta de Departamentos (Tingo María, Perú)  
**Versión evaluada:** Rama `pr-1-evidencias` (estado inicial funcional)  
**Fecha:** 2026-12-15  

---

## 1. Protocolo y Metodología Utilizada
La evaluación se realizó bajo un enfoque **de caja gris (análisis estático + pruebas automatizadas de cumplimiento HTTP)** siguiendo:
1. **OWASP Top 10 (2021)** — Categorías `A01` a `A10`.
2. **OWASP API Security Top 10 (2023)** — Controles de consumo de recursos (`API4`), propiedades/validación (`API3`) y flujos de negocio (`API6`).
3. **Verificación automatizada:** Suite `backend/tests/security-audit.test.ts` (`vitest` + `supertest`) y auditoría de dependencias (`npm audit --omit=dev`).
4. **Escaneo pasivo complementario (OWASP ZAP):** Definido en [zap-baseline-guide.md](./zap-baseline-guide.md) mediante `ghcr.io/zaproxy/zaproxy:stable zap-baseline.py`.

---

## 2. Alcance de la Auditoría
| Componente | Dirección / Puerto | Elementos Evaluados |
|---|---|---|
| **Backend API (`inmogeo-backend`)** | `http://localhost:4000` | `GET /api/health`, `GET /api/buildings`, `GET /api/buildings/:id`, `GET /api/apartments`, `POST /api/inquiries`, `GET /api/inquiries`, `GET /api/debug-error` |
| **Frontend SPA (`inmogeo-frontend`)** | `http://localhost:5173` | Nginx reverse proxy `/api/`, cabeceras de respuesta y dependencias `npm` |
| **Base de Datos (`inmogeo-db`)** | `postgres:16-alpine :5432` | Parametrización SQL y aislamiento de credenciales |

---

## 3. Reglas OWASP Evaluadas y Qué Exige Cada Regla

| Código / Regla | Nombre de la Regla | Qué Dice la Regla |
|---|---|---|
| **A01:2021** | Broken Access Control | Todo endpoint que exponga datos personales (PII) o funciones administrativas debe exigir autenticación/autorización explícita y aplicar el principio de mínimo privilegio. |
| **A02:2021** | Cryptographic Failures | Los datos sensibles en tránsito o en caché HTTP no deben almacenarse ni exponerse sin protección (`Cache-Control: no-store`, enmascaramiento). |
| **A03:2021 / API3:2023** | Injection / Broken Object Property | Toda entrada externa (`params`, `query`, `body`) debe validarse por tipo, rango y formato en la frontera antes de llegar al dominio o a consultas SQL parametrizadas. |
| **A05:2021** | Security Misconfiguration | Los servidores deben enviar cabeceras defensivas (`CSP`, `X-Frame-Options`, `X-Content-Type-Options`), restringir CORS a orígenes confiables, ocultar `X-Powered-By` y nunca devolver `stack` en errores `500`. |
| **A06:2021** | Vulnerable & Outdated Components | Las dependencias de producción deben auditarse continuamente (`npm audit`) para evitar CVEs conocidos. |
| **API4:2023** | Unrestricted Resource Consumption | La API debe imponer límites de tasa (*Rate Limiting*) y tamaño máximo de cuerpo JSON para prevenir denegación de servicio o abuso masivo. |
| **API6:2023** | Unrestricted Access to Sensitive Business Flows | Los flujos críticos (reservas/compras) deben validar invariantes de negocio (no permitir solicitudes sobre unidades ya `vendido`s). |

---

## 4. Detalle de Pruebas Ejecutadas, Valores Probados y Resultados (PR 1)

| ID Prueba | Endpoint y Método | Valores / Entradas Probadas | Regla Aplicada | Resultado Observado (PR 1) | Análisis Técnico del Riesgo |
|---|---|---|---|---|---|
| **HALLAZGO-01** | `GET /api/health` | Petición estándar sin cabeceras especiales | `A05:2021` | `x-content-type-options: undefined`, `x-frame-options: undefined`, `content-security-policy: undefined` | Sin cabeceras de endurecimiento HTTP, el navegador queda expuesto a *clickjacking* y *MIME sniffing*. |
| **HALLAZGO-02** | `GET /api/buildings` | Cabecera `Origin: https://sitio-no-autorizado.example` | `A05:2021` | `200 OK` con `Access-Control-Allow-Origin: *` | Cualquier dominio externo malicioso puede realizar lecturas CORS contra la API desde el navegador del usuario. |
| **HALLAZGO-03** | `GET /api/apartments` | Query `minPrice=-5000` | `A03:2021` / `API3:2023` | `200 OK` (acepta precio negativo sin rechazar) | La ausencia de validación de esquemas permite rangos ilógicos y tipos no controlados en filtros. |
| **HALLAZGO-04** | `GET /api/debug-error` | Invocación de ruta que lanza `Error('Error interno simulado...')` | `A05:2021` | `500 Internal Server Error` con `{ "error": ..., "stack": "Error: ...\n at ..." }` | La fuga del *stack trace* revela rutas internas del servidor, estructura de carpetas y versiones de librerías. |
| **HALLAZGO-05** | `GET /api/inquiries` | Petición sin cabecera `X-Admin-Key` | `A01:2021` | `200 OK` devolviendo `buyer_email` y `buyer_phone` completos en texto plano | Exposición pública de datos personales (PII) de todos los compradores registrados. |
| **HALLAZGO-06** | `POST /api/inquiries` | Body `{ apartmentId: 4 (vendido), buyerEmail: "correo-invalido", buyerPhone: "123" }` | `API6:2023` / `A03:2021` | `201 Created` (acepta reserva en unidad vendida y datos inválidos) | Rompe la integridad comercial al permitir reservar departamentos ya vendidos y registrar contactos falsos. |
| **HALLAZGO-07** | `GET /api/buildings` | Inspección de cabeceras de control de tasa | `API4:2023` | `ratelimit-limit: undefined`, `x-ratelimit-limit: undefined` | Sin límite de peticiones ni límite estricto de payload JSON (`16kb`), la API es vulnerable a spam y abuso de recursos. |
