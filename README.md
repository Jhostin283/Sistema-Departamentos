# Plataforma de Venta de Departamentos (InmoGeo)

Aplicación full-stack construida bajo desarrollo guiado por especificaciones (`specs/`) para gestionar y vender departamentos inmobiliarios con ubicación geográfica interactiva y detalle completo de cada unidad dentro de los edificios.

## Estructura del Proyecto
- `specs/` — Especificaciones modulares por funcionalidad (`buildings/`, `apartments/`, `inquiries/`, `security/`).
- `backend/` — API REST en Express + TypeScript + SQLite (`node:sqlite`).
- `frontend/` — Aplicación React + Vite + TypeScript + Leaflet (OpenStreetMap).
- `docs/` — Evidencias de auditoría de seguridad y mitigaciones.

## Ejecución Rápida
```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (en otra terminal)
cd frontend
npm install
npm run dev
```

## Pruebas
```bash
cd backend
npm test
```
