"""Baja y limpia los reportes del aeropuerto de Quito (NOAA, estación 84072599999).

    python datos.py     baja los años que falten en datos/ y muestra cuántos días sirven
"""
from pathlib import Path
from urllib.request import urlretrieve

import pandas as pd

AQUI = Path(__file__).parent
CARPETA = AQUI / "datos"
ESTACION = "84072599999"
URL = (
    "https://www.ncei.noaa.gov/access/services/data/v1?dataset=global-hourly&stations=" + ESTACION
    + "&startDate={0}-01-01T00:00:00&endDate={0}-12-31T23:59:59&dataTypes=TMP,DEW,MW1,AW1&format=csv"
)
ANIOS = range(2013, 2026)
HORAS_MINIMAS = 20  # de 24
CENTRALES = range(10, 17)  # Aquí cae casi siempre la máxima; se permite que falte una hora.
MINIMO, MAXIMO = -5, 35  # Fuera de esto es un error de registro.


def bajar():
    CARPETA.mkdir(exist_ok=True)
    for a in ANIOS:
        if not (CARPETA / f"{a}.csv").exists():
            urlretrieve(URL.format(a), CARPETA / f"{a}.csv")


def grados(s):
    """«+0140,1» son 14,0 grados con calidad 1. Vacío, 9999 o calidad 3 y 7 (erróneo) no sirven."""
    p = s.str.split(",", expand=True)
    v = pd.to_numeric(p[0], errors="coerce") / 10
    return v.where(v.between(MINIMO, MAXIMO) & ~p[1].isin(["3", "7"]))


def reportes():
    """Un renglón por reporte, con la hora de Ecuador."""
    d = pd.concat(pd.read_csv(p, dtype=str) for p in sorted(CARPETA.glob("20*.csv")))
    r = pd.DataFrame({"hora": pd.to_datetime(d.DATE) - pd.Timedelta(hours=5), "temp": grados(d.TMP), "rocio": grados(d.DEW)})
    return r.dropna(subset=["temp"]).drop_duplicates().sort_values("hora", ignore_index=True)


def dias(r):
    """Un renglón por fecha: la máxima, o vacío si el día no está completo."""
    r = r.assign(fecha=r.hora.dt.normalize(), h=r.hora.dt.hour)
    g = r.groupby("fecha")
    d = pd.DataFrame({
        "maxima": g.temp.max(),
        "horas": g.h.nunique(),
        "centrales": r[r.h.isin(CENTRALES)].groupby("fecha").h.nunique(),
    })
    d = d.reindex(pd.date_range(d.index.min(), d.index.max(), name="fecha"))
    d[["horas", "centrales"]] = d[["horas", "centrales"]].fillna(0).astype(int)
    sirve = (d.horas >= HORAS_MINIMAS) & (d.centrales >= len(CENTRALES) - 1)
    d["maxima"] = d.maxima.where(sirve)
    return d


if __name__ == "__main__":
    bajar()
    r = reportes()
    d = dias(r)
    print(f"{len(r)} reportes, de {r.hora.min():%Y-%m-%d} a {r.hora.max():%Y-%m-%d}")
    print(f"{d.maxima.notna().sum()} días completos de {len(d)}")
    print("máxima: media", round(d.maxima.mean(), 2), "de", d.maxima.min(), "a", d.maxima.max())
    m = r.assign(fecha=r.hora.dt.normalize())
    m = m[m.fecha.isin(d.index[d.maxima.notna()])]
    tope = m.groupby("fecha").temp.transform("max")
    antes = m[m.hora.dt.hour < 18].groupby("fecha").temp.max()
    print("la máxima ya se conoce a las 18:00 en el", round(100 * (antes == tope.groupby(m.fecha).first()).mean(), 2), "% de los días")
    print(m[m.temp == tope].groupby("fecha").hora.first().dt.hour.value_counts().sort_index().to_dict())
