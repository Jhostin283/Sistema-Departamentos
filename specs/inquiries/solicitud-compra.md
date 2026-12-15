# Funcionalidad: Solicitud de Compra / Reserva de Departamento

- **Módulo**: `inquiries`
- **Endpoints relacionados**: `POST /api/inquiries`, `GET /api/inquiries`

## Descripción
Permite a un comprador interesado enviar una solicitud de compra o reserva sobre un departamento disponible.

## Datos de Entrada (`POST /api/inquiries`)
- `apartmentId`: ID del departamento.
- `buyerName`: Nombre completo del comprador.
- `buyerEmail`: Correo electrónico de contacto.
- `buyerPhone`: Teléfono de contacto.
- `financingType`: Modalidad (`contado`, `credito_hipotecario`, `leasing`).
- `notes`: Comentarios adicionales (opcional).

## Criterios de Aceptación
- Solo se permiten solicitudes sobre departamentos existentes cuyo estado no sea `vendido`.
- El frontend muestra confirmación inmediata con el número de solicitud generada.
