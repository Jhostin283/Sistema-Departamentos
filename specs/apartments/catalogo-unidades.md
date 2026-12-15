# Funcionalidad: Catálogo Detallado de Departamentos

- **Módulo**: `apartments`
- **Endpoint relacionado**: `GET /api/apartments`

## Descripción
Expone los datos completos de cada departamento dentro de un edificio para que el comprador evalúe sus características antes de solicitar una reserva.

## Datos del Departamento (`apartments`)
- `building_id`: Referencia al edificio.
- `unit_code`: Código de unidad (ej. `402-A`).
- `tower`: Torre o bloque dentro del edificio.
- `floor`: Número de piso.
- `area_total_m2` y `area_covered_m2`: Metraje total y techado.
- `bedrooms`, `bathrooms`, `parking_spots`: Distribución y cocheras.
- `view_type`: Vista (`Exterior`, `Parque`, `Interior`, `Ciudad`).
- `orientation`: Orientación cardinal (`Norte`, `Sur`, `Este`, `Oeste`, `Noreste`, etc.).
- `price_usd`: Precio de venta en dólares estadounidenses.
- `status`: Estado comercial (`disponible`, `reservado`, `vendido`).

## Criterios de Aceptación
- Cada departamento muestra claramente a qué edificio pertenece, en qué piso y torre está ubicado, su metraje, vista y estado.
