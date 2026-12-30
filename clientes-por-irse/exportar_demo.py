"""Exporta el modelo de septiembre de 2011 para el demo «¿Le ganas al modelo?» del sitio.

Uso: python exportar_demo.py carpeta_con_los_csv ../src/data
Los clientes ya vienen anónimos; aquí además se les quita el código y se mezclan.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from modelo import ACTIVO, HORIZONTE, PRUEBAS, cargar, comprimir, muestra

# Las variables se parecen entre sí: se explican por grupo, no una por una.
GRUPOS = {
    "tiempo": ["dias_sin_comprar", "ritmo", "atraso"],
    "frecuencia": ["dias_con_compra", "compras_90", "compras_180", "compras_365"],
    "gasto": ["gasto_total", "gasto_90", "gasto_180", "gasto_365"],
    "resto": ["productos", "antiguedad", "devuelto"],
}


def main(carpeta, salida):
    v = cargar(carpeta)
    prueba = PRUEBAS[-1]
    cortes = pd.date_range(end=prueba - pd.Timedelta(days=HORIZONTE), freq="30D", periods=12)
    cortes = [c for c in cortes if c >= v["dia"].min() + pd.Timedelta(days=ACTIVO)]
    partes = [muestra(v, c) for c in cortes]
    x_e = pd.concat([p[0] for p in partes])
    m = make_pipeline(StandardScaler(), LogisticRegression(C=0.1, max_iter=2000))
    m.fit(comprimir(x_e), np.concatenate([p[1] for p in partes]))
    x, y = muestra(v, prueba)
    aporte = pd.DataFrame(m[0].transform(comprimir(x)) * m[-1].coef_[0], index=x.index, columns=x.columns)
    p = m.predict_proba(comprimir(x))[:, 1]
    assert set(sum(GRUPOS.values(), [])) == set(x.columns)
    t = pd.DataFrame({
        "p": (p * 1000).round(),
        "se_fue": y,
        "gasto": x["gasto_365"].round(),
        "dias": x["dias_sin_comprar"],
        "compras": x["compras_365"],
        "ritmo": x["ritmo"].round(),
        "unica": (x["dias_con_compra"] == 1).astype(int),
        **{f"a_{g}": (aporte[c].sum(axis=1) * 100).round() for g, c in GRUPOS.items()},
    }).astype(int).sample(frac=1, random_state=7)
    d = {"columnas": list(t.columns), "auc": round(float(roc_auc_score(y, p)), 3), "filas": t.values.tolist()}
    Path(salida, "clientes-demo.json").write_text(json.dumps(d, separators=(",", ":")), encoding="utf-8")
    print(len(t), d["auc"], y.mean())

    # Serie diaria real de unidades para el demo de pronóstico (20 semanas).
    s = v[~v["devolucion"]].groupby("dia")["cantidad"].sum()
    s = s.reindex(pd.date_range("2011-07-18", "2011-12-04"), fill_value=0).astype(int)
    print(len(s), s.tolist())


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
