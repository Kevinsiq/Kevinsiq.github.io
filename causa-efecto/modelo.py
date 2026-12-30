"""¿El impuesto de California de 1988 bajó el consumo de cigarrillos? Control sintético con datos públicos.

    python modelo.py tabaco.csv

Se arma una «California que no subió el impuesto»: la mezcla de otros estados que mejor copia
a California entre 1970 y 1988. Después de 1988, la distancia entre ambas es el efecto estimado.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.optimize import minimize

AQUI = Path(__file__).parent
MEDIDA = "Cigarette Consumption (Pack Sales Per Capita)"
AÑOS, CORTE = range(1970, 2001), 1988
# Los mismos estados que excluyen Abadie, Diamond y Hainmueller (2010): tuvieron su propio programa
# contra el tabaco o subieron mucho el impuesto en esos años, así que no sirven de comparación.
EXCLUIDOS = ["MA", "AZ", "OR", "FL", "AK", "HI", "MD", "MI", "NJ", "NY", "WA", "DC"]


def leer(ruta):
    d = pd.read_csv(ruta)
    d = d[(d["submeasuredesc"] == MEDIDA) & d["year"].isin(AÑOS)]
    nombres = d.drop_duplicates("locationabbr").set_index("locationabbr")["locationdesc"].to_dict()
    return d.pivot(index="year", columns="locationabbr", values="data_value"), nombres


def pesos(objetivo, otros):
    """Pesos ≥ 0 que suman 1 y reproducen lo mejor posible la serie antes del impuesto."""
    n = otros.shape[1]
    r = minimize(lambda w: ((objetivo - otros @ w) ** 2).mean(), np.full(n, 1 / n),
                 jac=lambda w: -2 * otros.T @ (objetivo - otros @ w) / len(objetivo),
                 bounds=[(0, 1)] * n, constraints={"type": "eq", "fun": lambda w: w.sum() - 1, "jac": lambda w: np.ones(n)},
                 method="SLSQP", options={"maxiter": 2000, "ftol": 1e-12})
    w = np.clip(r.x, 0, None)
    return w / w.sum()


def sintetico(y, estado, donantes, corte=CORTE):
    otros = [e for e in donantes if e != estado]
    antes = y.index <= corte
    w = pesos(y.loc[antes, estado].to_numpy(), y.loc[antes, otros].to_numpy())
    return pd.Series(y[otros].to_numpy() @ w, index=y.index), dict(zip(otros, w))


def razon(brecha, corte=CORTE):
    """Cuánto crece la distancia después del corte, frente a la que ya había antes."""
    b = brecha**2
    return float(np.sqrt(b[b.index > corte].mean() / b[b.index <= corte].mean()))


def main(ruta):
    y, nombres = leer(ruta)
    donantes = [e for e in y if e not in EXCLUIDOS + ["CA"]]
    antes, despues = y.index <= CORTE, y.index > CORTE
    s, w = sintetico(y, "CA", donantes)
    brecha = y["CA"] - s

    # Tres formas de responder la misma pregunta.
    promedio = y[donantes].mean(axis=1)
    antes_despues = y.loc[despues, "CA"].mean() - y.loc[antes, "CA"].mean()
    dif_en_dif = antes_despues - (promedio[despues].mean() - promedio[antes].mean())

    # Placebos: el mismo cálculo en los estados de comparación, sin una subida parecida. Si salen efectos igual de grandes, fue azar.
    placebos = {e: y[e] - sintetico(y, e, donantes)[0] for e in donantes}
    razones = {e: razon(b) for e, b in placebos.items()} | {"CA": razon(brecha)}
    puesto = sorted(razones.values(), reverse=True).index(razones["CA"]) + 1
    # Placebo en el tiempo: fingir que el impuesto fue en 1980 y mirar hasta 1988.
    falso, _ = sintetico(y.loc[:CORTE], "CA", donantes, corte=1980)
    falso = (y.loc[1981:CORTE, "CA"] - falso.loc[1981:]).mean()
    # ¿Depende de un solo estado? Se repite quitando cada uno de los que pesan.
    sin_uno = {e: float((y["CA"] - sintetico(y, "CA", [d for d in donantes if d != e])[0])[despues].mean())
               for e, p in w.items() if p > 0.01}

    r = {
        "estados_de_comparacion": len(donantes),
        "pesos": {nombres[e]: round(p, 3) for e, p in sorted(w.items(), key=lambda x: -x[1]) if p > 0.01},
        "error_antes": round(float(np.sqrt((brecha[antes] ** 2).mean())), 2),
        "efecto_promedio_1989_2000": round(float(brecha[despues].mean()), 1),
        "efecto_2000": round(float(brecha[2000]), 1),
        "antes_y_despues": round(float(antes_despues), 1),
        "diferencia_en_diferencias": round(float(dif_en_dif), 1),
        "razon_california": round(razones["CA"], 1), "puesto": puesto, "de": len(razones),
        "p_por_permutacion": round(puesto / len(razones), 3),
        "placebo_1980": round(float(falso), 1),
        "quitando_un_estado": [round(min(sin_uno.values()), 1), round(max(sin_uno.values()), 1)],
    }
    (AQUI / "resultados.json").write_text(json.dumps(r, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print(json.dumps(r, indent=1, ensure_ascii=False))
    print("mayores razones", sorted(((round(v, 1), k) for k, v in razones.items()), reverse=True)[:6])

    lista = lambda v: [round(float(x), 1) for x in v]  # noqa: E731
    demo = {"california": lista(y["CA"]), "sintetica": lista(s), "promedio": lista(promedio),
            "placebos": {nombres[e]: lista(b) for e, b in placebos.items()}, "resultados": r}
    (AQUI.parent / "src" / "data" / "tabaco-demo.json").write_text(
        json.dumps(demo, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(sys.argv[1])
