"""Compara cuatro formas de pronosticar la máxima de mañana con lo que se sabe hoy a las 18:00.

    python modelos.py           compara en el año para elegir y escribe modelos.json
    python modelos.py --final   además prueba el ganador en el año reservado. Se corre una sola vez.
"""
import json
import sys

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import RidgeCV
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from datos import AQUI, CENTRALES, HORAS_MINIMAS, dias, reportes
from reglas import ELEGIR, PROBAR, diferencia, lo_normal, medir

CORTE = 18  # Última hora que se usa. El programa arranca a las 18:17.
RANGO = 0.8
MEMORIA = 365  # días de errores recientes que definen el rango


def lo_que_se_sabe(r):
    """Un renglón por día con lo conocido a las 18:00. Nada de lo que pasa después entra aquí."""
    r = r[r.hora.dt.hour <= CORTE].assign(fecha=lambda x: x.hora.dt.normalize(), h=lambda x: x.hora.dt.hour)
    g = r.groupby("fecha")
    tarde = r[r.h.between(12, 17)].groupby("fecha")
    x = pd.DataFrame({
        "maxima": g.temp.max(),
        "minima": g.temp.min(),
        "ultima": r[r.h.between(17, 18)].groupby("fecha").temp.last(),
        "rocio_tarde": tarde.rocio.mean(),
        "media_tarde": tarde.temp.mean(),
        "centrales": r[r.h.isin(CENTRALES)].groupby("fecha").h.nunique(),
        "horas": g.h.nunique(),
    })
    x = x.reindex(pd.date_range(x.index.min(), x.index.max(), name="fecha"))
    # A las 18:00 el día lleva 19 horas: se exige la misma proporción que en un día entero.
    sirve = (x.horas >= HORAS_MINIMAS / 24 * (CORTE + 1)) & (x.centrales >= len(CENTRALES) - 1)
    x = x.drop(columns=["horas", "centrales"]).where(sirve)
    for k in (1, 2, 3, 6):
        x[f"maxima_{k}"] = x.maxima.shift(k)
    for k in (3, 7, 30):
        x[f"media_{k}"] = x.maxima.rolling(k, min_periods=k // 2 + 1).mean()
    a = 2 * np.pi * (x.index.day_of_year + 1) / 365.25  # la fecha que se pronostica es mañana
    for k in (1, 2):
        x[f"seno_{k}"], x[f"coseno_{k}"] = np.sin(k * a), np.cos(k * a)
    return x


def regresion():
    return make_pipeline(SimpleImputer(), StandardScaler(), RidgeCV(np.logspace(-1, 4, 16)))


def arboles():
    return HistGradientBoostingRegressor(
        loss="absolute_error", learning_rate=0.03, max_iter=250, max_leaf_nodes=8, min_samples_leaf=60, random_state=7
    )


def pronosticar(x, y, crear, desde, hasta):
    """Cada mes entrena con todo lo anterior y pronostica ese mes. `y` va en la fecha pronosticada."""
    x = x.copy()
    x.index = x.index + pd.Timedelta(days=1)  # el renglón de hoy sirve para mañana
    sale = []
    for m in pd.date_range(pd.Timestamp(desde), hasta, freq=pd.DateOffset(months=1)):
        fin = min(m + pd.DateOffset(months=1) - pd.Timedelta(days=1), pd.Timestamp(hasta))
        antes = x[: m - pd.Timedelta(days=2)]  # el día previo aún no termina al entrenar
        antes = antes[antes.maxima.notna() & y.reindex(antes.index).notna()]
        ahora = x[m:fin].dropna(subset=["maxima"])
        sale.append(pd.Series(crear().fit(antes, y[antes.index]).predict(ahora), ahora.index))
    return pd.concat(sale)


def rango(y, p, desde, hasta):
    """Los errores del último año dicen cuánto se puede mover. Solo usa errores ya conocidos."""
    e = (y - p).dropna()
    q = {}
    for f in p[desde:hasta].index:
        v = e[f - pd.Timedelta(days=MEMORIA + 1) : f - pd.Timedelta(days=2)]
        n = len(v)
        cola = min(1, np.ceil((n + 1) * (1 + RANGO) / 2) / n)
        q[f] = (p[f] + v.quantile(1 - cola), p[f] + v.quantile(cola))
    return pd.DataFrame(q, index=["bajo", "alto"]).T


def cubre(y, b, desde, hasta):
    j = b.join(y.rename("y")).loc[desde:hasta].dropna()
    return {"cubre": round(float(j.y.between(j.bajo, j.alto).mean()), 3), "ancho": round(float((j.alto - j.bajo).mean()), 2)}


if __name__ == "__main__":
    r = reportes()
    y = dias(r).maxima
    x = lo_que_se_sabe(r)
    final = "--final" in sys.argv
    inicio, fin = "2022-08-25", (PROBAR if final else ELEGIR)[1]
    p = pd.DataFrame({
        "igual_que_hoy": x.maxima.shift(1),
        "lo_normal": lo_normal(y),
        "regresion": pronosticar(x, y, regresion, inicio, fin),
        "arboles": pronosticar(x, y, arboles, inicio, fin),
    }).loc[inicio:fin].dropna()

    def tabla(periodo, nombres):
        t = {"periodo": periodo}
        for n in nombres:
            t[n] = medir(y, p[n], *periodo) | cubre(y, rango(y, p[n], *periodo), *periodo)
        return t

    ruta = AQUI / "modelos.json"
    sale = {"elegir": tabla(ELEGIR, p.columns)}
    # Las columnas van de la más simple a la más compleja. Gana la primera que empata con la de menor error.
    mejor = min(p.columns, key=lambda n: sale["elegir"][n]["error_medio"])
    gana = next(n for n in p.columns if n == mejor or diferencia(y, p[n], p[mejor], *ELEGIR)[1] <= 0)
    sale["menor_error"] = mejor
    sale["gana"] = gana
    sale["elegir"]["ganador_menos_otros"] = {n: diferencia(y, p[gana], p[n], *ELEGIR) for n in p.columns if n != gana}
    if final:
        sale["probar"] = tabla(PROBAR, p.columns)
        sale["probar"]["ganador_menos_otros"] = {n: diferencia(y, p[gana], p[n], *PROBAR) for n in p.columns if n != gana}
    ruta.write_text(json.dumps(sale, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(sale, ensure_ascii=False, indent=1))
