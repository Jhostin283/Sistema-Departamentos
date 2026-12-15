# Evidencia FEAT-01: Mapa Geográfico Interactivo de Edificios
- **Spec:** `specs/buildings/geolocalizacion-mapa.md`
- **Verificación:** `vitest run` (`GET /api/buildings devuelve edificios con coordenadas geográficas`) + `vite build` (`src/components/BuildingMap.tsx` con Leaflet + OpenStreetMap).
- **Resultado:** Aprobado.
