#!/usr/bin/env python3
"""Inicialización y diagnóstico rápido del harness de InmoGeo."""

from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parent.parent

REQUIRED_PATHS = [
    "AGENTS.md",
    "harness/WORKFLOW.md",
    "harness/features.json",
    "harness/TRACEABILITY.md",
    "harness/PROGRESS.md",
    "pruebas/BANCO-DE-PRUEBAS.md",
    "specs/README.md",
]


def main() -> int:
    print("=== InmoGeo Harness Init ===")
    missing = [p for p in REQUIRED_PATHS if not (ROOT / p).exists()]
    if missing:
        print("Faltan archivos requeridos del harness:")
        for m in missing:
            print(f"  - {m}")
        return 1

    data = json.loads((ROOT / "harness/features.json").read_text(encoding="utf-8"))
    features = data.get("features", [])
    counts = {"pending": 0, "in_progress": 0, "blocked": 0, "passed": 0}
    for feat in features:
        st = feat.get("status", "pending")
        counts[st] = counts.get(st, 0) + 1

    print(f"Proyecto: {data.get('project')} (v{data.get('version')})")
    print(f"Total funcionalidades: {len(features)} | {counts}")

    next_pending = [f["id"] for f in features if f.get("status") in ("pending", "in_progress")]
    if next_pending:
        print(f"Siguientes funcionalidades pendientes/en progreso: {', '.join(next_pending)}")
    else:
        print("Todas las funcionalidades están en estado 'passed'.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
