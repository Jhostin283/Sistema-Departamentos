# Plataforma de Venta de Departamentos (InmoGeo)

Aplicación full-stack construida bajo desarrollo guiado por especificaciones (`specs/`) para gestionar y vender departamentos inmobiliarios con ubicación geográfica interactiva y detalle completo de cada unidad dentro de los edificios.

## Estructura del Proyecto
- `docs/ARCHITECTURE.md` — Arquitectura de contenedores, Hexagonal (Puertos y Adaptadores), modelo ER y capas de seguridad.
- `specs/` — Especificaciones modulares por funcionalidad (`buildings/`, `apartments/`, `inquiries/`, `security/`).
- `harness/` — Arnés de trazabilidad (`WORKFLOW.md`, `features.json`, `TRACEABILITY.md`, `PROGRESS.md`, `init.py`, `check.py`, `check_coverage.py`).
- `backend/` — API REST en Express + TypeScript (Arquitectura Hexagonal) + PostgreSQL / SQLite.
- `frontend/` — Aplicación React + Vite + TypeScript + Leaflet (OpenStreetMap).
- `docker-compose.yml` — Orquestación completa (`db` PostgreSQL + `backend` + `frontend`).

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
