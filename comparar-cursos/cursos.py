"""¿Funcionó la nueva forma de enseñar? Tres maneras de comparar dos cursos.

    python cursos.py             # crea el ejemplo inventado y mide cuántas veces engaña cada manera
    python cursos.py datos.csv   # tus notas: grupo;antes;después (el primer grupo que aparece es la referencia)
"""

import csv
import json
import sys
from pathlib import Path

import numpy as np
from scipy.stats import t as T

AQUI = Path(__file__).parent
SEMILLA = 1


def comparar(x0, y0, x1, y1):
    """Diferencia y su intervalo al 95 % con la nota final, con el avance y a igual nota inicial (ANCOVA)."""

    def medias(a, b):  # Welch
        va, vb = a.var(ddof=1) / len(a), b.var(ddof=1) / len(b)
        g = (va + vb) ** 2 / (va**2 / (len(a) - 1) + vb**2 / (len(b) - 1))
        return b.mean() - a.mean(), T.ppf(0.975, g) * np.sqrt(va + vb)

    u = [(x - x.mean(), y - y.mean()) for x, y in ((x0, y0), (x1, y1))]
    sxx, sxy, syy = (sum(f(*p) for p in u) for f in (lambda x, y: x @ x, lambda x, y: x @ y, lambda x, y: y @ y))
    b, dx = sxy / sxx, x1.mean() - x0.mean()
    g = len(x0) + len(x1) - 3
    s2 = (syy - b * sxy) / g
    ajuste = (y1.mean() - y0.mean() - b * dx, T.ppf(0.975, g) * np.sqrt(s2 * (1 / len(x0) + 1 / len(x1) + dx**2 / sxx)))
    return {k: [float(d), float(d - e), float(d + e)] for k, (d, e) in {"final": medias(y0, y1), "avance": medias(y0 - x0, y1 - x1), "ajustada": ajuste}.items()}


def curso(azar, n, ventaja, efecto, fiable=0.8):
    """Notas sobre 10. Lo que cada estudiante sabe es estable; cada examen lo mide con algo de error."""
    sabe = azar.normal(ventaja, 1, n)
    ruido = np.sqrt(1 / fiable - 1)
    nota = lambda extra: np.clip(np.round(6 + 1.2 * (sabe + azar.normal(0, ruido, n)) + extra, 1), 0, 10)
    return nota(-0.6), nota(0.3 + efecto)


def dos_cursos(azar, como, n=30):
    """Nadie mejora por el método: cualquier diferencia que se «vea» es un engaño."""
    if como == "sorteo":
        return (*curso(azar, n, 0, 0), *curso(azar, n, 0, 0))
    if como == "ya_existian":  # uno ya era mejor desde el inicio
        return (*curso(azar, n, 0, 0), *curso(azar, n, 0.8, 0))
    x, y = curso(azar, 2 * n, 0, 0)  # el método nuevo se da a la mitad con peor nota inicial
    orden = np.argsort(x, kind="stable")
    return x[orden[n:]], y[orden[n:]], x[orden[:n]], y[orden[:n]]


def engaños(como, vueltas=4000):
    """Cuántas veces cada manera ve un efecto que no existe."""
    azar = np.random.default_rng(9)
    v = [comparar(*dos_cursos(azar, como)) for _ in range(vueltas)]
    return {k: round(float(np.mean([r[k][1] > 0 or r[k][2] < 0 for r in v])), 3) for k in v[0]}


if __name__ == "__main__":
    if len(sys.argv) > 1:
        g = {}
        for f in csv.reader(open(sys.argv[1], encoding="utf-8-sig"), delimiter=";"):
            try:
                g.setdefault(f[0], []).append([float(c.replace(",", ".")) for c in f[1:3]])
            except (ValueError, IndexError):
                continue
        (a, b), nombres = [np.array(v).T for v in g.values()], list(g)
        print(f"{nombres[1]} menos {nombres[0]}:", comparar(*a, *b))
        sys.exit()
    azar = np.random.default_rng(SEMILLA)
    a, b = curso(azar, 32, 0, 0), curso(azar, 30, 0.8, 0)
    s = {"ejemplo": comparar(*a, *b), "sin_efecto": {k: engaños(k) for k in ("sorteo", "ya_existian", "por_nota")}}
    print(json.dumps(s), "inicio", a[0].mean(), b[0].mean())
    (AQUI / "resultados.json").write_text(json.dumps(s, indent=1) + "\n", encoding="utf-8", newline="\n")
    datos = {"actual": np.array(a).T.tolist(), "nuevo": np.array(b).T.tolist(), "sin_efecto": s["sin_efecto"]}
    (AQUI.parent / "src/data/cursos-demo.json").write_text(json.dumps(datos) + "\n", encoding="utf-8", newline="\n")
