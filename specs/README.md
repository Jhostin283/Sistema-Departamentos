# Índice de Especificaciones (`specs/`)

Estructura modular de especificaciones funcionales, técnicas y de seguridad:

## Módulos
- **buildings/**
  - [geolocalizacion-mapa.md](./buildings/geolocalizacion-mapa.md) — Ubicación geográfica de edificios y mapa interactivo.
  - [detalle-edificio.md](./buildings/detalle-edificio.md) — Información estructural, amenidades y resumen de disponibilidad por edificio.
- **apartments/**
  - [catalogo-unidades.md](./apartments/catalogo-unidades.md) — Datos detallados de cada departamento dentro de un edificio (piso, torre, áreas, orientación, precio, estado).
  - [filtros-busqueda.md](./apartments/filtros-busqueda.md) — Búsqueda y filtrado de departamentos por precio, dormitorios, distrito y estado.
- **inquiries/**
  - [solicitud-compra.md](./inquiries/solicitud-compra.md) — Registro y seguimiento de solicitudes de compra o reserva.
- **security/**
  - [auditoria-owasp.md](./security/auditoria-owasp.md) — Alcance de auditoría de seguridad y evidencias (PR 1).
  - [mitigaciones-seguridad.md](./security/mitigaciones-seguridad.md) — Controles y mitigaciones implementadas (PR 2).
