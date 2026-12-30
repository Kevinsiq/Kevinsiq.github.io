"""¿Mi modelo sigue sirviendo? Dos alarmas frente a cuatro situaciones. Datos inventados.

    pip install numpy
    python vigilar.py       # escribe src/data/vigilar-demo.json

El modelo pronostica cuántos helados se venden con la temperatura y el precio. Las mismas
reglas están en src/lib/monitor.ts.
"""
import json
from pathlib import Path

import numpy as np

DIAS, CAMBIO, VENTANA = 180, 60, 14
CASOS = ("nada", "clientes", "clima", "sensor")


def dias(a, n, k, caso):
    """temperatura medida, precio y ventas reales. `clientes`: la relación cambia; `clima`: hace más calor; `sensor`: mide mal."""
    t = np.arange(k)
    f = np.clip((t - CAMBIO) / 30, 0, 1)
    temp = a.normal(24, 3, (n, k)) + (4 * f if caso == "clima" else 0)
    precio = a.normal(1.5, 0.1, (n, k))
    base = 20 + 6 * temp - 40 * precio
    if caso == "clientes":
        base = base * (1 - 0.18 * f)
    ventas = base + a.normal(0, 10, (n, k))
    medida = temp - (5 * (t >= CAMBIO) if caso == "sensor" else 0)
    return medida, precio, ventas


def media_movil(x):
    c = np.cumsum(np.pad(x, ((0, 0), (1, 0))), 1)
    r = np.full(x.shape, np.nan)
    r[:, VENTANA - 1:] = (c[:, VENTANA:] - c[:, :-VENTANA]) / VENTANA
    return r


def primera(alarma):
    hay = alarma.any(1)
    return np.where(hay, alarma.argmax(1), -1)


if __name__ == "__main__":
    a = np.random.default_rng(1)
    m, p, v = dias(a, 1, 365, "nada")
    X = np.column_stack([np.ones(365), m[0], p[0]])
    b = np.linalg.lstsq(X, v[0], rcond=None)[0]
    ref = dict(temp=[m.mean(), m.std()], precio=[p.mean(), p.std()], error=float(np.abs(v[0] - X @ b).mean()))
    señales = lambda m, p, v: (media_movil(np.abs(v - (b[0] + b[1] * m + b[2] * p))) / ref["error"], np.maximum(abs(media_movil((m - ref["temp"][0]) / ref["temp"][1])), abs(media_movil((p - ref["precio"][0]) / ref["precio"][1]))) * np.sqrt(VENTANA))
    # Límites para tres sensibilidades: cuántas veces suena en 180 días tranquilos.
    N = 4000
    e, d = señales(*dias(a, N, DIAS, "nada"))
    limites = {k: [round(float(np.quantile(np.nanmax(x, 1), 1 - q)), 3) for x in (e, d)] for k, q in (("poca", 0.02), ("media", 0.10), ("mucha", 0.40))}
    tabla = {}
    for caso in CASOS:
        e, d = señales(*dias(a, N, DIAS, caso))
        tabla[caso] = {}
        for k, (le, ld) in limites.items():
            fila = {}
            for nombre, x, l in (("error", e, le), ("datos", d, ld)):
                q = primera(np.nan_to_num(x) > l)
                tras = q >= CAMBIO if caso != "nada" else q >= 0
                fila[nombre] = dict(suena=round(float(tras.mean()), 3), dias=int(np.median(q[tras] - (0 if caso == "nada" else CAMBIO))) if tras.any() else None)
            tabla[caso][k] = fila
    salida = dict(modelo=[round(float(x), 4) for x in b], ref={k: [round(float(q), 4) for q in np.atleast_1d(x)] for k, x in ref.items()}, limites=limites, tabla=tabla, subida={c: round(float(np.nanmean(señales(*dias(a, 500, DIAS, c))[0][:, 120:])), 2) for c in CASOS})
    print(json.dumps(salida, indent=1))
    (Path(__file__).parents[1] / "src/data/vigilar-demo.json").write_text(json.dumps(salida), encoding="utf-8")
