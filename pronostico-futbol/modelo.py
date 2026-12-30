"""Probabilidad de cada resultado en la liga inglesa y la española, con goles y nada más.

    python modelo.py carpeta_con_los_json

Cada equipo tiene un ataque y una defensa; jugar en casa suma. Los goles siguen una Poisson y los partidos
viejos pesan menos. La memoria se elige con 2023-24 y 2024-25; 2025-26 solo se usa para probar.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import poisson
from sklearn.linear_model import PoissonRegressor

AQUI = Path(__file__).parent
LIGAS = {"en.1": "Inglaterra", "es.1": "España"}
MEMORIAS = [180, 360, 720, 1440]  # días en que un partido pierde la mitad de su peso
FRENOS = [0.001, 0.003, 0.01]  # acerca a la media a los equipos con pocos partidos
MAX = 10


def leer(carpeta):
    filas = []
    for ruta in sorted(Path(carpeta).glob("*.json")):
        temporada, liga = ruta.name.split(".", 1)
        for m in json.loads(ruta.read_text(encoding="utf-8"))["matches"]:
            goles = m["score"]["ft"] if isinstance(m["score"], dict) else m["score"]
            filas.append([liga.removesuffix(".json"), temporada, m["date"], m["team1"], m["team2"], *goles])
    d = pd.DataFrame(filas, columns=["liga", "temporada", "fecha", "local", "visita", "gl", "gv"])
    return d.assign(fecha=pd.to_datetime(d["fecha"])).sort_values(["fecha", "local"]).reset_index(drop=True)


def ajustar(d, hasta, memoria, freno):
    """Ataque y defensa de cada equipo con lo jugado ANTES de `hasta`."""
    d = d[d["fecha"] < hasta]
    equipos = sorted(set(d["local"]) | set(d["visita"]))
    n, k = len(d), len(equipos)
    pos = {e: i for i, e in enumerate(equipos)}
    l, v = d["local"].map(pos).to_numpy(), d["visita"].map(pos).to_numpy()
    x = np.zeros((2 * n, 2 * k + 1))
    f = np.arange(n)
    x[f, l] = x[f, k + v] = x[f, 2 * k] = 1  # goles del local: su ataque, la defensa rival y la casa
    x[n + f, v] = x[n + f, k + l] = 1
    peso = 0.5 ** ((hasta - d["fecha"]).dt.days.to_numpy() / memoria)
    m = PoissonRegressor(alpha=freno, max_iter=500).fit(x, np.r_[d["gl"], d["gv"]], np.r_[peso, peso])
    return {"base": m.intercept_, "casa": m.coef_[-1], "ataque": dict(zip(equipos, m.coef_[:k])),
            "defensa": dict(zip(equipos, m.coef_[k:2 * k]))}


def goles_esperados(m, local, visita):
    a, d = m["ataque"], m["defensa"]
    # Un equipo sin historia empieza como los que menos rinden: suele ser un recién ascendido.
    fa, fd = np.quantile(list(a.values()), 0.2), np.quantile(list(d.values()), 0.8)
    return (np.exp(m["base"] + m["casa"] + a.get(local, fa) + d.get(visita, fd)),
            np.exp(m["base"] + a.get(visita, fa) + d.get(local, fd)))


def probabilidades(gl, gv):
    g = np.arange(MAX + 1)
    t = np.outer(poisson.pmf(g, gl), poisson.pmf(g, gv))
    t /= t.sum()
    return np.array([np.tril(t, -1).sum(), np.trace(t), np.triu(t, 1).sum()])


def predecir(d, temporadas, memoria, freno):
    """Reajusta cada semana y predice solo la semana siguiente."""
    p = pd.DataFrame(index=d.index, columns=["p1", "px", "p2"], dtype=float)
    for liga in LIGAS:
        dl = d[d["liga"] == liga]
        prueba = dl[dl["temporada"].isin(temporadas)]
        for lunes, semana in prueba.groupby(prueba["fecha"].dt.to_period("W").dt.start_time):
            m = ajustar(dl, lunes, memoria, freno)
            for i, r in semana.iterrows():
                p.loc[i] = probabilidades(*goles_esperados(m, r["local"], r["visita"]))
    return p.dropna()


def resultado(d):
    return np.select([d["gl"] > d["gv"], d["gl"] == d["gv"]], [0, 1], 2)


def medir(p, r):
    """Pérdida logarítmica (menos es mejor), aciertos y puntaje RPS por partido."""
    p, uno = np.asarray(p), np.eye(3)[r]
    rps = ((p.cumsum(1) - uno.cumsum(1))[:, :2] ** 2).sum(1) / 2
    return -np.log(p[np.arange(len(r)), r]), p.argmax(1) == r, rps


def main(carpeta):
    d = leer(carpeta)
    assert len(d) == 12 * 380 and not d.duplicated(["liga", "temporada", "local", "visita"]).any()
    ajuste = {}
    for memoria in MEMORIAS:
        for freno in FRENOS:
            p = predecir(d, ["2023-24", "2024-25"], memoria, freno)
            ajuste[memoria, freno] = medir(p, resultado(d.loc[p.index]))[0].mean()
    memoria, freno = min(ajuste, key=ajuste.get)

    p = predecir(d, ["2025-26"], memoria, freno)
    real = resultado(d.loc[p.index])
    previo = d[d["temporada"] < "2025-26"]
    base = np.array([[(resultado(previo[previo["liga"] == g]) == k).mean() for k in range(3)] for g in d.loc[p.index, "liga"]])
    (ll, ok, rps), (ll0, ok0, rps0) = medir(p, real), medir(base, real)
    azar = np.random.default_rng(2026)
    difs = [(ll0 - ll)[azar.integers(0, len(ll), len(ll))].mean() for _ in range(2000)]
    # ¿Se cumplen las probabilidades? Se juntan las tres de cada partido.
    todas, paso = p.to_numpy().ravel(), np.eye(3)[real].ravel()
    bordes = [0, 0.15, 0.25, 0.35, 0.5, 0.65, 1]
    cal = [[a, b, int(m.sum()), round(float(todas[m].mean()), 3), round(float(paso[m].mean()), 3)]
           for a, b in zip(bordes, bordes[1:]) if (m := (todas >= a) & (todas < b)).any()]
    r = {"memoria_dias": memoria, "freno": freno, "partidos_de_prueba": len(p),
         "modelo": {"log": round(ll.mean(), 4), "aciertos": round(ok.mean(), 3), "rps": round(rps.mean(), 4)},
         "frecuencias": {"log": round(ll0.mean(), 4), "aciertos": round(ok0.mean(), 3), "rps": round(rps0.mean(), 4)},
         "mejora_log_ic95": [round(float(q), 4) for q in np.percentile(difs, [2.5, 97.5])],
         "por_liga": {n: round(float(ok[(d.loc[p.index, "liga"] == g).to_numpy()].mean()), 3) for g, n in LIGAS.items()},
         "empates": {"modelo": round(float(p["px"].mean()), 3), "real": round(float((real == 1).mean()), 3)},
         "calibracion": cal}
    (AQUI / "resultados.json").write_text(json.dumps(r, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print(json.dumps(r, ensure_ascii=False, indent=1))
    print({str(k): round(v, 4) for k, v in ajuste.items()})

    # Para el demo: la fuerza de cada equipo de 2025-26 al terminar la temporada.
    ligas = {}
    for g in LIGAS:
        dl = d[d["liga"] == g]
        m = ajustar(dl, dl["fecha"].max() + pd.Timedelta(days=1), memoria, freno)
        ultimos = sorted(set(dl.loc[dl["temporada"] == "2025-26", "local"]))
        ligas[g] = {"base": round(m["base"], 4), "casa": round(m["casa"], 4),
                    "equipos": {e: [round(m["ataque"][e], 4), round(m["defensa"][e], 4)] for e in ultimos}}
        fuerza = sorted(ultimos, key=lambda e: m["defensa"][e] - m["ataque"][e])
        print(g, fuerza[:4], fuerza[-3:], round(np.exp(m["casa"]), 3))
    (AQUI.parent / "src" / "data" / "futbol-demo.json").write_text(
        json.dumps({"ligas": ligas, "resultados": r}, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(sys.argv[1])
