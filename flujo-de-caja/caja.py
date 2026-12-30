"""¿Me alcanzará la caja? Las mismas reglas que src/lib/cash.ts, con NumPy.

    pip install numpy
    python caja.py
"""
import json

import numpy as np

EJEMPLO = dict(caja=4000, ventas=12000, variacion=0.25, costo=0.45, fijos=6000, tarde=0.4, meses=12)
ARRASTRE = 0.5  # Un mes malo suele venir seguido de otro.


def simular(caja, ventas, variacion, costo, fijos, tarde, meses, n=10000, semilla=1, arrastre=ARRASTRE, pendiente=None):
    a = np.random.default_rng(semilla)
    s = np.sqrt(np.log(1 + variacion**2))
    z = np.zeros((n, meses))
    e = a.normal(size=(n, meses))
    z[:, 0] = e[:, 0]
    for t in range(1, meses):
        z[:, t] = arrastre * z[:, t - 1] + np.sqrt(1 - arrastre**2) * e[:, t]
    v = ventas * np.exp(s * z - s * s / 2)
    # Lo que se cobra tarde entra un mes después. Al inicio está pendiente lo de un mes normal.
    pendiente = ventas * tarde if pendiente is None else pendiente
    previo = np.hstack([np.full((n, 1), pendiente), v[:, :-1] * tarde])
    saldo = caja + np.cumsum(v * (1 - tarde) + previo - v * costo - fijos, axis=1)
    return saldo


def riesgo(**k):
    return float((simular(**k).min(1) < 0).mean())


if __name__ == "__main__":
    s = simular(**EJEMPLO)
    print("riesgo", riesgo(**EJEMPLO), "sin arrastre", riesgo(**EJEMPLO, arrastre=0))
    print("p5, p50, p95 final", np.percentile(s[:, -1], [5, 50, 95]).round())
    print("reserva extra para 5 %", round(-np.percentile(s.min(1), 5)))
    for n, c in dict(cobrar=dict(tarde=0.2, pendiente=4800), fijos=dict(fijos=5400), ventas=dict(ventas=13200, pendiente=4800), costo=dict(costo=0.405)).items():
        print(n, riesgo(**{**EJEMPLO, **c}))
