"""¿Mi cuestionario mide lo que creo? Fiabilidad (alfa y omega) y número de temas.

    python cuestionario.py             # crea el ejemplo inventado
    python cuestionario.py datos.csv   # tus respuestas: una persona por fila, una pregunta por columna, separadas por «;»
"""

import json
import sys
from pathlib import Path

import numpy as np
from scipy.stats import f as F

AQUI = Path(__file__).parent


def ejemplo(n=150, semilla=5):
    """Diez preguntas del 1 al 5 sobre dos temas (1-6 y 7-10). La 3 está redactada al revés y la 6 casi no mide nada."""
    azar = np.random.default_rng(semilla)
    temas = azar.multivariate_normal([0, 0], [[1, 0.25], [0.25, 1]], n)
    carga = np.array([0.8, 0.75, -0.7, 0.78, 0.72, 0.1, 0.8, 0.74, 0.77, 0.7])
    tema = np.array([0] * 6 + [1] * 4)
    x = temas[:, tema] * carga + azar.normal(size=(n, 10)) * np.sqrt(1 - carga**2)
    return np.digitize(x + azar.normal(0, 0.25, 10), [-1.4, -0.5, 0.4, 1.3]) + 1


def alfa(x):
    k = x.shape[1]
    return k / (k - 1) * (1 - x.var(0, ddof=1).sum() / x.sum(1).var(ddof=1))


def alfa_ic(x):
    """Intervalo de Feldt al 95 %."""
    n, k = x.shape
    a, g = alfa(x), (n - 1, (n - 1) * (k - 1))
    return 1 - (1 - a) * F.ppf(0.975, *g), 1 - (1 - a) * F.ppf(0.025, *g)


def omega(x):
    """Un solo factor por ejes principales, sobre las correlaciones."""
    r = np.corrcoef(x.T)
    h = 1 - 1 / np.diag(np.linalg.inv(r))
    for _ in range(500):
        m = r.copy()
        np.fill_diagonal(m, h)
        v, w = np.linalg.eigh(m)
        c = w[:, -1] * np.sqrt(max(v[-1], 0))
        if np.abs(c**2 - h).max() < 1e-8:
            break
        h = c**2
    s = abs(c.sum()) ** 2
    return s / (s + (1 - c**2).sum())


def temas(x, vueltas=200, semilla=1):
    """Análisis paralelo: cuántos valores propios superan a los de datos sin ninguna relación."""
    azar = np.random.default_rng(semilla)
    n, k = x.shape
    real = np.sort(np.linalg.eigvalsh(np.corrcoef(x.T)))[::-1]
    nada = np.array([np.sort(np.linalg.eigvalsh(np.corrcoef(azar.normal(size=(k, n)))))[::-1] for _ in range(vueltas)])
    pasa = real > np.percentile(nada, 95, 0)
    return max(1, int(k if pasa.all() else np.argmin(pasa)))


def repartir(x, k):
    """En qué tema cae cada pregunta: componentes principales con giro varimax."""
    v, w = np.linalg.eigh(np.corrcoef(x.T))
    c = w[:, ::-1][:, :k] * np.sqrt(v[::-1][:k])
    for _ in range(100):
        for a in range(k):
            for b in range(a + 1, k):
                u, z = c[:, a] ** 2 - c[:, b] ** 2, 2 * c[:, a] * c[:, b]
                g = np.arctan2(2 * (u @ z) - 2 * u.sum() * z.sum() / len(c), (u @ u - z @ z) - (u.sum() ** 2 - z.sum() ** 2) / len(c)) / 4
                c[:, [a, b]] = c[:, [a, b]] @ np.array([[np.cos(g), -np.sin(g)], [np.sin(g), np.cos(g)]])
    return np.abs(c).argmax(1)


def analizar(x):
    n = temas(x)
    total = x.sum(1)
    grupo = repartir(x, n) if n > 1 else np.zeros(x.shape[1], int)
    return {
        "alfa": alfa(x),
        "ic95": alfa_ic(x),
        "omega": omega(x),
        "temas": n,
        "tema": grupo.tolist(),
        "con_el_resto": [float(np.corrcoef(x[:, j], total - x[:, j])[0, 1]) for j in range(x.shape[1])],
        "alfa_sin": [alfa(np.delete(x, j, 1)) for j in range(x.shape[1])],
        "por_tema": [[int((grupo == g).sum()), alfa(x[:, grupo == g]) if (grupo == g).sum() > 1 else None, omega(x[:, grupo == g]) if (grupo == g).sum() > 2 else None] for g in range(n)],
    }


if __name__ == "__main__":
    propio = len(sys.argv) > 1
    x = np.loadtxt(sys.argv[1], delimiter=";") if propio else ejemplo()
    s = {"como_viene": analizar(x)}
    if not propio:
        y = x.copy()
        y[:, 2] = 6 - y[:, 2]
        s["corregido"] = analizar(y)
        s["corregido_sin_6"] = analizar(np.delete(y, 5, 1))
        (AQUI / "resultados.json").write_text(json.dumps(s, indent=1) + "\n", encoding="utf-8", newline="\n")
        (AQUI.parent / "src/data/cuestionario-demo.json").write_text(json.dumps(["".join(map(str, f)) for f in x]) + "\n", encoding="utf-8", newline="\n")
    for k, v in s.items():
        print(k, {a: np.round(np.array(b, float), 3).tolist() if a != "por_tema" else b for a, b in v.items()})
