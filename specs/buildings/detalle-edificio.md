# Funcionalidad: Detalle de Edificio y Distribución por Pisos

- **Módulo**: `buildings`
- **Endpoint relacionado**: `GET /api/buildings/:id`

## Descripción
Permite consultar la ficha completa de un edificio seleccionado: ubicación geográfica, total de pisos, año de entrega, amenidades y la lista de departamentos agrupados o identificados dentro del edificio.

## Modelo de Datos (`buildings`)
- `id`, `name`, `address`, `district`, `city`, `latitude`, `longitude`, `total_floors`, `delivery_year`, `amenities` (JSON), `description`.

## Criterios de Aceptación
- Al consultar `GET /api/buildings/:id`, se retorna la información del edificio junto con sus departamentos ordenados por piso y código de unidad.
- Si el edificio no existe, el API responde `404`.
