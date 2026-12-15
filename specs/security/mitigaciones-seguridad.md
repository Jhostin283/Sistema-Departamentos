# Funcionalidad: Mitigaciones de Seguridad (PR 2)

- **Módulo**: `security`
- **Entregable**: Rama `pr-2-mitigaciones`

## Controles a Implementar
1. **Cabeceras de Seguridad**: Integrar `helmet` con políticas seguras (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, CSP).
2. **CORS Restrictivo**: Lista blanca de orígenes permitidos configurable vía `ALLOWED_ORIGINS`.
3. **Validación con Zod**: Esquemas estrictos para `params`, `query` y `body` en todos los endpoints, devolviendo `400 Bad Request` ante entradas inválidas.
4. **Manejo Seguro de Errores**: Middleware centralizado que oculta `stack` y detalles internos en respuestas HTTP.
5. **Protección de PII**: En `GET /api/inquiries`, requerir cabecera de administrador (`X-Admin-Key`) o enmascarar correo/teléfono en respuestas públicas.
6. **Rate Limiting y Límite de Payload**: `express-rate-limit` en `/api/` (y límite más estricto en `POST /api/inquiries`) + `express.json({ limit: '16kb' })`.
7. **Validación de Negocio**: Bloquear `POST /api/inquiries` cuando el departamento esté `vendido` o no exista (`409 Conflict` / `404 Not Found`), y evitar valores negativos o fuera de rango en filtros.

## Criterios de Aceptación
- Todas las pruebas de seguridad y funcionales pasan al 100%.
- `npm audit` sin vulnerabilidades críticas/altas en dependencias de producción.
