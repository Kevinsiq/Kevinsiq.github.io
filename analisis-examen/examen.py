"""¿Mi examen está bien hecho? Análisis de cada pregunta.

    python examen.py             # crea el ejemplo inventado
    python examen.py datos.csv   # tu examen: primera fila «clave;C;A;…», luego nombre;respuestas
"""

import csv
import json
import sys
from pathlib import Path

import numpy as np

AQUI = Path(__file__).parent


def ejemplo(n=48, semilla=8):
    """12 preguntas con problemas a propósito: la 4 tiene mal la clave, la 7 es demasiado fácil y la 10 no separa."""
    azar = np.random.default_rng(semilla)
    sabe = azar.normal(size=n)
    dificultad = np.array([-1.0, -0.5, 0.2, -0.2, 0.6, -0.8, -4.2, 0.0, 1.0, 0.9, -0.3, 0.4])
    separa = np.array([1.6, 1.8, 1.7, 2.2, 1.5, 1.6, 1.0, 2.0, 1.7, 0.0, 1.8, 1.6])
    verdadera = [str(c) for c in azar.choice(list("ABCD"), 12)]
    p = 1 / (1 + np.exp(-separa * (sabe[:, None] - dificultad)))
    filas = []
    for i in range(n):
        filas.append([c if azar.random() < p[i, j] else str(azar.choice([o for o in "ABCD" if o != c])) for j, c in enumerate(verdadera)])
    clave = verdadera.copy()
    clave[3] = "ABCD"[("ABCD".index(clave[3]) + 1) % 4]
    return clave, filas


def r(a, b):
    return float(np.corrcoef(a, b)[0, 1]) if a.std() > 0 and b.std() > 0 else None


def analizar(clave, filas):
    x = np.array([[c == k for c, k in zip(f, clave)] for f in filas], float)
    total, k = x.sum(1), x.shape[1]
    kr20 = k / (k - 1) * (1 - x.var(0, ddof=1).sum() / total.var(ddof=1))
    preguntas = []
    for j in range(k):
        resto = total - x[:, j]
        opciones = {o: r(np.array([f[j] == o for f in filas], float), resto) for o in sorted({f[j] for f in filas}) if o != clave[j]}
        preguntas.append({"acierta": float(x[:, j].mean()), "separa": r(x[:, j], resto), "otras": opciones})
    return {"fiabilidad": float(kr20), "media": float(total.mean()), "error": float(total.std(ddof=1) * np.sqrt(1 - kr20)), "preguntas": preguntas}


if __name__ == "__main__":
    if len(sys.argv) > 1:
        filas = [f for f in csv.reader(open(sys.argv[1], encoding="utf-8-sig"), delimiter=";") if f]
        print(json.dumps(analizar(filas[0][1:], [f[1:] for f in filas[1:]]), indent=1, ensure_ascii=False))
        sys.exit()
    clave, filas = ejemplo()
    s = analizar(clave, filas)
    (AQUI / "resultados.json").write_text(json.dumps(s, indent=1, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    (AQUI.parent / "src/data/examen-demo.json").write_text(json.dumps({"clave": clave, "filas": ["".join(f) for f in filas]}) + "\n", encoding="utf-8", newline="\n")
    print({k: round(v, 3) for k, v in s.items() if k != "preguntas"})
    for j, q in enumerate(s["preguntas"], 1):
        print(j, clave[j - 1], round(q["acierta"], 2), q["separa"] and round(q["separa"], 2), {o: v and round(v, 2) for o, v in q["otras"].items()})
