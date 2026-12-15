# Guía de Agentes y Estándares de Ingeniería (`AGENTS.md`)

## 1. Arquitectura y Diseño
Ver especificación completa en [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).
- **Patrón Arquitectónico:** Arquitectura Hexagonal (Puertos y Adaptadores) en `backend/src/`:
  - `domain/`: Entidades puras, errores de dominio y puertos (`RealEstateRepository`). Sin dependencias de frameworks ni bases de datos.
  - `application/`: Casos de uso independientes que orquestan reglas de negocio mediante puertos.
  - `infrastructure/`: Adaptadores primarios (HTTP Express) y secundarios (PostgreSQL / SQLite).
- **Principios SOLID:**
  - **S (Single Responsibility):** Un caso de uso por operación de negocio (`CreateInquiryUseCase`, `ListInquiriesUseCase`, etc.).
  - **O (Open/Closed):** Nuevos motores de persistencia implementan `RealEstateRepository` sin modificar casos de uso.
  - **L (Liskov Substitution):** `SqlRealEstateRepository` funciona indistintamente sobre PostgreSQL (`DATABASE_URL`) o SQLite (`:memory:`).
  - **I (Interface Segregation):** Puertos y DTOs acotados por flujo.
  - **D (Dependency Inversion):** `application/` depende exclusivamente de interfaces en `domain/ports/`.

## 2. Desarrollo Guiado por Especificaciones (`specs/`)
Toda funcionalidad debe estar documentada en `specs/<modulo>/<funcionalidad>.md` antes de su implementación.

## 3. Perfiles de Agentes
- [backend-architect.md](./.claude/agents/backend-architect.md)
- [frontend-engineer.md](./.claude/agents/frontend-engineer.md)
- [security-auditor.md](./.claude/agents/security-auditor.md)
