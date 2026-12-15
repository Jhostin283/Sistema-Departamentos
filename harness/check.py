#!/usr/bin/env python3
"""Validador automático del harness: features.json, specs, grafo DAG, evidencias y TRACEABILITY.md."""

from pathlib import Path
import json
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
VALID_STATUSES = {"pending", "in_progress", "blocked", "passed"}


def has_cycle(features: list[dict]) -> list[str]:
    graph = {f["id"]: f.get("depends_on", []) for f in features}
    state: dict[str, int] = {}  # 0=unvisited, 1=visiting, 2=visited
    errors: list[str] = []

    for node in graph:
        for dep in graph[node]:
            if dep not in graph:
                errors.append(f"{node} depende de un ID inexistente: {dep}")

    def dfs(u: str) -> bool:
        state[u] = 1
        for v in graph.get(u, []):
            if v not in graph:
                continue
            if state.get(v, 0) == 1:
                errors.append(f"Ciclo de dependencias detectado entre {u} y {v}")
                return True
            if state.get(v, 0) == 0 and dfs(v):
                return True
        state[u] = 2
        return False

    for node in graph:
        if state.get(node, 0) == 0:
            dfs(node)

    return errors


def main() -> int:
    errors: list[str] = []
    features_path = ROOT / "harness/features.json"
    trace_path = ROOT / "harness/TRACEABILITY.md"

    if not features_path.exists():
        print("ERROR: No existe harness/features.json")
        return 1

    data = json.loads(features_path.read_text(encoding="utf-8"))
    features = data.get("features", [])
    if not features:
        errors.append("features.json no contiene funcionalidades.")

    trace_text = trace_path.read_text(encoding="utf-8") if trace_path.exists() else ""
    if not trace_text:
        errors.append("No existe o está vacío harness/TRACEABILITY.md")

    seen_ids: set[str] = set()
    for feat in features:
        fid = feat.get("id", "")
        if not fid:
            errors.append("Funcionalidad sin campo 'id'")
            continue
        if fid in seen_ids:
            errors.append(f"ID duplicado en features.json: {fid}")
        seen_ids.add(fid)

        status = feat.get("status")
        if status not in VALID_STATUSES:
            errors.append(f"{fid}: estado inválido '{status}'")

        spec_rel = feat.get("spec", "")
        spec_file = ROOT / spec_rel
        if not spec_rel or not spec_file.exists():
            errors.append(f"{fid}: spec no encontrado ({spec_rel})")
        else:
            spec_text = spec_file.read_text(encoding="utf-8")
            if not re.search(r"^##\s+(?:\d+\.\s+)?(?:Criterios de Aceptación|Evidencias Requeridas)", spec_text, re.MULTILINE):
                errors.append(f"{fid}: el spec {spec_rel} debe incluir sección de Criterios de Aceptación o Evidencias")

        evidence_rel = feat.get("evidence", "")
        if status == "passed":
            ev_file = ROOT / evidence_rel if evidence_rel else None
            if not evidence_rel or not ev_file or not ev_file.exists() or ev_file.stat().st_size == 0:
                errors.append(f"{fid}: marcado 'passed' sin archivo de evidencia válido ({evidence_rel})")

        if trace_text:
            if fid not in trace_text:
                errors.append(f"{fid}: no figura en harness/TRACEABILITY.md")
            elif f"`{status}`" not in trace_text and status not in trace_text:
                errors.append(f"{fid}: su estado '{status}' no está sincronizado en TRACEABILITY.md")

    errors.extend(has_cycle(features))

    if errors:
        print("❌ Validación del harness FALLIDA:")
        for e in errors:
            print(f"  - {e}")
        return 1

    print(f"✅ Harness válido: {len(features)} funcionalidades verificadas, sin ciclos y sincronizadas con TRACEABILITY.md.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
