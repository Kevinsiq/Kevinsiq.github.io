"""¿Qué canal trae ventas de verdad? Personas inventadas, para conocer la respuesta correcta.

    pip install numpy
    python canales.py    # escribe src/data/canales-demo.json

Cada persona tiene un interés previo en comprar. Los canales no llegan a todos por igual: el anuncio
con tu nombre lo ven sobre todo quienes ya te buscaban. Solo se crea venta si el canal cambia la decisión.
"""
import json
from pathlib import Path

import numpy as np

N = 200_000
CANALES = ("redes", "correo", "marca")
COSTO = dict(redes=9000, correo=1200, marca=6000)
EFECTO = dict(redes=0.016, correo=0.02, marca=0.004)  # Cuánto sube la probabilidad de comprar.


def personas(semilla=1, n=N):
    a = np.random.default_rng(semilla)
    interes = a.beta(0.6, 9, n)
    ve = dict(
        redes=a.random(n) < 0.30,
        correo=a.random(n) < 0.08 + 0.5 * interes,
        marca=a.random(n) < np.clip(4.5 * interes, 0, 0.9),
    )
    return interes, ve, a.random(n)


def compras(interes, ve, u, sin=None):
    return u < interes + sum(EFECTO[c] * ve[c] for c in CANALES if c != sin)


if __name__ == "__main__":
    i, ve, u = personas()
    y = compras(i, ve, u)
    real = {c: int(y.sum() - compras(i, ve, u, sin=c).sum()) for c in CANALES}
    # Reglas de reparto: el orden típico es redes, correo y, justo antes de comprar, el anuncio con tu nombre.
    V = np.column_stack([ve[c] for c in CANALES])
    toco = V.any(1) & y
    ultimo = 2 - V[:, ::-1].argmax(1)
    primero = V.argmax(1)
    reglas = dict(
        ultimo=[int((toco & (ultimo == k)).sum()) for k in range(3)],
        primero=[int((toco & (primero == k)).sum()) for k in range(3)],
        partes=[round(float((V[toco, k] / V[toco].sum(1)).sum())) for k in range(3)],
    )
    # Experimento: a la mitad de quienes verían el canal, elegidos al azar, no se les muestra.
    p = {c: [round(float(y[ve[c]].mean()), 5), round(float(compras(i, ve, u, sin=c)[ve[c]].mean()), 5)] for c in CANALES}
    cubre = {}
    for c in CANALES:
        ok = 0
        for s in range(300):
            a = np.random.default_rng(1000 + s)
            interes, v, w = personas(5000 + s, 40_000)
            m = v[c]
            con, sin_ = compras(interes, v, w)[m], compras(interes, v, w, sin=c)[m]
            g = a.random(m.sum()) < 0.5
            d = con[g].mean() - sin_[~g].mean()
            e = np.sqrt(con[g].var() / g.sum() + sin_[~g].var() / (~g).sum())
            ok += abs(d - EFECTO[c]) < 1.96 * e
        cubre[c] = round(ok / 300, 3)
    r = dict(personas=N, ventas=int(y.sum()), sin_contacto=int((y & ~V.any(1)).sum()), ve={c: int(ve[c].sum()) for c in CANALES}, real=real, reglas=reglas, tasas=p, costo=COSTO, cubre=cubre)
    print(json.dumps(r, indent=1))
    (Path(__file__).parents[1] / "src/data/canales-demo.json").write_text(json.dumps(r), encoding="utf-8")
