# Funcionalidad: Auditoría de Seguridad OWASP y Evidencias (PR 1)

- **ID:** `FEAT-06`
- **Módulo:** `security`
- **Entregable:** Rama `pr-1-evidencias`

## 1. Descripción
Evaluación de postura de seguridad basada en **OWASP Top 10 (2021)** y **OWASP API Security Top 10 (2023)** sobre la versión inicial funcional de la aplicación, generando evidencia automatizada y reporte técnico antes de aplicar las mitigaciones.

## 2. Alcance de Evaluación
1. Cabeceras HTTP de seguridad (`A05:2021`).
2. Política CORS (`A05:2021`).
3. Validación de esquemas en parámetros y cuerpos (`A03:2021` / `API3:2023`).
4. Fuga de trazas de error en HTTP 500 (`A05:2021`).
5. Exposición pública de PII en `GET /api/inquiries` (`A01:2021`).
6. Integridad de flujo de negocio en unidades `vendido` (`API6:2023`).
7. Ausencia de Rate Limiting y límite de payload (`API4:2023`).

## 3. Evidencias Requeridas
- Reporte técnico completo en `docs/security-audit-evidences.md` con tabla de hallazgos, severidad y plan de remediación.
- Suite automatizada `backend/tests/security-audit.test.ts` ejecutada sobre `pr-1-evidencias` verificando los 7 hallazgos.

## 4. Criterios de Aceptación
- **CA-01 (Trazabilidad de hallazgos):** *Dado* el código inicial en `pr-1-evidencias`, *cuando* se ejecuta `vitest run`, *entonces* las 7 pruebas de auditoría documentan reproduciblemente cada brecha detectada.
- **CA-02 (Reporte formal):** *Dado* el resultado de la auditoría, *cuando* se revisa `docs/security-audit-evidences.md`, *entonces* cada hallazgo cuenta con su categoría OWASP, severidad y evidencia verificada.
