# Funcionalidad: Detalle de Edificio y Distribución por Pisos

- **ID:** `FEAT-02`
- **Módulo:** `buildings`
- **Endpoint:** `GET /api/buildings/:id`

## 1. Descripción
Permite consultar la ficha completa de un edificio específico (ubicación geográfica, total de pisos, año de entrega, descripción y amenidades) junto con todas las unidades que pertenecen a ese edificio ordenadas por piso y código.

## 2. Contrato Técnico
- **Request:** `GET /api/buildings/:id` (`id` entero positivo)
- **Response `200 OK`:** Objeto del edificio con `amenities` parseado como arreglo JSON y propiedad `apartments: Apartment[]`.
- **Response `400 Bad Request`:** Si `:id` no es un entero positivo (ej. `abc`, `0`, `-1`).
- **Response `404 Not Found`:** Si no existe un edificio con ese `id`.

## 3. Reglas de Negocio
1. Los departamentos del edificio deben devolverse ordenados ascendentemente por `floor` y `unit_code`.
2. Las amenidades almacenadas como texto JSON en base de datos deben serializarse como `string[]` en la respuesta.

## 4. Criterios de Aceptación
- **CA-01 (Consulta exitosa):** *Dado* un `id` de edificio existente (ej. `1`), *cuando* se solicita `GET /api/buildings/1`, *entonces* retorna `200 OK` con los datos del edificio y su lista ordenada de departamentos.
- **CA-02 (Edificio inexistente):** *Dado* un `id` numérico que no existe (ej. `9999`), *cuando* se consulta `GET /api/buildings/9999`, *entonces* el dominio lanza `NotFoundError` y la API responde `404 Not Found`.
- **CA-03 (ID inválido):** *Dado* un parámetro `:id` no numérico (ej. `abc`), *cuando* se consulta `GET /api/buildings/abc`, *entonces* la validación Zod rechaza la petición con `400 Bad Request`.
