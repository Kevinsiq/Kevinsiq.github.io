"""Simula varias tardes, con sus accidentes. No usa internet ni toca los pronósticos publicados.

    python pruebas_diario.py
"""
import json
import tempfile
from datetime import datetime, timedelta
from pathlib import Path

import pandas as pd

from diario import MODELO, QUITO, NoSePuede, aplicar, correr, leer


def reporte(hora, temp, rocio=10):
    return {"obsTime": int(hora.timestamp()), "temp": temp, "dewp": rocio}


def noaa(ahora, quitar=lambda h: False, temp=lambda h: 22 - abs(h.hour - 13) * 0.75):
    """30 días de reportes por hora. Los días pares llegan a 22 y los impares a 24."""
    fin = ahora.replace(minute=0)
    horas = [fin - timedelta(hours=k) for k in range(30 * 24)]
    return [reporte(h, temp(h) + 2 * (h.toordinal() % 2)) for h in horas if not quitar(h)]


def tarde(dia, hora=18, minuto=17):
    return datetime(2027, 1, dia, hora, minuto, tzinfo=QUITO)


def ver(c):
    return json.loads((Path(c) / "pronosticos.json").read_text(encoding="utf-8"))


def sin_red(_):
    raise NoSePuede("NOAA no respondió")


with tempfile.TemporaryDirectory() as c:
    # Primer día: publica un solo pronóstico, para mañana, y todavía no lo califica.
    mensaje, mal = correr(c, tarde(10), traer=noaa)
    d = ver(c)["dias"]
    assert not mal and [p["fecha"] for p in d] == ["2027-01-11"] and d[0]["real"] is None
    assert d[0]["bajo"] < d[0]["pronostico"] < d[0]["alto"]

    # Segundo intento el mismo día: no cambia ni una letra.
    antes = (Path(c) / "pronosticos.json").read_bytes()
    correr(c, tarde(10, 20, 47), ultimo=True, traer=noaa)
    assert (Path(c) / "pronosticos.json").read_bytes() == antes

    # Si GitHub se atrasa hasta la madrugada, no pronostica con un día que apenas empieza.
    correr(c, tarde(11, 1, 5), ultimo=True, traer=noaa)
    assert (Path(c) / "pronosticos.json").read_bytes() == antes

    # Al día siguiente todavía no se califica; al otro sí.
    correr(c, tarde(11), traer=noaa)
    assert ver(c)["dias"][0]["real"] is None
    correr(c, tarde(12), traer=noaa)
    d = ver(c)
    real = 22 + 2 * (tarde(11).toordinal() % 2)
    assert d["dias"][0]["real"] == real and d["resumen"]["todo"]["dias"] == 1
    assert d["resumen"]["7"]["pronostico"] == round(abs(d["dias"][0]["pronostico"] - real), 2)

    # NOAA no responde: el primer intento calla, el segundo lo anota y avisa.
    antes = (Path(c) / "pronosticos.json").read_bytes()
    assert not correr(c, tarde(13), traer=sin_red)[1]
    assert (Path(c) / "pronosticos.json").read_bytes() == antes
    mensaje, mal = correr(c, tarde(13, 20, 47), ultimo=True, traer=sin_red)
    d = ver(c)["dias"]
    assert mal and d[-1] == {"fecha": "2027-01-14", "pronostico": None, "real": None, "motivo": "NOAA no respondió"}

    # Faltan las horas del mediodía: no pronostica.
    _, mal = correr(c, tarde(14, 20, 47), ultimo=True, traer=lambda a: noaa(a, lambda h: h.day == 14 and 11 <= h.hour <= 14))
    assert mal and ver(c)["dias"][-1]["motivo"] == "Faltan reportes de hoy"

    # Temperaturas imposibles: se descartan y el día queda incompleto.
    _, mal = correr(c, tarde(15, 20, 47), ultimo=True, traer=lambda a: noaa(a, temp=lambda h: 90 if h.day == 15 else 20))
    assert mal and ver(c)["dias"][-1]["motivo"] == "Faltan reportes de hoy"

    # El programa no corre dos días: quedan como huecos, con su temperatura real, y no se rellenan.
    correr(c, tarde(18), traer=noaa)
    correr(c, tarde(20), traer=noaa)
    d = {p["fecha"]: p for p in ver(c)["dias"]}
    assert d["2027-01-17"]["motivo"] == "El programa no corrió" and d["2027-01-17"]["pronostico"] is None
    assert d["2027-01-17"]["real"] is not None and d["2027-01-19"]["pronostico"] is not None
    f = pd.to_datetime(list(d))
    assert (f[1:] - f[:-1] == pd.Timedelta(days=1)).all()  # una fila por fecha, sin saltos
    assert ver(c)["resumen"]["publicados"] + ver(c)["resumen"]["sin_pronostico"] == len(d)

# Un campo que falta usa el valor habitual, y la hora de NOAA (UTC) pasa a la de Ecuador.
fila = {n: v["media"] for n, v in MODELO["variables"].items()}
assert abs(aplicar(MODELO, fila) - MODELO["base"]) < 1e-9
assert str(leer([reporte(tarde(10), 20), {"obsTime": 1, "temp": None}]).hora.iloc[0]) == "2027-01-10 18:17:00"

print("Todo bien")
