"""Entrena la regresión con todo el historial y la guarda en modelo.json: números que se pueden leer.

    python entrenar.py
"""
import json

import numpy as np
import pandas as pd

from datos import AQUI, dias, lo_que_se_sabe, reportes
from modelos import RANGO, pronosticar, regresion
from reglas import PROBAR, VENTANA

ERRORES_DESDE = "2019-08-25"

if __name__ == "__main__":
    r = reportes()
    y, x = dias(r).maxima, lo_que_se_sabe(r)
    # El rango sale de los errores de seis años, cada mes pronosticado sin verlo. Con uno solo depende de si fue tranquilo.
    e = (y - pronosticar(x, y, regresion, ERRORES_DESDE, PROBAR[1])).dropna()
    cola = np.ceil((len(e) + 1) * (1 + RANGO) / 2) / len(e)

    x.index = x.index + pd.Timedelta(days=1)
    x = x[x.maxima.notna() & y.reindex(x.index).notna()]
    m = regresion().fit(x, y[x.index])
    falta, escala, recta = (paso for _, paso in m.steps)

    # Lo normal para cada día del año, con todos los años.
    base = y.dropna()
    lejos = np.abs(base.index.day_of_year.to_numpy()[None] - np.arange(1, 367)[:, None])
    cerca = np.minimum(lejos, 365 - lejos) <= VENTANA

    sale = {
        "version": "2025-08",
        "entrenado_hasta": f"{x.index.max():%Y-%m-%d}",
        "dias": len(x),
        "variables": {
            n: {"si_falta": f, "media": c, "escala": s, "peso": w}
            for n, f, c, s, w in zip(x.columns, falta.statistics_, escala.mean_, escala.scale_, recta.coef_)
        },
        "base": recta.intercept_,
        "rango": [e.quantile(1 - cola), e.quantile(cola)],
        "lo_normal": [round(float(base[c].mean()), 2) for c in cerca],
    }
    texto = json.dumps(sale, indent=2, ensure_ascii=False, default=float) + "\n"
    (AQUI / "modelo.json").write_text(texto, encoding="utf-8", newline="\n")
    print(sale["dias"], "días;", "rango", [round(float(v), 2) for v in sale["rango"]])
    print("por año, dentro del rango:", e.between(*sale["rango"]).groupby(e.index.year).mean().round(2).to_dict())

    # El archivo guardado tiene que dar lo mismo que el modelo original.
    from diario import aplicar

    assert np.allclose([aplicar(sale, f) for _, f in x.tail(500).iterrows()], m.predict(x.tail(500)))
