# Flujo de Trabajo del Harness (`harness/WORKFLOW.md`)

Basado en el patrón *"Effective harnesses for long-running agents"* de Anthropic.

## 1. Estrategia de Ramas y Pull Requests
1. **`main`**: Rama estable de producción.
2. **`developer`**: Rama de integración continua.
3. **`feature/<id>-<descripcion>`**: Rama por cada funcionalidad verificable creada desde `developer`.
4. **Pull Requests del Taller 6**:
   - **PR 1 (`pr-1-evidencias` → `developer`/`main`)**: Aplicación funcional dockerizada + arquitectura hexagonal + evidencias de auditoría de seguridad OWASP.
   - **PR 2 (`pr-2-mitigaciones` → `pr-1-evidencias`/`main`)**: Mitigaciones de seguridad + verificación automatizada + harness completo.

## 2. Reglas Operativas
- Trabajar **una funcionalidad verificable por vez** siguiendo `harness/features.json` y el grafo `depends_on`.
- Ninguna funcionalidad puede marcarse como `passed` sin ejecutar sus criterios de aceptación y registrar evidencia real en `harness/evidencia/`.
- Prohibido almacenar credenciales reales o secretos en el repositorio.
- Mantener sincronizados `harness/features.json`, `harness/TRACEABILITY.md` y `harness/PROGRESS.md`.
- Validar antes de cada commit/PR:
  ```bash
  python harness/init.py
  python harness/check.py
  ```
