# Banco de Pruebas (`pruebas/BANCO-DE-PRUEBAS.md`)

| Caso | Módulo | Descripción | Comando / Endpoint | Resultado Esperado |
|---|---|---|---|---|
| CP-01 | `buildings` | Listar edificios con coordenadas reales | `GET /api/buildings` | `200 OK`, >= 4 edificios con `latitude` y `longitude` |
| CP-02 | `buildings` | Detalle de edificio con departamentos ordenados | `GET /api/buildings/1` | `200 OK`, edificio + arreglo `apartments` |
| CP-03 | `apartments` | Filtrado combinado por distrito y dormitorios | `GET /api/apartments?district=Miraflores&bedrooms=3` | `200 OK`, solo unidades de Miraflores con >= 3 dorm. |
| CP-04 | `inquiries` | Registro válido de solicitud de compra | `POST /api/inquiries` | `201 Created`, estado `registrada` |
| CP-05 | `security` | Cabeceras Helmet y ausencia de `X-Powered-By` | `GET /api/health` | `nosniff`, `SAMEORIGIN`, `CSP` presente |
| CP-06 | `security` | Rechazo de origen CORS no autorizado | `GET /api/buildings` (`Origin` externo) | Sin cabecera `Access-Control-Allow-Origin` |
| CP-07 | `security` | Validación Zod ante parámetros negativos o inválidos | `GET /api/apartments?minPrice=-5000` | `400 Bad Request` |
| CP-08 | `security` | Ocultamiento de `stack` en error 500 | `GET /api/debug-error` | `500`, sin propiedad `stack` |
| CP-09 | `security` | Protección PII con `X-Admin-Key` y enmascaramiento | `GET /api/inquiries` | `401` sin clave; `200` con email enmascarado |
| CP-10 | `security` | Bloqueo de reserva en unidad `vendido` | `POST /api/inquiries` (`apartmentId: 4`) | `409 Conflict` |
| CP-11 | `security` | Cabeceras de Rate Limiting activas | `GET /api/buildings` | `RateLimit-Limit` y `RateLimit-Remaining` definidos |
| CP-12 | `inquiries` | Reserva temporal por días actualiza unidad a `reservado` | `POST /api/inquiries` (`requestType: reserva_temporal`) | `201 Created` y estado de unidad pasa a `reservado` |
| CP-U01 | `domain` | `ApartmentPolicy` bloquea solicitud en unidad `vendido` | `unit-domain-usecases.test.ts` | Lanza `ConflictError` |
| CP-U02 | `domain` | `ApartmentPolicy` bloquea `reserva_temporal` en unidad `reservado` | `unit-domain-usecases.test.ts` | Lanza `ConflictError`, permite `visita` |
| CP-U03 | `domain` | `maskBuyerEmail` enmascara correo PII | `unit-domain-usecases.test.ts` | `ca***@ejemplo.pe` |
| CP-U04 | `application` | `GetBuildingsUseCase` delega filtro al repositorio | `unit-domain-usecases.test.ts` | Llama `findBuildings` |
| CP-U05 | `application` | `GetBuildingDetailUseCase` lanza `NotFoundError` si no existe | `unit-domain-usecases.test.ts` | Lanza `NotFoundError` |
| CP-U06 | `application` | `SearchApartmentsUseCase` delega filtros al repositorio | `unit-domain-usecases.test.ts` | Llama `findApartments` |
| CP-U07 | `application` | `CreateInquiryUseCase` pasa unidad a `reservado` en reserva temporal | `unit-domain-usecases.test.ts` | Llama `updateApartmentStatus(1, 'reservado')` |
| CP-U08 | `application` | `ListInquiriesUseCase` enmascara correos PII | `unit-domain-usecases.test.ts` | Devuelve `ca***@ejemplo.pe` |
