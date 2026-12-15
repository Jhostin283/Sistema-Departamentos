# Arquitectura del Sistema — InmoGeo (`docs/ARCHITECTURE.md`)

## 1. Visión General y Contenedores (Docker)
**InmoGeo** sigue una arquitectura cliente-servidor de 3 capas contenerizada mediante `docker-compose.yml`:

```mermaid
flowchart LR
    U["Usuario (Navegador)"] -->|"HTTP :5173"| FE["Frontend Container<br/>Nginx + React + Leaflet"]
    FE -->|"/api/* proxy_pass :4000"| BE["Backend Container<br/>Node 22 + Express + TypeScript"]
    BE -->|"TCP :5432 (pg Pool)"| DB[("Database Container<br/>PostgreSQL 16 Alpine")]
```

| Contenedor | Imagen / Stack | Puerto | Responsabilidad |
|---|---|---|---|
| `inmogeo-frontend` | `nginx:1.27-alpine` + React 18 + Vite + Leaflet | `5173:80` | UI geoespacial, filtros de catálogo, modal de reserva y proxy `/api/`. |
| `inmogeo-backend` | `node:22-alpine` + Express + TypeScript | `4000:4000` | API REST bajo Arquitectura Hexagonal, validación Zod y controles OWASP. |
| `inmogeo-db` | `postgres:16-alpine` (volumen `inmogeo_pgdata`) | `5432:5432` | Persistencia relacional con `healthcheck` (`pg_isready`). |

---

## 2. Arquitectura Hexagonal (Puertos y Adaptadores) — Backend

El backend (`backend/src/`) aplica **Arquitectura Hexagonal** y **principios SOLID**, garantizando que la lógica de negocio no dependa de Express ni del motor de base de datos:

```mermaid
flowchart TD
    HTTP["Adaptador Primario (HTTP)<br/>infrastructure/http/createHttpApp.ts"] -->|"Invoca"| UC["Capa de Aplicación (Casos de Uso)<br/>application/use-cases/RealEstateUseCases.ts"]
    UC -->|"Depende de (DIP)"| PORT["Puerto Secundario (Interface)<br/>domain/ports/RealEstateRepository.ts"]
    UC -->|"Usa"| DOM["Entidades y Errores de Dominio<br/>domain/entities/ & domain/errors/"]
    REPO["Adaptador Secundario (SQL)<br/>infrastructure/persistence/SqlRealEstateRepository.ts"] -.->|"Implementa"| PORT
    REPO -->|"Usa"| DBCLIENT["DbClient (pg Pool / node:sqlite)<br/>src/db.ts"]
```

### Responsabilidad por Capa
1. **`domain/` (Núcleo puro):**
   - `entities/RealEstate.ts`: Entidades `Building`, `BuildingSummary`, `Apartment`, `Inquiry`.
   - `errors/DomainError.ts`: Excepciones semánticas `NotFoundError` (`404`) y `ConflictError` (`409`).
   - `ports/RealEstateRepository.ts`: Contrato de persistencia que desacopla los casos de uso de SQL.
2. **`application/` (Orquestación de negocio):**
   - `GetBuildingsUseCase`, `GetBuildingDetailUseCase`, `SearchApartmentsUseCase`, `CreateInquiryUseCase` (valida existencia y estado `!== 'vendido'`) y `ListInquiriesUseCase` (enmascara PII).
3. **`infrastructure/` (Adaptadores):**
   - **Primario (`http/createHttpApp.ts`):** Valida esquemas con `zod`, aplica middlewares de seguridad y traduce `DomainError` a HTTP.
   - **Secundario (`persistence/SqlRealEstateRepository.ts`):** Implementa `RealEstateRepository` con consultas SQL parametrizadas compatibles con **PostgreSQL** (`DATABASE_URL`) y **SQLite `:memory:`** (pruebas).

---

## 3. Modelo de Datos Relacional

```mermaid
erDiagram
    BUILDINGS ||--o{ APARTMENTS : "contiene"
    APARTMENTS ||--o{ INQUIRIES : "recibe"

    BUILDINGS {
        int id PK
        string name
        string address
        string district
        string city
        float latitude
        float longitude
        int total_floors
        int delivery_year
        text amenities
    }

    APARTMENTS {
        int id PK
        int building_id FK
        string unit_code
        string tower
        int floor
        float area_total_m2
        float area_covered_m2
        int bedrooms
        float bathrooms
        int parking_spots
        string view_type
        string orientation
        float price_usd
        string status
    }

    INQUIRIES {
        int id PK
        int apartment_id FK
        string buyer_name
        string buyer_email
        string buyer_phone
        string financing_type
        text notes
    }
```

---

## 4. Arquitectura Frontend (`frontend/src/`)
- **`App.tsx`:** Orquestador principal de filtros, navegación por hash (`#/departamento/:id`) y cambio hacia el panel administrativo.
- **`services/realEstateApi.ts`:** Cliente HTTP desacoplado para endpoints públicos y administrativos (`Bearer JWT`).
- **`components/Navbar.tsx`:** Barra de navegación con logo SVG, zonas de Tingo María, contacto directo y acceso al panel Admin.
- **`components/BuildingMap.tsx`:** Mapa Leaflet + OpenStreetMap con `MapUpdater` (`flyTo`) y marcadores interactivos.
- **`components/ApartmentCard.tsx` y `components/ApartmentDetailPage.tsx`:** Catálogo en Soles (`S/`), vista dedicada con galería de 7 fotos, mapa rectangular de calle (`zoom={17}`) y formulario lateral de visita/reserva por día.
- **`components/AdminPanelPage.tsx`:** Login JWT (`POST /api/auth/login`), edición de unidades (`PATCH /api/apartments/:id`) y tabla de solicitudes (`GET /api/inquiries`).

---

## 5. Capas de Seguridad (Defensa en Profundidad)
1. **Transporte / Cabeceras:** `helmet` (`CSP`, `nosniff`, `SAMEORIGIN`) y `x-powered-by` desactivado.
2. **Origen y Tasa:** `cors` con lista blanca (`ALLOWED_ORIGINS`), `express-rate-limit` (`100 req/15m` general, `15 req/15m` reservas) y límite JSON de `16kb`.
3. **Frontera de Datos:** Esquemas `zod` estrictos + SQL parametrizado.
4. **Dominio y Privacidad:** Bloqueo `409` en unidades `vendido`, `X-Admin-Key` + enmascaramiento de correo en `GET /api/inquiries`, y respuesta `500` sin `stack`.
