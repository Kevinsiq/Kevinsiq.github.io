"""¿Qué opinan mis clientes? Tono y tema de comentarios en español.

    pip install numpy pandas scikit-learn
    python modelo.py ES-data-v2.txt AR-data-v1.txt

Datos: opiniones de ropa de España y Argentina, de alttal en Hugging Face (CC BY 2.0).
El tono sale de una regresión logística; el tema, de palabras clave.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split

DUDA = (0.3, 0.7)  # Entre estos valores el modelo no decide: «mixta».


def plano(t):
    t = unicodedata.normalize("NFD", t.lower())
    return "".join(c for c in t if not unicodedata.combining(c))


def leer(ruta):
    f = [x.split(";", 2) for x in Path(ruta).read_text(encoding="utf-8").splitlines()[1:]]
    d = pd.DataFrame([x for x in f if len(x) == 3], columns=["id", "y", "t"])
    # Sin repetidas: si la misma opinión cae en los dos lados, la prueba sale mejor de lo que es.
    d["k"] = d.t.map(lambda t: re.sub(r"\W+", " ", plano(t)).strip())
    return d[d.k != ""].drop_duplicates("k")


def entrenar(d, maximo=3000):
    v = TfidfVectorizer(preprocessor=plano, ngram_range=(1, 2), min_df=3, max_features=maximo, sublinear_tf=True, token_pattern=r"[a-z0-9]+")
    X = v.fit_transform(d.t)
    return v, LogisticRegression(C=5, class_weight="balanced", max_iter=3000).fit(X, d.y == "NEG")


def malo(vm, t):
    return vm[1].predict_proba(vm[0].transform(t))[:, 1]


def medir(y, q):
    neg, pos = y == "NEG", y == "POS"
    s = neg | pos
    decide = s & ((q < DUDA[0]) | (q > DUDA[1]))
    return dict(n=int(s.sum()), auc=round(float(roc_auc_score(neg[s], q[s])), 3), acierta=round(float(((q > 0.5) == neg)[s].mean()), 3), decide=round(float(decide.sum() / s.sum()), 3), acierta_decide=round(float(((q > 0.5) == neg)[decide].mean()), 3))


if __name__ == "__main__":
    D = {p: leer(r) for p, r in zip(("es", "ar"), sys.argv[1:])}
    comunes = set(D["es"].k) & set(D["ar"].k)
    D["ar"] = D["ar"][~D["ar"].k.isin(comunes)]
    S = {p: train_test_split(d, test_size=0.25, random_state=0, stratify=d.y) for p, d in D.items()}
    dos = lambda d: d[d.y != "NEU"]
    juntos = pd.concat([dos(S["es"][0]), dos(S["ar"][0])])
    vm = entrenar(juntos)
    r = {}
    for nombre, m in (("juntos", vm), ("es", entrenar(dos(S["es"][0]))), ("ar", entrenar(dos(S["ar"][0])))):
        for p in ("es", "ar"):
            t = S[p][1]
            r[f"{nombre}_{p}"] = medir(t.y.to_numpy(), malo(m, t.t))
    prueba = pd.concat([S["es"][1], S["ar"][1]])
    q = malo(vm, prueba.t)
    r["total"] = medir(prueba.y.to_numpy(), q)
    neu = q[prueba.y == "NEU"]
    r["neutras"] = dict(n=len(neu), mixta=round(float(((neu >= DUDA[0]) & (neu <= DUDA[1])).mean()), 3), mala=round(float((neu > DUDA[1]).mean()), 3))
    corto = prueba.t.str.split().str.len().to_numpy() <= 5
    r["cortas"] = medir(prueba.y.to_numpy()[corto], q[corto])
    v, m = vm
    w = m.coef_[0]
    nombres = v.get_feature_names_out()
    r["palabras"] = dict(malas=[nombres[i] for i in np.argsort(-w)[:12]], buenas=[nombres[i] for i in np.argsort(w)[:12]])
    r["opiniones"] = {p: int(len(d)) for p, d in D.items()}
    print(json.dumps(r, ensure_ascii=False, indent=1))
    datos = Path(__file__).parents[1] / "src/data"
    (datos / "opiniones-demo.json").write_text(json.dumps(r, ensure_ascii=False), encoding="utf-8")
    # Cada término guarda dos números: su rareza (idf) y su peso.
    red = {n: [round(float(a), 2), round(float(b), 2)] for n, a, b in zip(nombres, v.idf_, w)}
    (datos / "opiniones-modelo.json").write_text(json.dumps(dict(base=round(float(m.intercept_[0]), 3), t=red), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (Path(sys.argv[1]).parent / "prueba.json").write_text(json.dumps(dict(t=prueba.t.tolist(), q=q.tolist()), ensure_ascii=False), encoding="utf-8")
