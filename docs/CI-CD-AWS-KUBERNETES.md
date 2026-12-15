# Guía de CI/CD Automatizado: AWS ECR + Kubernetes (EKS)

El flujo definido en [.github/workflows/ci-cd.yml](../.github/workflows/ci-cd.yml) separa **pruebas (`ci`)**, **publicación de imágenes (`build-ecr`)** y **despliegue en Kubernetes (`deploy-eks`)**:

1. **Integración Continua (`ci`):** Corre en cada `push` y `pull_request` (`pr-*`, `developer`, `main`):
   - Valida el harness (`python harness/init.py` y `python harness/check.py`).
   - Ejecuta `vitest --coverage` y exige `> 80 %` de cobertura (`python harness/check_coverage.py`).
   - Compila `backend` (`tsc`) y `frontend` (`tsc -b && vite build`), y ejecuta `npm audit --omit=dev`.
2. **Solo actualizar imágenes en AWS ECR (`build-ecr`):** Corre automáticamente al hacer `push` a `developer` (o manualmente con `workflow_dispatch` dejando `deploy_to_eks = false`):
   - Crea (si no existen) los repositorios `inmogeo-backend` e `inmogeo-frontend` (`scanOnPush=true`), construye y sube las imágenes etiquetadas con `GITHUB_SHA` y `latest` **sin desplegar en EKS**.
3. **Despliegue Continuo en Kubernetes (`deploy-eks`):** Corre automáticamente al hacer `merge` / `push` a `main` (o con `workflow_dispatch` activando `deploy_to_eks = true`):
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
