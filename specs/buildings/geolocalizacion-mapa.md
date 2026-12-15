# Funcionalidad: Geolocalización y Mapa Interactivo de Edificios

- **Módulo**: `buildings`
- **Endpoint relacionado**: `GET /api/buildings`

## Descripción
Cada edificio en venta cuenta con coordenadas geográficas reales (`latitude`, `longitude`), dirección exacta, distrito y ciudad. El frontend renderiza un mapa interactivo (Leaflet + OpenStreetMap) con marcadores por edificio.

## Reglas de Negocio
1. Todo edificio debe tener `latitude` entre `-90` y `90` y `longitude` entre `-180` y `180`.
2. Cada marcador en el mapa muestra un popup con: nombre del edificio, distrito, cantidad de departamentos disponibles y precio mínimo en USD.
3. Al hacer clic en un marcador o tarjeta de edificio, el mapa centra la vista en las coordenadas del edificio seleccionado y abre su detalle.

## Criterios de Aceptación
- El mapa carga y posiciona todos los edificios devueltos por `GET /api/buildings`.
- El filtrado por distrito actualiza tanto la lista como los marcadores visibles en el mapa.
