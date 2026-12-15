# Funcionalidad: Registro de Solicitudes de Compra y Reserva

- **ID:** `FEAT-05`
- **Módulo:** `inquiries`
- **Endpoints:** `POST /api/inquiries`, `GET /api/inquiries`

## 1. Descripción
Permite a un comprador registrar una solicitud de compra o reserva sobre un departamento disponible o reservado, validando la integridad comercial de la unidad y protegiendo los datos personales (PII) en consultas administrativas.

## 2. Contrato Técnico
- **Request `POST /api/inquiries`:**
  ```json
  {
    "apartmentId": 1,
    "buyerName": "Lucía Paredes",
    "buyerEmail": "lucia@ejemplo.pe",
    "buyerPhone": "+51 988111222",
    "financingType": "credito_hipotecario",
    "notes": "Opcional, máx 500 caracteres"
  }
  ```
- **Responses `POST /api/inquiries`:**
  - `201 Created`: `{ "data": { "id": <number>, "apartmentId": 1, "status": "registrada" } }`
  - `400 Bad Request`: Correo inválido, teléfono fuera de formato (`/^[+\d\s()-]{7,25}$/`), nombre < 2 caracteres o `financingType` inválido.
  - `404 Not Found`: Si `apartmentId` no existe.
  - `409 Conflict`: Si el departamento tiene estado `vendido`.
- **Request `GET /api/inquiries`:** Requiere cabecera `X-Admin-Key`. Responde `401 Unauthorized` si falta o es inválida; `200 OK` con `buyer_email` enmascarado y sin `buyer_phone`.

## 3. Criterios de Aceptación
- **CA-01 (Registro válido):** *Dado* un departamento `disponible` y datos válidos del comprador, *cuando* se envía `POST /api/inquiries`, *entonces* se persiste la solicitud y responde `201 Created` con el ID generado.
- **CA-02 (Bloqueo de unidad vendida):** *Dado* un departamento en estado `vendido` (ej. `1801-A`), *cuando* se intenta registrar una solicitud, *entonces* `CreateInquiryUseCase` lanza `ConflictError` y responde `409 Conflict`.
- **CA-03 (Validación de formato):** *Dado* un correo inválido o teléfono < 7 dígitos, *cuando* se envía `POST /api/inquiries`, *entonces* Zod rechaza la solicitud con `400 Bad Request`.
- **CA-04 (Protección de PII):** *Dado* un cliente sin cabecera `X-Admin-Key` válida, *cuando* consulta `GET /api/inquiries`, *entonces* recibe `401 Unauthorized`; con clave válida, recibe correos enmascarados (`ca***@ejemplo.pe`).
