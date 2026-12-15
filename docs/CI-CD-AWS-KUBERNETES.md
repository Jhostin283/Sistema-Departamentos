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
   - Si el clúster `EKS_CLUSTER_NAME` aún no existe, el workflow lo crea automáticamente con `eksctl` (`t3.small`, 2 nodos).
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

## Recomendación de Instancias en AWS (Evitar bloqueos de 20 min)
| Opción en AWS | Tipo de Instancia | Mínimo RAM / vCPU | Notas |
|---|---|---|---|
| **Amazon EKS** | `t3.small` (o `t3.medium`) | 2 vCPU / 2–4 GB RAM | `t2.micro`/`t3.micro` suele quedarse sin IPs ENI ni RAM para pods de EKS (`Pending`). |
| **EC2 Free Tier + k3s** | `t2.micro` o `t3.micro` | 1 vCPU / 1 GB RAM | Ideal para Free Tier estricto: `k3s` consume menos RAM y soporta nuestros manifiestos con `replicas: 1` y `resources` acotados. |
