# Banco de Pruebas — InmoGeo (`pruebas/BANCO-DE-PRUEBAS.md`)

**Cobertura verificada:** `88.35 %` de líneas (`> 80 %` requerido) • **Total automatizadas:** `25/25` pruebas aprobadas (`vitest run --coverage`).

---

## 1. Pruebas Unitarias — Dominio y Casos de Uso

| ID | Capa / Componente | Escenario Probado | Condición / Entrada | Resultado Esperado | Archivo Asociado |
|---|---|---|---|---|---|
| **CP-U01** | `domain` (`ApartmentPolicy`) | Bloqueo sobre unidad vendida | `Apartment(status='vendido')`, `'visita'` | Lanza `ConflictError` (`409`) | [unit-domain-usecases.test.ts](../backend/tests/unit-domain-usecases.test.ts) |
| **CP-U02** | `domain` (`ApartmentPolicy`) | Bloqueo de doble reserva temporal | `Apartment(status='reservado')`, `'reserva_temporal'` vs `'visita'` | Lanza `ConflictError` en reserva; permite visita | [unit-domain-usecases.test.ts](../backend/tests/unit-domain-usecases.test.ts) |
| **CP-U03** | `domain` (`maskBuyerEmail`) | Enmascaramiento de correo PII | `'carlos.mendoza@ejemplo.pe'` / `'sin-arroba'` | `'ca***@ejemplo.pe'` / `'***'` | [unit-domain-usecases.test.ts](../backend/tests/unit-domain-usecases.test.ts) |
| **CP-U04** | `application` (`GetBuildingsUseCase`) | Delegación de filtro por distrito | `'Castillo Grande'` | Invoca `repo.findBuildings('Castillo Grande')` | [unit-domain-usecases.test.ts](../backend/tests/unit-domain-usecases.test.ts) |
| **CP-U05** | `application` (`GetBuildingDetailUseCase`) | Edificio inexistente | `id = 999` (`repo` retorna `null`) | Lanza `NotFoundError` (`404`) | [unit-domain-usecases.test.ts](../backend/tests/unit-domain-usecases.test.ts) |
| **CP-U06** | `application` (`SearchApartmentsUseCase`) | Delegación de filtros combinados | `{ district: 'Rupa-Rupa (Tingo María)', bedrooms: 2 }` | Invoca `repo.findApartments(...)` con filtros exactos | [unit-domain-usecases.test.ts](../backend/tests/unit-domain-usecases.test.ts) |
| **CP-U07** | `application` (`CreateInquiryUseCase`) | Cambio de estado en reserva temporal | Unidad `'disponible'`, `requestType: 'reserva_temporal'`, `7` días | Registra solicitud y llama `updateApartmentStatus(1, 'reservado')` | [unit-domain-usecases.test.ts](../backend/tests/unit-domain-usecases.test.ts) |
| **CP-U08** | `application` (`ListInquiriesUseCase`) | Protección de PII en listado | Lista con `'carlos@ejemplo.pe'` | Retorna `'ca***@ejemplo.pe'` | [unit-domain-usecases.test.ts](../backend/tests/unit-domain-usecases.test.ts) |
| **CP-U09** | `application` (`UpdateApartmentUseCase`) | Edición de unidad inexistente | `id = 999`, `{ price_usd: 360000 }` | Lanza `NotFoundError` (`404`) | [unit-domain-usecases.test.ts](../backend/tests/unit-domain-usecases.test.ts) |

---

## 2. Pruebas Funcionales e Integración

| ID | Módulo | Endpoint y Parámetros | Qué Verifica | Resultado Esperado | Archivo Asociado |
|---|---|---|---|---|---|
| **CP-00** | `system` | `GET /api/health` | Estado de salud del servicio | `200 OK`, `{ status: 'ok' }` | [app.test.ts](../backend/tests/app.test.ts) |
| **CP-01** | `buildings` | `GET /api/buildings` y `?district=Castillo%20Grande` | Coordenadas geográficas de Tingo María y filtrado por zona | `200 OK`, >= 4 proyectos con `latitude` y `longitude` | [app.test.ts](../backend/tests/app.test.ts) |
| **CP-02** | `buildings` | `GET /api/buildings/1` y `/9999` | Ficha del edificio, amenidades, departamentos y `404` | `200 OK` en existente; `404 Not Found` en `9999` | [app.test.ts](../backend/tests/app.test.ts) |
| **CP-03** | `apartments` | `GET /api/apartments?buildingId=2&district=Castillo%20Grande&minPrice=200000&maxPrice=600000&bedrooms=3&status=disponible` y `?search=702` | Filtros combinados, búsqueda por texto y rango `minPrice > maxPrice` | `200 OK` cumpliendo filtros; `400` en rango invertido | [app.test.ts](../backend/tests/app.test.ts) |
| **CP-04** | `inquiries` | `POST /api/inquiries` (unidad `1` vs `9999`) | Registro de visita por día y manejo de unidad inexistente | `201 Created` (`status: 'registrada'`); `404` en `9999` | [app.test.ts](../backend/tests/app.test.ts) |
| **CP-12** | `inquiries` | `POST /api/inquiries` (`requestType: 'reserva_temporal'`, `reservationDays: 7`) | Reserva temporal por días y actualización de unidad | `201 Created` y unidad pasa a estado `reservado` | [app.test.ts](../backend/tests/app.test.ts) |

---

## 3. Pruebas de Seguridad OWASP (Automatizadas con Vitest y Validación en Postman)

