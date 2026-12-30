"""¿Qué clientes activos dejarán de comprar en los próximos 90 días?

Uso: python modelo.py carpeta_con_los_csv
Datos: Online Retail II (UCI), preparados con ../pronostico-demanda-databricks/preparar_datos.py
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

HORIZONTE = 90  # días hacia adelante
ACTIVO = 180  # cliente activo: compró en los últimos 180 días
PRUEBAS = pd.to_datetime(["2011-03-14", "2011-06-12", "2011-09-10"])
LISTA = 0.20  # capacidad de contacto: 20 % de los clientes


def cargar(carpeta):
    v = pd.concat(
        [pd.read_csv(f, parse_dates=["fecha"], dtype={"factura": str, "producto": str})
         for f in sorted(Path(carpeta).glob("ventas_*.csv.gz"))]
    )
    # Las dos hojas originales repiten los primeros días de diciembre de 2010.
    v = v.drop_duplicates().dropna(subset=["cliente"])
    v = v[v["precio"] > 0]
    v["cliente"] = v["cliente"].astype(int)
    v["dia"] = v["fecha"].dt.normalize()
    v["valor"] = v["cantidad"] * v["precio"]
    v["devolucion"] = v["factura"].str.startswith("C")
    return v


def variables(v, corte):
    """Todo se calcula con ventas anteriores al corte."""
    pasado = v[v["dia"] < corte]
    compras = pasado[~pasado["devolucion"]]
    g = compras.groupby("cliente")
    x = pd.DataFrame({
        "dias_sin_comprar": (corte - g["dia"].max()).dt.days,
        "antiguedad": (corte - g["dia"].min()).dt.days,
        "dias_con_compra": g["dia"].nunique(),
        "productos": g["producto"].nunique(),
        "gasto_total": g["valor"].sum(),
    })
    for d in (90, 180, 365):
        r = compras[compras["dia"] >= corte - pd.Timedelta(days=d)].groupby("cliente")
        x[f"gasto_{d}"] = r["valor"].sum()
        x[f"compras_{d}"] = r["dia"].nunique()
    x["devuelto"] = -pasado[pasado["devolucion"]].groupby("cliente")["valor"].sum()
    x = x.fillna(0)
    # Ritmo propio: días entre compras (si compró una sola vez, su antigüedad).
    x["ritmo"] = (x["antiguedad"] - x["dias_sin_comprar"]) / (x["dias_con_compra"] - 1).clip(lower=1)
    x.loc[x["dias_con_compra"] == 1, "ritmo"] = x["antiguedad"]
    x["atraso"] = x["dias_sin_comprar"] / x["ritmo"].clip(lower=7)
    return x[x["dias_sin_comprar"] <= ACTIVO]


def muestra(v, corte):
    x = variables(v, corte)
    fin = corte + pd.Timedelta(days=HORIZONTE)
    despues = v[(v["dia"] >= corte) & (v["dia"] < fin) & ~v["devolucion"]]
    return x, (~x.index.isin(despues["cliente"])).astype(int)


def comprimir(x):
    return np.log1p(x.clip(lower=0))


def captados(y, puntaje):
    """De todos los que se fueron, qué parte aparece en la lista de contacto."""
    n = int(round(len(y) * LISTA))
    return y[np.argsort(-np.asarray(puntaje), kind="stable")[:n]].sum() / y.sum()


def main(carpeta):
    v = cargar(carpeta)
    assert v["dia"].max() >= PRUEBAS[-1] + pd.Timedelta(days=HORIZONTE - 1)
    resultados = {}
    for prueba in PRUEBAS:
        # El último corte de entrenamiento termina su ventana de 90 días justo antes de la prueba.
        cortes = pd.date_range(end=prueba - pd.Timedelta(days=HORIZONTE), freq="30D", periods=12)
        cortes = [c for c in cortes if c >= v["dia"].min() + pd.Timedelta(days=ACTIVO)]
        partes = [muestra(v, c) for c in cortes]
        x_e = pd.concat([p[0] for p in partes])
        y_e = np.concatenate([p[1] for p in partes])
        x, y = muestra(v, prueba)

        logistica = make_pipeline(StandardScaler(), LogisticRegression(C=0.1, max_iter=2000))
        logistica.fit(comprimir(x_e), y_e)
        arboles = HistGradientBoostingClassifier(
            max_iter=150, learning_rate=0.04, max_leaf_nodes=8,
            min_samples_leaf=80, l2_regularization=5, random_state=7,
        ).fit(x_e, y_e)
        puntajes = {
            "Días sin comprar": x["dias_sin_comprar"].to_numpy(float),
            "Menos compras en un año": -x["compras_365"].to_numpy(float),
            "Regresión logística": logistica.predict_proba(comprimir(x))[:, 1],
            "Gradient boosting": arboles.predict_proba(x)[:, 1],
        }
        r = {"cortes": len(cortes), "clientes": len(y), "se_fueron": float(y.mean()), "metodos": {}}
        for nombre, p in puntajes.items():
            m = {"auc": roc_auc_score(y, p), "captados": captados(y, p)}
            if p.min() >= 0 and p.max() <= 1:
                m |= {"brier": brier_score_loss(y, p), "prob_media": float(p.mean())}
            r["metodos"][nombre] = m
        # Incertidumbre de la mejora frente a la regla simple.
        azar = np.random.default_rng(7)
        a, b = puntajes["Regresión logística"], puntajes["Menos compras en un año"]
        dif = []
        for _ in range(1000):
            i = azar.integers(0, len(y), len(y))
            dif.append(roc_auc_score(y[i], a[i]) - roc_auc_score(y[i], b[i]))
        r["mejora_auc_ic95"] = np.percentile(dif, [2.5, 97.5]).tolist()
        # Prioridad: probabilidad de irse por lo que gastó en el último año.
        gasto = x["gasto_365"].to_numpy()
        n = int(round(len(y) * LISTA))
        r["gasto_de_los_que_se_fueron"] = float(gasto[y == 1].sum())
        dias = x["dias_sin_comprar"].to_numpy(float)
        listas = {"probabilidad": a, "gasto": gasto, "dias_x_gasto": dias * gasto, "prob_x_gasto": a * gasto}

        def alcance(orden, i):
            """Parte del gasto de quienes se fueron que queda dentro de la lista."""
            top = i[np.argsort(-orden[i], kind="stable")[:n]]
            return (gasto * y)[top].sum() / (gasto * y)[i].sum()

        todos = np.arange(len(y))
        r["alcance"] = {k: float(alcance(o, todos)) for k, o in listas.items()}
        for regla in ("gasto", "dias_x_gasto"):
            dif = [alcance(listas["prob_x_gasto"], i) - alcance(listas[regla], i)
                   for i in (azar.integers(0, len(y), len(y)) for _ in range(1000))]
            r[f"mejora_alcance_vs_{regla}_ic95"] = np.percentile(dif, [2.5, 97.5]).tolist()
        grupo = pd.qcut(a, 10, labels=False)
        r["calibracion"] = [[float(a[grupo == k].mean()), float(y[grupo == k].mean())] for k in range(10)]
        r["pesos"] = dict(sorted(zip(x.columns, logistica[-1].coef_[0].round(3).tolist()), key=lambda k: -abs(k[1])))
        resultados[str(prueba.date())] = r
    Path("resultados.json").write_text(json.dumps(resultados, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(resultados, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main(sys.argv[1])
