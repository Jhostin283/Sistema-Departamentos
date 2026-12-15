# Bitácora de Progreso (`harness/PROGRESS.md`)

## 2026-12-15 — Sesión 1: Especificaciones, App Base y Auditoría (PR 1)
- **Specs creadas:** Estructura modular en `specs/buildings/`, `specs/apartments/`, `specs/inquiries/` y `specs/security/`.
- **Implementación:** Backend Express + TypeScript + SQLite, Frontend React + Vite + Leaflet, y contenedores Docker iniciales.
- **Pruebas ejecutadas:** `vitest run` (5/5 pruebas funcionales + 7/7 pruebas de auditoría OWASP aprobadas) y `vite build` exitoso.
- **Evidencia:** `docs/security-audit-evidences.md` en rama `pr-1-evidencias`.

## 2026-12-15 — Sesión 2: Mitigaciones, Arquitectura Hexagonal, PostgreSQL Docker y Harness (PR 2)
- **Arquitectura:** Refactorización a Arquitectura Hexagonal (`domain/`, `application/`, `infrastructure/`) cumpliendo principios SOLID.
- **Base de Datos Dockerizada:** Servicio `db` (`postgres:16-alpine`) en `docker-compose.yml` con `healthcheck` y adaptador `SqlRealEstateRepository`.
- **Mitigaciones OWASP:** Integración de `helmet`, CORS por lista blanca, validación estricta con `zod`, `express-rate-limit`, protección PII con `X-Admin-Key`, límite `16kb` y manejo centralizado de errores.
- **Harness:** Creación de `harness/` (`WORKFLOW.md`, `features.json`, `TRACEABILITY.md`, `init.py`, `check.py`, `check_coverage.py`), `pruebas/BANCO-DE-PRUEBAS.md`, `skills/` y `.claude/agents/`.
- **Pruebas ejecutadas:** `vitest run` (12/12 aprobadas) y `tsc -b && vite build` sin errores.

## 2026-12-15 — Sesión 3: Tingo María, Soles (S/), Galería de Ambientes y Vista Dedicada Responsive
- **Datos reales:** 4 proyectos en Tingo María y zonas cercanas (`Rupa-Rupa`, `Castillo Grande`, `Mariano Dámaso Beraún - Las Palmas`) con 24 departamentos en Soles (`S/`).
- **UX y Diseño:** Navbar con logo SVG, filtro inicial en `disponible`, calle visible en cada tarjeta, galería de 8 fotos en `frontend/public/images/`, vista dedicada `#/departamento/:id` (`ApartmentDetailPage.tsx`) con mapa rectangular ampliado (`zoom={17}`) y enlaces directos (`tel:`, `wa.me`, `mailto:`).
- **Reserva por día:** Soporte en `CreateInquiryUseCase` para `visita` por día/horario y `reserva_temporal` por días (actualizando el estado de la unidad a `reservado`).
- **Pruebas ejecutadas:** `vitest run` (**13/13 aprobadas**), `tsc` y `vite build` exitosos, y `python harness/check.py` validado.

## 2026-12-15 — Sesión 4: Pruebas Unitarias (>80% cobertura), Rol Admin, Login JWT y Evidencias Finales
- **Pruebas unitarias y cobertura:** `unit-domain-usecases.test.ts` (`CP-U01`..`CP-U09`), `25/25` pruebas aprobadas y **`88.35 %`** de cobertura de líneas validada con `harness/check_coverage.py`.
- **Rol Admin y JWT:** Implementación de `jwt.ts` (HS256), `POST /api/auth/login`, `PATCH /api/apartments/:id` (`UpdateApartmentUseCase`) y `AdminPanelPage.tsx` en el frontend.
- **Evidencias y GitHub:** 12 capturas ordenadas en `Evidencias/`, reportes OWASP ZAP en `docs/zap/` (`0 High / 0 Medium / 0 Low`) y ramas `main`, `developer`, `pr-1-evidencias`, `pr-2-mitigaciones` publicadas en GitHub.
