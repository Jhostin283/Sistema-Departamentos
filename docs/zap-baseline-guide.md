# Guía para Generar el Reporte con OWASP ZAP (`zap-baseline.py`)

Puedes usar la imagen oficial de **OWASP ZAP** en Docker para ejecutar un escaneo pasivo (*Baseline Scan*) sobre la aplicación levantada localmente y guardar los reportes HTML/Markdown en `docs/` como evidencia para el **PR 1** y el **PR 2**.

## 1. Reporte sobre la versión inicial (PR 1 — `pr-1-evidencias`)
1. Cambia a la rama `pr-1-evidencias` y levanta los contenedores:
   ```bash
   git checkout pr-1-evidencias
   docker compose up -d --build
   ```
2. Ejecuta OWASP ZAP Baseline contra el frontend (`5173`) y la API (`4000`):
   ```bash
   docker run --rm -v "${PWD}/docs:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://host.docker.internal:4000/api/buildings -r zap-report-pr1-api.html -w zap-report-pr1-api.md
   docker run --rm -v "${PWD}/docs:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://host.docker.internal:5173 -r zap-report-pr1-web.html
   ```
   *(En el PR 1, ZAP reportará alertas como ausencia de cabeceras `CSP`, `X-Frame-Options`, `X-Content-Type-Options` y CORS abierto).*

## 2. Reporte sobre la versión mitigada (PR 2 — `pr-2-mitigaciones`)
1. Cambia a la rama `pr-2-mitigaciones` y reconstruye los contenedores:
   ```bash
   git checkout pr-2-mitigaciones
   docker compose up -d --build
   ```
2. Ejecuta nuevamente OWASP ZAP Baseline:
   ```bash
   docker run --rm -v "${PWD}/docs:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://host.docker.internal:4000/api/buildings -r zap-report-pr2-api.html -w zap-report-pr2-api.md
   docker run --rm -v "${PWD}/docs:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://host.docker.internal:5173 -r zap-report-pr2-web.html
   ```
   *(Comparando `zap-report-pr1-api.html` vs `zap-report-pr2-api.html` se evidencia la eliminación de las alertas de cabeceras, fuga de servidor y CORS).*
