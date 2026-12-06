"""Extrae del Excel original los supuestos (entradas) y los valores calculados
(salidas esperadas) para el test de paridad del motor en modo "Excel original".

Uso:  python3 scripts/extract_excel_fixture.py ../Modelo-financiero_escenario-base.xlsx
Requiere openpyxl.
"""
import json
import re
import sys
from pathlib import Path

import openpyxl
from openpyxl.utils import get_column_letter

src = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / "src/engine/__fixtures__/excel-original.json"

wf = openpyxl.load_workbook(src, data_only=False)
wv = openpyxl.load_workbook(src, data_only=True)

# Supuestos: valores de la columna C que NO son fórmula (las calculadas las recalcula el motor)
supuestos = {}
for r in range(1, wf["Supuestos"].max_row + 1):
    f = wf["Supuestos"].cell(r, 3).value
    if isinstance(f, (int, float)) and not isinstance(f, bool):
        supuestos[str(r)] = f

# Altas brutas: fila 7 de Mensual, fórmulas "=N*Supuestos!$C$30" desde la columna C (mes 1)
altas = []
m = wf["Mensual"]
for c in range(3, m.max_column + 1):
    f = m.cell(7, c).value
    mt = re.match(r"=([\d.]+)\*Supuestos!\$C\$30$", str(f))
    if not mt:
        raise SystemExit(f"Formato inesperado en Mensual!{get_column_letter(c)}7: {f}")
    altas.append(float(mt.group(1)))


def numeric_cells(sheet):
    res = {}
    ws = wv[sheet]
    for row in ws.iter_rows():
        for cell in row:
            if isinstance(cell.value, (int, float)) and not isinstance(cell.value, bool):
                res[cell.coordinate] = cell.value
    return res


expected = {s: numeric_cells(s) for s in ["Mensual", "Anual", "Inversion", "IVA", "Supuestos"]}

out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps({"source": src.name, "supuestos": supuestos, "altasBase": altas,
                           "expected": expected}, ensure_ascii=False, indent=1))
print(f"OK -> {out}  supuestos={len(supuestos)} altas={len(altas)} "
      + " ".join(f"{k}={len(v)}" for k, v in expected.items()))
