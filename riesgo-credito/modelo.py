"""Riesgo de crédito con un modelo que se puede explicar en una hoja.

    python modelo.py "default of credit card clients.xls"

Parte los clientes en dos (60 % para aprender, 40 % para probar), ajusta una tarjeta de puntaje
y la compara con una regla simple y con un modelo complejo. Sexo, edad, estado civil y educación
NO entran al modelo: solo se usan al final, para revisar si trata igual a todos.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, roc_auc_score
from sklearn.model_selection import train_test_split

AQUI = Path(__file__).parent
SEMILLA = 2026
BUENOS_POR_MALO = 5  # perder a un cliente cuesta lo que se gana con 5 que pagan (supuesto)

# La primera opción de cada factor es la de referencia: suma cero.
FACTORES = {
    "atraso": ["al_dia", "un_mes", "dos_o_mas"],
    "historial": ["ninguno", "uno", "dos_tres", "cuatro_cinco"],
    "pago": ["mitad_o_mas", "sin_deuda", "parte", "minimo", "nada"],
    "uso": ["hasta_30", "sin_saldo", "30_70", "70_100", "mas_de_100"],
    "limite": ["mas_de_300", "150_300", "50_150", "hasta_50"],
}


def leer(ruta):
    d = pd.read_excel(ruta, header=1).rename(columns={"default payment next month": "no_paga"})
    # Filas idénticas en todo menos el número: podrían quedar en los dos lados de la prueba.
    return d.drop_duplicates(subset=[c for c in d if c != "ID"]).reset_index(drop=True)


def factores(d):
    """Cinco hábitos, todos conocidos antes del mes que se quiere predecir."""
    f = pd.DataFrame(index=d.index)
    f["atraso"] = np.select([d["PAY_0"] <= 0, d["PAY_0"] == 1], ["al_dia", "un_mes"], "dos_o_mas")
    n = (d[["PAY_2", "PAY_3", "PAY_4", "PAY_5", "PAY_6"]] > 0).sum(axis=1)
    f["historial"] = np.select([n == 0, n == 1, n <= 3], ["ninguno", "uno", "dos_tres"], "cuatro_cinco")
    pagado = d["PAY_AMT1"] / d["BILL_AMT2"].clip(lower=1)
    f["pago"] = np.select([d["BILL_AMT2"] <= 0, pagado == 0, pagado < 0.1, pagado < 0.5],
                          ["sin_deuda", "nada", "minimo", "parte"], "mitad_o_mas")
    uso = d["BILL_AMT1"] / d["LIMIT_BAL"]
    f["uso"] = np.select([uso <= 0, uso <= 0.3, uso <= 0.7, uso <= 1],
                         ["sin_saldo", "hasta_30", "30_70", "70_100"], "mas_de_100")
    f["limite"] = np.select([d["LIMIT_BAL"] <= 50_000, d["LIMIT_BAL"] <= 150_000, d["LIMIT_BAL"] <= 300_000],
                            ["hasta_50", "50_150", "150_300"], "mas_de_300")
    return f


def columnas(f):
    return pd.DataFrame({f"{k}:{v}": (f[k] == v).astype(int) for k, op in FACTORES.items() for v in op[1:]})


def intervalo_auc(y, *modelos, veces=300):
    """Remuestreo de clientes: AUC de cada modelo y de la diferencia entre los dos primeros."""
    azar, y = np.random.default_rng(SEMILLA), np.asarray(y)
    r = []
    for _ in range(veces):
        i = azar.integers(0, len(y), len(y))
        r.append([roc_auc_score(y[i], np.asarray(m)[i]) for m in modelos])
    r = np.array(r)
    ic = lambda v: [round(float(q), 3) for q in np.percentile(v, [2.5, 97.5])]  # noqa: E731
    return [ic(r[:, k]) for k in range(len(modelos))], ic(r[:, 1] - r[:, 0])


def ganancia(y, aprobado):
    """En «clientes que pagan»: +1 por cada bueno aprobado, −5 por cada malo aprobado."""
    y = np.asarray(y)[np.asarray(aprobado)]
    return int((y == 0).sum() - BUENOS_POR_MALO * (y == 1).sum())


def main(ruta):
    d = leer(ruta)
    f, y = factores(d), d["no_paga"]
    x = columnas(f)
    aprende, prueba = train_test_split(d.index, test_size=0.4, random_state=SEMILLA, stratify=y)

    tarjeta = LogisticRegression(C=1.0, max_iter=2000).fit(x.loc[aprende], y[aprende])
    p = pd.Series(tarjeta.predict_proba(x.loc[prueba])[:, 1], index=prueba)
    crudo = d.drop(columns=["ID", "no_paga", "SEX", "EDUCATION", "MARRIAGE", "AGE"])
    complejo = HistGradientBoostingClassifier(learning_rate=0.05, max_leaf_nodes=15, random_state=SEMILLA)
    p_complejo = complejo.fit(crudo.loc[aprende], y[aprende]).predict_proba(crudo.loc[prueba])[:, 1]
    yp, corte = y[prueba], 1 / (1 + BUENOS_POR_MALO)
    simple = f["atraso"][prueba].eq("al_dia") & f["historial"][prueba].eq("ninguno")
    (ic_t, ic_c), ic_dif = intervalo_auc(yp, p, p_complejo)

    r = {
        "clientes": len(d), "prueba": len(prueba), "no_pagan": round(float(yp.mean()), 4),
        "tarjeta": {"auc": round(roc_auc_score(yp, p), 3), "ic": ic_t, "brier": round(brier_score_loss(yp, p), 4),
                    "ganancia": ganancia(yp, p < corte), "aprueba": round(float((p < corte).mean()), 3),
                    "no_pagan_aprobados": round(float(yp[p < corte].mean()), 3)},
        "complejo": {"auc": round(roc_auc_score(yp, p_complejo), 3), "ic": ic_c,
                     "brier": round(brier_score_loss(yp, p_complejo), 4), "ganancia": ganancia(yp, p_complejo < corte)},
        "diferencia_auc": ic_dif,
        "regla_simple": {"ganancia": ganancia(yp, simple), "aprueba": round(float(simple.mean()), 3),
                         "no_pagan_aprobados": round(float(yp[simple].mean()), 3)},
        "aprobar_a_todos": {"ganancia": ganancia(yp, np.ones(len(yp), bool))},
    }
    (AQUI / "resultados.json").write_text(json.dumps(r, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print(json.dumps(r, indent=1, ensure_ascii=False))

    # Para el demo: los puntos de la tarjeta y cuántos pagan o no en cada tramo de riesgo (sin datos de personas).
    grupos = {"todos": pd.Series(True, index=prueba), "hombres": d["SEX"][prueba] == 1, "mujeres": d["SEX"][prueba] == 2,
              "menores_30": d["AGE"][prueba] < 30, "30_a_49": d["AGE"][prueba].between(30, 49), "50_o_mas": d["AGE"][prueba] >= 50}
    # Con cada costo posible, cuántos que pagan y cuántos que no quedan aprobados en cada grupo.
    cuenta = lambda filtro: [int((filtro & (yp == v)).sum()) for v in (0, 1)]  # noqa: E731
    cortes = {n: {k: cuenta(g & (p < 1 / (1 + n))) for k, g in grupos.items()} for n in range(1, 10)}
    bordes = [0, 0.1, 0.15, 0.2, 0.3, 0.45, 0.6, 1]
    tramo = pd.cut(p, bordes, right=False)
    calibracion = [[a, b, int(m.sum()), round(float(p[m].mean()), 4), round(float(yp[m].mean()), 4)]
                   for (a, b), m in ((c, tramo.cat.codes == i) for i, c in enumerate(zip(bordes, bordes[1:])))]
    coef = dict(zip(x.columns, tarjeta.coef_[0].round(4).tolist()))
    demo = {"base": round(float(tarjeta.intercept_[0]), 4),
            "factores": {k: {v: coef.get(f"{k}:{v}", 0) for v in op} for k, op in FACTORES.items()},
            "peso": {k: [round(float((f[k][aprende] == v).mean()), 4) for v in op] for k, op in FACTORES.items()},
            "totales": {k: cuenta(g) for k, g in grupos.items()}, "cortes": cortes,
            "calibracion": calibracion, "simple": cuenta(simple),
            "auc": [r["tarjeta"]["auc"], r["complejo"]["auc"]]}
    (AQUI.parent / "src" / "data" / "credito-demo.json").write_text(
        json.dumps(demo, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(sys.argv[1])
