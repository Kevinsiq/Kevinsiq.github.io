"""Pruebas: el pipeline debe recuperar la respuesta correcta, no contar dos veces y detenerse si algo va mal."""

import json
import shutil
import tempfile
from pathlib import Path

import pandas as pd

from pipeline import AQUI, controles, correr, silver

verdad = json.loads((AQUI / "datos" / "verdad.json").read_text(encoding="utf-8"))
b, s, cuarentena, g, _ = correr()

# 1. Lo único que falta frente a la verdad son las filas sin cantidad, y están apartadas.
faltan = b[b["cantidad"].eq("") & b["estado"].str.lower().ne("anulada")]["id"].nunique()
assert len(cuarentena) == faltan
assert s["monto"].sum() < verdad["total"]

# 2. Cargar otra vez un archivo no cambia el resultado.
with tempfile.TemporaryDirectory() as t:
    for f in (AQUI / "datos").glob("*.csv"):
        shutil.copy(f, t)
    shutil.copy(AQUI / "datos" / "web.csv", Path(t) / "web_otra_vez.csv")
    assert abs(correr(Path(t))[1]["monto"].sum() - s["monto"].sum()) < 0.01

# 3. Un producto desconocido no se borra: pasa a revisión.
raro = b.copy()
raro.loc[raro["estado"].eq("ok").idxmax(), "producto"] = "Galleta nueva"
assert len(silver(raro)[1]) == len(cuarentena) + 1

# 4. Si se cuela una venta repetida, el control detiene el proceso.
try:
    controles(b, pd.concat([s, s.head(1)]), cuarentena, g)
    raise SystemExit("El control no detectó la venta repetida")
except ValueError as e:
    print("Detenido como debe ser:", e)
print("Las 4 pruebas pasan")