Los escenarios `MITIGADO-01` a `MITIGADO-10` se ejecutan automáticamente en cada build mediante [security-audit.test.ts](../backend/tests/security-audit.test.ts) (`vitest`) y fueron replicados manualmente/por colección en **Postman** mediante [InmoGeo-OWASP-Tests.postman_collection.json](../docs/postman/InmoGeo-OWASP-Tests.postman_collection.json) (ver capturas en [evidencias/02-postman/](../evidencias/02-postman/)).

| ID | Categoría OWASP | Endpoint y Valores Probados | Resultado Esperado | Archivo Asociado |
|---|---|---|---|---|
| **MITIGADO-01** | `A05:2021` | `GET /api/health` | `nosniff`, `SAMEORIGIN`, `CSP` presente y sin `X-Powered-By` | [security-audit.test.ts](../backend/tests/security-audit.test.ts) |
| **MITIGADO-02** | `A05:2021` | `GET /api/buildings` con `Origin` externo vs `http://localhost:5173` | Rechaza origen externo; permite `localhost:5173` | [security-audit.test.ts](../backend/tests/security-audit.test.ts) |
| **MITIGADO-03** | `A03:2021 / API3` | `GET /api/apartments?minPrice=-5000` y `GET /api/buildings/abc` | **`400 Bad Request`** (validación Zod) | [security-audit.test.ts](../backend/tests/security-audit.test.ts) |
| **MITIGADO-04** | `A05:2021 / A09` | `GET /api/debug-error` | **`500`** genérico sin `stack` ni detalles internos | [security-audit.test.ts](../backend/tests/security-audit.test.ts) |
| **MITIGADO-05** | `A01 / A02 / A07` | `GET /api/inquiries` sin clave vs `X-Admin-Key` | **`401`** sin clave; **`200`** con `Cache-Control: no-store`, correo enmascarado y sin teléfono | [security-audit.test.ts](../backend/tests/security-audit.test.ts) |
| **MITIGADO-06** | `A04 / API6:2023` | `POST /api/inquiries` en unidad `vendido` y con email/teléfono inválidos | **`409 Conflict`** en vendida; **`400`** en datos inválidos | [security-audit.test.ts](../backend/tests/security-audit.test.ts) |
| **MITIGADO-07** | `API4:2023` | `GET /api/buildings` | Cabeceras `RateLimit-Limit` y `RateLimit-Remaining` presentes | [security-audit.test.ts](../backend/tests/security-audit.test.ts) |
| **MITIGADO-08** | `A03:2021` (SQLi) | `GET /api/apartments?status=invalido&buildingId=abc` y `?search=301'` | **`400`** en enum/ID inválido; **`200`** seguro en `search=301'` sin error SQL | [security-audit.test.ts](../backend/tests/security-audit.test.ts) |
| **MITIGADO-09** | `A01:2021` | `PATCH /api/apartments/1` sin clave vs con `X-Admin-Key` | **`401`** sin clave; **`200`** actualizando precio y estado | [security-audit.test.ts](../backend/tests/security-audit.test.ts) |
| **MITIGADO-10** | `A07:2021` | `POST /api/auth/login` (clave mala vs válida) y `GET /api/inquiries` con JWT alterado | **`401`** en clave errónea o JWT alterado; **`200`** con JWT válido | [security-audit.test.ts](../backend/tests/security-audit.test.ts) |

---

## 4. Escenarios de Verificación Manual / Burp Suite (Nube EKS)

| ID | Área | Qué Verificar en Burp Repeater / Proxy | Criterio de Aprobación | Archivo Asociado |
|---|---|---|---|---|
| **BS-01** | Autenticación y JWT | Alterar firma/payload de `Bearer <jwt>` en `GET /api/inquiries` | Respuesta **`401 Unauthorized`** | [jwt.ts](../backend/src/infrastructure/http/jwt.ts) |
| **BS-02** | Autorización | Enviar `PATCH /api/apartments/1` sin token administrativo | Respuesta **`401 Unauthorized`** | [createHttpApp.ts](../backend/src/infrastructure/http/createHttpApp.ts) |
| **BS-03** | Inyección SQL (`A03`) | Enviar caracteres SQL (`'`, `1 OR 1=1`) en `:id`, `minPrice`, `?search=` | **`400`** en numéricos; **`200`** (`data: []`) en texto sin error `500` | [SqlRealEstateRepository.ts](../backend/src/infrastructure/persistence/SqlRealEstateRepository.ts) |
| **BS-04** | XSS (`A03`) | Enviar etiquetas `<...>` en `notes`/`buyerName` y revisar respuesta/DOM | JSON sin ejecución; `CSP` (`script-src 'self'`) bloquea inline | [nginx.conf](../frontend/nginx.conf) |
| **BS-05** | Rate Limiting (`API4`) | Superar 15 envíos en `POST /api/inquiries` y 20 en `POST /api/auth/login` | **`429 Too Many Requests`** en limitadores independientes | [createHttpApp.ts](../backend/src/infrastructure/http/createHttpApp.ts) |
| **BS-06** | Cabeceras Nginx/API | Inspeccionar **Passive Issues** en `/` y `/api/*` | Sin `Server: nginx/...`, con `CSP`, `SAMEORIGIN`, `nosniff`, `no-store` | [security-mitigations-report.md](../docs/security-mitigations-report.md) |

---

## 5. Comandos de Ejecución
```bash
cd backend
npm run test:coverage
cd ..
python harness/check_coverage.py coverage backend/coverage/cobertura-coverage.xml
python harness/check.py
```
