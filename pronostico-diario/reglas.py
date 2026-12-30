"""Las dos reglas simples que cualquier modelo tiene que vencer, medidas en dos años distintos.

    python reglas.py     escribe reglas.json
"""
import json

import numpy as np
import pandas as pd

from datos import AQUI, dias, reportes

# El modelo se elige con el primer año. El segundo se mira una sola vez, al final.
ELEGIR = ("2023-08-25", "2024-08-24")
PROBAR = ("2024-08-25", "2025-08-24")
VENTANA = 15  # días alrededor de la fecha


def igual_que_hoy(y):
    return y.shift(1)


def lo_normal(y):
    """Media de las fechas cercanas en años anteriores. Nunca mira el año en curso."""
    base = y.dropna()
    dia, anio = base.index.day_of_year.to_numpy(), base.index.year.to_numpy()
    v = base.to_numpy()
    sale = []
    for f in y.index:
        lejos = np.abs(dia - f.day_of_year)
        cerca = np.minimum(lejos, 365 - lejos) <= VENTANA
        usa = cerca & (anio < f.year) & (base.index < f - pd.Timedelta(days=VENTANA))
        sale.append(v[usa].mean() if usa.sum() >= 30 else np.nan)
    return pd.Series(sale, index=y.index)


def medir(y, p, desde, hasta):
    e = (p - y).loc[desde:hasta].dropna()
    entero = (p.round() - y).loc[desde:hasta].dropna()  # lo que vería la gente: grados sin decimales
    return {
        "dias": len(e),
        "error_medio": round(float(e.abs().mean()), 3),
        "a_un_grado": round(float((entero.abs() <= 1).mean()), 3),
        "a_dos_grados": round(float((entero.abs() <= 2).mean()), 3),
        "sesgo": round(float(e.mean()), 3),
    }


def diferencia(y, a, b, desde, hasta, bloque=14, veces=2000):
    """Error de a menos error de b, con intervalo del 95 %. Remuestrea por bloques: los días seguidos se parecen."""
    d = ((a - y).abs() - (b - y).abs()).loc[desde:hasta].dropna().to_numpy()
    r = np.random.default_rng(7)
    ini = r.integers(0, len(d) - bloque + 1, (veces, int(np.ceil(len(d) / bloque))))
    m = d[(ini[..., None] + np.arange(bloque)).reshape(veces, -1)[:, : len(d)]].mean(1)
    return [round(float(x), 3) for x in (d.mean(), *np.percentile(m, [2.5, 97.5]))]


if __name__ == "__main__":
    y = dias(reportes()).maxima
    hoy, normal = igual_que_hoy(y), lo_normal(y)
    ambos = hoy.notna() & normal.notna()  # las dos reglas se comparan en los mismos días
    hoy, normal = hoy.where(ambos), normal.where(ambos)
    sale = {}
    for nombre, periodo in (("elegir", ELEGIR), ("probar", PROBAR)):
        sale[nombre] = {
            "periodo": periodo,
            "igual_que_hoy": medir(y, hoy, *periodo),
            "lo_normal": medir(y, normal, *periodo),
            "hoy_menos_normal": diferencia(y, hoy, normal, *periodo),
        }
    (AQUI / "reglas.json").write_text(json.dumps(sale, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(sale, indent=1, ensure_ascii=False))
