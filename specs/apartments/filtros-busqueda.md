# Funcionalidad: Filtros y Búsqueda Combinada de Departamentos

- **ID:** `FEAT-04`
- **Módulo:** `apartments`
- **Endpoint:** `GET /api/apartments`

## 1. Descripción
Permite filtrar departamentos combinando criterios de ubicación, edificio, presupuesto, dormitorios, estado y texto libre.

## 2. Contrato Técnico
- **Query Params soportados:**
  - `buildingId`: entero positivo.
  - `district`: cadena (1–80 caracteres).
  - `minPrice` / `maxPrice`: numérico en `[0, 50_000_000]`.
  - `bedrooms`: entero en `[0, 20]` (filtra `>= bedrooms`).
  - `status`: `disponible | reservado | vendido`.
  - `search`: cadena (1–80 caracteres), busca en `unit_code`, `building.name` o `building.district`.
- **Response `200 OK`:** Lista de departamentos enriquecidos con `building_name`, `building_address`, `building_district`, `building_latitude` y `building_longitude`.
- **Response `400 Bad Request`:** Si `minPrice < 0`, `minPrice > maxPrice`, `status` inválido o tipos incorrectos.

## 3. Criterios de Aceptación
- **CA-01 (Filtros combinados):** *Dado* que el usuario filtra `district=Castillo Grande` y `bedrooms=3`, *cuando* consulta `GET /api/apartments?district=Castillo%20Grande&bedrooms=3`, *entonces* todas las unidades devueltas pertenecen a Castillo Grande y tienen al menos 3 dormitorios.
- **CA-02 (Búsqueda por texto):** *Dado* un término en `search` (ej. `702`), *cuando* se ejecuta la búsqueda, *entonces* devuelve las unidades cuyo código, edificio o distrito coincidan usando consulta SQL parametrizada (`LIKE ?`).
- **CA-03 (Rango de precios inválido):** *Dado* `minPrice=-5000` o `minPrice > maxPrice`, *cuando* se consulta `/api/apartments`, *entonces* la API rechaza la petición con `400 Bad Request`.
- **CA-04 (Estado por defecto en UI):** *Dado* el ingreso inicial al portal, *cuando* se cargan los departamentos, *entonces* el filtro de estado inicia en `disponible` para mostrar únicamente unidades disponibles para visita o reserva.
