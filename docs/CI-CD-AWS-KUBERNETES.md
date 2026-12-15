# Guía de CI/CD Automatizado: AWS ECR + Kubernetes (EKS)

El flujo definido en [.github/workflows/ci-cd.yml](../.github/workflows/ci-cd.yml) automatiza **pruebas (CI)** y **despliegue en la nube (CD)** sin ejecutar comandos manuales:

1. **Integración Continua (`ci`):** Se ejecuta automáticamente en cada `push` y `pull_request`:
   - Valida el harness (`python harness/init.py` y `python harness/check.py`).
   - Ejecuta `vitest --coverage` y exige `> 80 %` de cobertura (`python harness/check_coverage.py`).
   - Compila `backend` (`tsc`) y `frontend` (`tsc -b && vite build`).
   - Verifica `npm audit --omit=dev`.
2. **Despliegue Continuo (`cd`):** Se ejecuta automáticamente al hacer `merge` / `push` a `main` o `developer`:
   - Crea (si no existen) los repositorios en **Amazon ECR** (`inmogeo-backend` e `inmogeo-frontend`) con escaneo de vulnerabilidades `scanOnPush=true`.
   - Construye y sube las imágenes Docker etiquetadas con `GITHUB_SHA` y `latest`.
   - Si el clúster `EKS_CLUSTER_NAME` aún no existe, el workflow lo crea automáticamente con `eksctl` (`--version 1.35`, `--node-type c7i-flex.large`, 2 nodos).
   - Actualiza los secretos en Kubernetes (`inmogeo-secrets`) y despliega `k8s/postgres.yaml`, `k8s/backend.yaml` y `k8s/frontend.yaml` sobre **Amazon EKS**, verificando el `rollout status` (timeout `90s` por servicio).

---

## Secrets a Configurar en GitHub (Una Sola Vez)
En tu repositorio de GitHub: **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Descripción |
|---|---|
| `AWS_ACCESS_KEY_ID` | Access Key de IAM con permisos para ECR y EKS |
| `AWS_SECRET_ACCESS_KEY` | Secret Key de IAM |
| `EKS_CLUSTER_NAME` | Nombre de tu clúster Kubernetes en Amazon EKS |
| `POSTGRES_PASSWORD` | Contraseña para la base de datos PostgreSQL en Kubernetes |
| `ADMIN_API_KEY` | Clave de administrador para `X-Admin-Key` |
| `ADMIN_PASSWORD` | Contraseña para `POST /api/auth/login` |
| `JWT_SECRET` | Secreto HMAC-SHA256 para firmar tokens JWT |

*(Variables opcionales en **Variables → Actions**: `AWS_REGION` por defecto `us-east-1`, `ECR_BACKEND_REPO` por defecto `inmogeo-backend`, `ECR_FRONTEND_REPO` por defecto `inmogeo-frontend`).*

---

## Configuración Validada para AWS Free Plan (EKS 1.35)
| Componente | Configuración Aplicada | Motivo |
|---|---|---|
| **Amazon EKS** | Versión `1.35` (`us-east-1`) | Versión estándar vigente soportada por EKS. |
| **Nodos EC2** | `c7i-flex.large` (2 vCPU, 4 GiB RAM) | Elegible para AWS Free Plan (evita bloqueos de `t3.medium` en Auto Scaling). |
| **Base de Datos** | `postgres:16-alpine` dentro de EKS (`k8s/postgres.yaml`) | Desplegada en el clúster con PVC, sin depender de servicios externos bloqueados. |
