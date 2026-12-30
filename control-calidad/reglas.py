"""Control de calidad interno en un laboratorio clínico: reglas de Westgard con dos controles por día.

    python reglas.py             # crea el ejemplo sintético y mide las reglas con días simulados
    python reglas.py datos.csv   # revisa tu archivo: día;nivel 1;nivel 2 (media y DE de los primeros 20 días)

Cada resultado se expresa en desviaciones estándar (DE) desde la media del control. Luego se pregunta
qué tan raro es, solo y junto con los anteriores.
"""

import csv
import json
import sys
from pathlib import Path

import numpy as np

AQUI = Path(__file__).parent
# Ejemplo inventado: glucosa en mg/dL. (media, DE) de cada control.
NIVELES = [(95.0, 2.5), (250.0, 6.0)]
DIAS, ERROR_SUELTO, INICIO_DERIVA, DERIVA = 30, 9, 20, 1.6
RECHAZAN = ["1-3s", "2-2s", "R-4s", "4-1s", "10x"]


def ultimos(condicion, n):
    """Verdadero si la condición se cumple hoy y en los n - 1 días anteriores. Eje 1 = días."""
    fin = np.zeros_like(condicion)
    if condicion.shape[1] >= n:
        fin[:, n - 1 :] = np.lib.stride_tricks.sliding_window_view(condicion, n, axis=1).all(-1)
    return fin


def reglas(z):
    """z: (series, días, niveles) en DE. Devuelve qué reglas se rompen cada día."""
    dos = z.shape[2] == 2

    def seguidas(corte, n):
        r = np.zeros(z.shape[:2], bool)
        for lado in (z > corte, z < -corte):
            for k in range(z.shape[2]):  # el mismo control, n días seguidos
                r |= ultimos(lado[:, :, k], n)
            if dos:  # los dos controles, la mitad de días
                r |= ultimos(lado.all(2), n // 2)
        return r

    return {
        "1-2s": (np.abs(z) > 2).any(2),
        "1-3s": (np.abs(z) > 3).any(2),
        "2-2s": seguidas(2, 2),
        "R-4s": (z > 2).any(2) & (z < -2).any(2),
        "4-1s": seguidas(1, 4),
        "10x": seguidas(0, 10),
    }


def ejemplo(semilla=11):
    azar = np.random.default_rng(semilla)
    z = azar.normal(size=(DIAS, 2))
    z[ERROR_SUELTO - 1, 0] = 3.6
    z[INICIO_DERIVA - 1 :] += DERIVA
    m, s = np.array(NIVELES).T
    return np.round(m + z * s, 1)


def simular(series=40_000, antes=10, despues=20, semilla=2026):
    """Falsas alarmas en un equipo estable y días que tarda en verse un corrimiento constante."""
    azar = np.random.default_rng(semilla)
    salida = {}
    for corrimiento in (0, 1, 1.5, 2, 3):
        z = azar.normal(size=(series, antes + despues, 2))
        z[:, antes:] += corrimiento
        r = reglas(z)
        opciones = {"solo_2de": r["1-2s"], "solo_3de": r["1-3s"], "juntas": np.any([r[k] for k in RECHAZAN], 0)}
        for nombre, alarma in opciones.items():
            alarma = alarma[:, antes:]
            fila = salida.setdefault(nombre, {})
            if corrimiento == 0:
                fila["falsas"] = round(float(alarma.mean()), 4)
            else:
                visto = np.maximum.accumulate(alarma, 1).mean(0)
                fila[str(corrimiento)] = [round(float(v), 3) for v in visto]
    return salida


def leer(ruta):
    filas = [f for f in csv.reader(open(ruta, encoding="utf-8-sig"), delimiter=";") if f]
    datos = []
    for f in filas:
        try:
            datos.append([float(c.replace(",", ".")) for c in f[1:3]])
        except ValueError:
            continue  # encabezado
    return np.array(datos)


def revisar(x, medias, desvios):
    r = reglas(((x - medias) / desvios)[None])
    return [[k for k in r if r[k][0, d]] for d in range(len(x))]


if __name__ == "__main__":
    if len(sys.argv) > 1:
        x = leer(sys.argv[1])
        for dia, rotas in enumerate(revisar(x, x[:20].mean(0), x[:20].std(0, ddof=1)), 1):
            if rotas:
                print(dia, "RECHAZAR" if set(rotas) & set(RECHAZAN) else "aviso", ", ".join(rotas))
        sys.exit()
    x = ejemplo()
    m, s = np.array(NIVELES).T
    rotas = revisar(x, m, s)
    datos = {"niveles": NIVELES, "ejemplo": x.tolist(), "reglas": rotas, "simulacion": simular()}
    (AQUI / "resultados.json").write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (AQUI.parent / "src/data/control-demo.json").write_text(json.dumps(datos, ensure_ascii=False) + "\n", encoding="utf-8")
    for d, r in enumerate(rotas, 1):
        if r:
            print(d, x[d - 1], r)
    for k, v in datos["simulacion"].items():
        print(k, "falsas", v["falsas"], {c: (v[c][0], v[c][4], v[c][9]) for c in v if c != "falsas"})
