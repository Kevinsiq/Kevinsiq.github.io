"""Tipos de clientes y productos que se compran juntos, con ventas reales (UCI Online Retail).

    pip install numpy pandas scikit-learn openpyxl
    python analisis.py "Online Retail.xlsx"

Todo se aprende con los primeros nueve meses y se comprueba con los tres siguientes.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import adjusted_rand_score, silhouette_score

CORTE = pd.Timestamp("2011-09-09")
DATOS = Path(__file__).parents[1] / "src/data"


def leer(ruta):
    d = pd.read_pickle(ruta) if ruta.endswith("pkl") else pd.read_excel(ruta)
    d["StockCode"] = d.StockCode.astype(str).str.upper()
    n = len(d)
    # Fuera anulaciones, cantidades o precios sin sentido y códigos que no son productos (envío, comisiones).
    d = d[~d.InvoiceNo.astype(str).str.startswith("C") & (d.Quantity > 0) & (d.UnitPrice > 0) & d.StockCode.str.match(r"^\d{5}")]
    d = d.drop_duplicates()
    d["valor"] = d.Quantity * d.UnitPrice
    return d, n


def rfm(d, hasta):
    g = d.groupby("CustomerID")
    return pd.DataFrame({"dias": (hasta - g.InvoiceDate.max()).dt.days, "compras": g.InvoiceNo.nunique(), "gasto": g.valor.sum()})


def clientes(d):
    c = d.dropna(subset=["CustomerID"])
    antes, despues = c[c.InvoiceDate < CORTE], c[c.InvoiceDate >= CORTE]
    t = rfm(antes, CORTE)
    X = np.log1p(t)
    X = ((X - X.mean()) / X.std()).to_numpy()
    sil = {k: round(float(silhouette_score(X, KMeans(k, n_init=10, random_state=0).fit_predict(X))), 3) for k in range(2, 8)}
    km = KMeans(4, n_init=20, random_state=0).fit(X)
    # Estabilidad: se repite con muestras al azar y se mira si los clientes caen en el mismo grupo.
    a = np.random.default_rng(0)
    est = [adjusted_rand_score(km.labels_, KMeans(4, n_init=5, random_state=i).fit(X[a.integers(0, len(X), len(X))]).predict(X)) for i in range(20)]
    t["g"] = km.labels_
    orden = t.groupby("g").gasto.median().sort_values(ascending=False).index.tolist()
    t["g"] = t.g.map({g: i for i, g in enumerate(orden)})
    fut = despues.groupby("CustomerID").valor.sum()
    t["futuro"] = fut.reindex(t.index).fillna(0)
    grupos = [dict(n=len(x), dias=int(x.dias.median()), compras=float(x.compras.median()), gasto=round(float(x.gasto.median())), parte=round(x.gasto.sum() / t.gasto.sum(), 3), vuelve=round(float((x.futuro > 0).mean()), 3), futuro=round(float(x.futuro.mean())), parte_futuro=round(x.futuro.sum() / t.futuro.sum(), 3)) for _, x in t.groupby("g")]
    m = t.sample(500, random_state=1)
    puntos = [[int(r.dias), int(r.compras), round(r.gasto), int(r.g)] for r in m.itertuples()]
    return dict(clientes=len(t), silueta=sil, estabilidad=round(float(np.mean(est)), 3), vuelve=round(float((t.futuro > 0).mean()), 3), grupos=grupos, puntos=puntos)


def canastas(d):
    prod = d.groupby("StockCode").Description.agg(lambda s: s.dropna().mode().iat[0]).str.strip()
    M = {}
    for k, x in (("antes", d[d.InvoiceDate < CORTE]), ("despues", d[d.InvoiceDate >= CORTE])):
        x = x[["InvoiceNo", "StockCode"]].drop_duplicates()
        M[k] = x[x.groupby("InvoiceNo").StockCode.transform("size").between(2, 60)]
    cods = M["antes"].StockCode.value_counts().loc[lambda s: s >= 200].index
    cods = [c for c in cods if (M["despues"].StockCode == c).sum() >= 50]

    def matriz(x):
        fac = {f: i for i, f in enumerate(x.InvoiceNo.unique())}
        pos = {c: i for i, c in enumerate(cods)}
        x = x[x.StockCode.isin(pos)]
        A = np.zeros((len(fac), len(cods)), np.float32)
        A[x.InvoiceNo.map(fac), x.StockCode.map(pos)] = 1
        return A

    A, B = matriz(M["antes"]), matriz(M["despues"])
    J, K = A.T @ A, B.T @ B
    pa, pb = np.diag(J) / len(A), np.diag(K) / len(B)
    lift = J / len(A) / np.outer(pa, pa)
    lift2 = K / len(B) / np.outer(pb, pb)
    iu = np.triu_indices(len(cods), 1)
    fuertes = (J[iu] >= 60) & (lift[iu] >= 3)
    siguen = lift2[iu][fuertes]
    conf = J / np.diag(J)[:, None]
    np.fill_diagonal(conf, 0)
    # Tres sugerencias por producto: por compañía o los más vendidos. ¿Cuántas veces acierta al menos una?
    puntaje = np.where(J >= 40, conf * np.log(np.maximum(lift, 1)), 0)
    np.fill_diagonal(puntaje, 0)
    top = np.argsort(-puntaje, 1)[:, :3]
    pop = np.argsort(-pa)
    exito = lambda s: sum(B[B[:, i] == 1][:, s[i]].max(1).sum() for i in range(len(cods))) / B.sum()
    ps = [[p for p in pop if p != i][:3] for i in range(len(cods))]
    aciertos = dict(compania=round(float(exito(top)), 3), vendidos=round(float(exito(np.array(ps))), 3))
    # En la web van los 40 con mejor compañía y suficientes ventas, sin repetir familias.
    lista = []
    for i in np.argsort(-puntaje.max(1)):
        if len(lista) == 24:
            break
        if any(set(top[i]) & {j} or set(top[j]) & {i} for j in lista):
            continue
        lista.append(int(i))
    fila = lambda i, j: dict(nombre=prod[cods[j]].capitalize(), junto=round(float(conf[i, j]), 3), solo=round(float(pa[j]), 3), veces=round(float(lift[i, j]), 1), despues=round(float(K[i, j] / K[i, i]), 3))
    productos = [dict(nombre=prod[cods[i]].capitalize(), facturas=int(J[i, i]), con=[fila(i, j) for j in top[i]], vendidos=[fila(i, j) for j in ps[i]]) for i in lista]
    return dict(facturas=[len(A), len(B)], productos_total=len(cods), pares=int(len(iu[0])), fuertes=int(fuertes.sum()), siguen=round(float((siguen >= 1.5).mean()), 3), aciertos=aciertos, productos=productos)


if __name__ == "__main__":
    d, filas = leer(sys.argv[1])
    r = dict(filas=filas, limpias=len(d))
    c, k = clientes(d), canastas(d)
    (DATOS / "clientes-demo.json").write_text(json.dumps({**r, **c}, ensure_ascii=False), encoding="utf-8")
    (DATOS / "canasta-demo.json").write_text(json.dumps({**r, **k}, ensure_ascii=False), encoding="utf-8")
    print(r, json.dumps({x: c[x] for x in c if x != "puntos"}, indent=1))
    print({x: k[x] for x in k if x != "productos"})
    for p in k["productos"]:
        print(p["nombre"], p["facturas"], [(q["nombre"], q["junto"], q["veces"], q["despues"]) for q in p["con"]])
