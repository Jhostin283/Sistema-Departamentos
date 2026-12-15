# Funcionalidad: Filtros y Búsqueda de Departamentos

- **Módulo**: `apartments`
- **Endpoint relacionado**: `GET /api/apartments`

## Descripción
Permite filtrar departamentos por criterios comerciales y de ubicación.

## Parámetros de Consulta Soportados
- `buildingId`: Filtrar unidades de un edificio específico.
- `district`: Filtrar por distrito del edificio.
- `minPrice` / `maxPrice`: Rango de precios en USD.
- `bedrooms`: Cantidad mínima de dormitorios.
- `status`: Estado (`disponible`, `reservado`, `vendido`).
- `search`: Búsqueda por texto en código de unidad o nombre de edificio.

## Criterios de Aceptación
- Los filtros pueden combinarse entre sí.
- Los resultados se actualizan sin recargar la página.
