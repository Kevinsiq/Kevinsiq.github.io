"""¿Qué estudiantes podrían abandonar, y cuándo se puede saber?

    python modelo.py data.csv   # datos UCI 697

Se comparan dos momentos: el día de la matrícula y el final del primer semestre. También se mide una trampa:
usar si el estudiante está al día en los pagos, un dato sin fecha que puede ser consecuencia de haberse ido.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import cross_val_predict, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

AQUI = Path(__file__).parent
MATRICULA = ["Age at enrollment", "Admission grade", "Previous qualification (grade)", "Application order", "Daytime/evening attendance", "Displaced", "Course"]
SEMESTRE = [f"Curricular units 1st sem ({k})" for k in ("enrolled", "evaluations", "approved", "grade", "without evaluations")]
PAGOS = ["Tuition fees up to date", "Debtor"]
PERSONALES = ["Gender", "Marital Status", "Nacionality", "Mother's qualification", "Father's qualification", "Mother's occupation", "Father's occupation"]
CUPOS = list(range(5, 61, 5))


def simple(columnas):
    grupos = [c for c in columnas if c == "Course"]
    return make_pipeline(make_column_transformer((OneHotEncoder(handle_unknown="ignore"), grupos), remainder=StandardScaler()), LogisticRegression(C=0.5, max_iter=3000))


def arboles(_):
    return HistGradientBoostingClassifier(learning_rate=0.05, max_iter=150, max_leaf_nodes=12, min_samples_leaf=30, l2_regularization=1, random_state=0)


def avisar(p, cupo):
    """Los estudiantes con más riesgo, hasta llenar el cupo (en % del total)."""
    marca = np.zeros(len(p), bool)
    marca[np.argsort(-p, kind="stable")[: round(len(p) * cupo / 100)]] = True
    return marca


def intervalo(y, a, b=None, vueltas=1000):
    azar, v = np.random.default_rng(1), []
    for _ in range(vueltas):
        i = azar.integers(0, len(y), len(y))
        v.append(roc_auc_score(y[i], a[i]) - (roc_auc_score(y[i], b[i]) if b is not None else 0))
    return [round(float(x), 3) for x in np.percentile(v, [2.5, 97.5])]


if __name__ == "__main__":
    d = pd.read_csv(sys.argv[1], sep=None, engine="python", encoding="utf-8-sig")
    d.columns = d.columns.str.strip()
    y = (d["Target"] == "Dropout").astype(int)
    ent, pru = train_test_split(d.index, test_size=0.25, stratify=y, random_state=0)
    yp = y[pru].to_numpy()
    versiones = {"matricula": MATRICULA, "semestre": MATRICULA + SEMESTRE, "con_personales": MATRICULA + SEMESTRE + PERSONALES, "con_pagos": MATRICULA + SEMESTRE + PAGOS}
    salida = {"estudiantes": len(d), "prueba": len(pru), "abandona": round(float(yp.mean()), 3), "cupos": CUPOS, "versiones": {}}
    riesgo = {}
    for nombre, cols in versiones.items():
        # El tipo de modelo se elige solo con los datos de entrenamiento.
        cv = {k: roc_auc_score(y[ent], cross_val_predict(f(cols), d.loc[ent, cols], y[ent], cv=5, method="predict_proba")[:, 1]) for k, f in {"simple": simple, "arboles": arboles}.items()}
        elegido = "arboles" if cv["arboles"] > cv["simple"] + 0.01 else "simple"
        m = {"simple": simple, "arboles": arboles}[elegido](cols).fit(d.loc[ent, cols], y[ent])
        p = riesgo[nombre] = m.predict_proba(d.loc[pru, cols])[:, 1]
        avisos = [avisar(p, c) for c in CUPOS]
        salida["versiones"][nombre] = {
            "modelo": elegido,
            "auc": round(roc_auc_score(yp, p), 3),
            "ic95": intervalo(yp, p),
            "alcanza": [round(float(a[yp == 1].mean()), 3) for a in avisos],
            "acierta": [round(float(yp[a].mean()), 3) for a in avisos],
        }
        print(nombre, {k: round(v, 3) for k, v in cv.items()}, salida["versiones"][nombre])
        if nombre == "semestre":
            imp = permutation_importance(m, d.loc[pru, cols], yp, scoring="roc_auc", n_repeats=10, random_state=0).importances_mean
            salida["pesan"] = sorted([[c, round(float(v), 4)] for c, v in zip(cols, imp)], key=lambda t: -t[1])[:6]
    salida["ganancia_semestre"] = intervalo(yp, riesgo["semestre"], riesgo["matricula"])
    salida["ganancia_personales"] = intervalo(yp, riesgo["con_personales"], riesgo["semestre"])
    # ¿Avisa igual de bien para todos? Con cupo de 30 %.
    a = avisar(riesgo["semestre"], 30)
    salida["grupos"] = {}
    for nombre, col, v in [("mujeres", "Gender", 0), ("hombres", "Gender", 1), ("becados", "Scholarship holder", 1), ("sin_beca", "Scholarship holder", 0)]:
        g = (d.loc[pru, col] == v).to_numpy()
        salida["grupos"][nombre] = [int(g.sum()), round(float(a[g & (yp == 1)].mean()), 3), round(float(a[g & (yp == 0)].mean()), 3)]
    t = d.groupby("Tuition fees up to date")["Target"].apply(lambda s: round(float((s == "Dropout").mean()), 3))
    salida["pagos"] = {"atrasado": t[0], "al_dia": t[1]}
    print(salida["pesan"], salida["ganancia_semestre"], salida["ganancia_personales"], salida["grupos"], salida["pagos"])
    (AQUI / "resultados.json").write_text(json.dumps(salida, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    (AQUI.parent / "src/data/aviso-demo.json").write_text(json.dumps(salida, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
