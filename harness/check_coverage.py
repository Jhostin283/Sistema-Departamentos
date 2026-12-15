#!/usr/bin/env python3
"""Valida cobertura de líneas (> 80 %) desde reportes JaCoCo o Cobertura XML."""

import sys
import xml.etree.ElementTree as ET
from pathlib import Path

THRESHOLD = 80.0


def parse_jacoco(root: ET.Element) -> float:
    for counter in root.findall("./counter"):
        if counter.attrib.get("type") == "LINE":
            covered = int(counter.attrib["covered"])
            missed = int(counter.attrib["missed"])
            total = covered + missed
            return (covered / total * 100.0) if total > 0 else 0.0
    raise ValueError("No se encontró el contador LINE en el reporte JaCoCo.")


def parse_coverage_xml(root: ET.Element) -> float:
    line_rate = root.attrib.get("line-rate")
    if line_rate is not None:
        return float(line_rate) * 100.0
    raise ValueError("No se encontró el atributo line-rate en el reporte Cobertura XML.")


def main() -> int:
    if len(sys.argv) != 3 or sys.argv[1] not in ("jacoco", "coverage"):
        print("Uso: python harness/check_coverage.py jacoco|coverage <reporte.xml>")
        return 2

    mode, report_path = sys.argv[1], Path(sys.argv[2])
    if not report_path.exists():
        print(f"ERROR: No se encontró el reporte {report_path}")
        return 1

    tree = ET.parse(report_path)
    root = tree.getroot()
    pct = parse_jacoco(root) if mode == "jacoco" else parse_coverage_xml(root)

    print(f"Cobertura de líneas ({mode}): {pct:.2f}% (mínimo requerido: {THRESHOLD:.0f}%)")
    if pct <= THRESHOLD:
        print("❌ Cobertura insuficiente.")
        return 1

    print("✅ Cobertura aprobada.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
