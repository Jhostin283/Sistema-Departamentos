# Funcionalidad: Mitigaciones de Seguridad OWASP (PR 2)

- **ID:** `FEAT-07`
- **Módulo:** `security`
- **Entregable:** Rama `pr-2-mitigaciones`

## 1. Descripción
Endurecimiento completo de la API REST para remediar los 7 hallazgos identificados en `FEAT-06`, manteniendo la Arquitectura Hexagonal y la compatibilidad con el frontend y PostgreSQL dockerizado.

## 2. Controles Implementados
1. **Helmet (`A05:2021`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy` y desactivación de `X-Powered-By`.
2. **CORS Restrictivo (`A05:2021`):** Lista blanca configurable en `ALLOWED_ORIGINS` (por defecto `http://localhost:5173,http://localhost:80`).
3. **Validación Zod (`A03:2021` / `API3:2023`):** Esquemas estrictos en `params`, `query` y `body`.
4. **Manejo Seguro de Errores (`A05:2021`):** Respuesta genérica `500` sin `stack` ni detalles SQL.
5. **Protección de PII (`A01:2021`):** Autenticación por `X-Admin-Key` y enmascaramiento de correo en `ListInquiriesUseCase`.
6. **Integridad de Negocio (`API6:2023`):** Bloqueo `409 Conflict` cuando el departamento está `vendido`.
7. **Rate Limiting y Payload (`API4:2023`):** `express-rate-limit` (`100 req/15m` en `/api`, `15 req/15m` en `POST /api/inquiries`) + `express.json({ limit: '16kb' })`.

## 3. Criterios de Aceptación
- **CA-01 (Verificación automatizada):** *Dado* el backend endurecido, *cuando* se ejecuta `npm run test:coverage`, *entonces* pasan **25/25 pruebas** (`9` unitarias + `6` funcionales + `10` de seguridad, incluyendo `MITIGADO-09` para `PATCH /api/apartments/:id` y `MITIGADO-10` para `POST /api/auth/login` JWT HS256) con cobertura > 80 % (`88.35 %`).
- **CA-02 (Compilación limpia):** *Dado* el código refactorizado en Arquitectura Hexagonal, *cuando* se ejecutan `npm run build` en `backend/` y `frontend/`, *entonces* ambos compilan sin errores.
- **CA-03 (Reporte de cierre):** *Dado* el PR 2, *cuando* se consulta `docs/security-mitigations-report.md` y `docs/zap/zap-report-pr2-*.html`, *entonces* los hallazgos figuran mitigados (`0 High / 0 Medium / 0 Low`).
