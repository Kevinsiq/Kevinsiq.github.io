"""Lo que corre solo cada tarde: baja los reportes, califica lo anterior y pronostica la máxima de mañana.

    python diario.py CARPETA

GitHub la programa varias veces por tarde y a veces la arranca horas después. Vale cualquier intento entre
las 18:00 y las 6:00: siempre usa lo que se sabía a las 18:10, y la máxima llega cerca del mediodía.
El primer intento que lo logra, publica; los demás no hacen nada.

En CARPETA guarda pronosticos.json (lo que muestra la web) y observaciones.csv (los reportes).
Un día sin pronóstico se queda así: nunca se rellena después.
"""
import json
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import Request, urlopen

import pandas as pd

from datos import AQUI, MAXIMO, MINIMO, dias, lo_que_se_sabe

ABRE, CIERRA = 18, 6  # horas de Ecuador entre las que se puede pronosticar
PACIENCIA = 20  # desde esta hora, un fallo se anota y avisa
QUITO = timezone(timedelta(hours=-5))
URL = "https://aviationweather.gov/api/data/metar?ids=SEQM&format=json&hours=360&date={:%Y-%m-%dT%H:%M:%SZ}"
MODELO = json.loads((AQUI / "modelo.json").read_text(encoding="utf-8")) if (AQUI / "modelo.json").exists() else None


class NoSePuede(Exception):
    """Hoy no hay con qué pronosticar. El mensaje se muestra en la web."""


def bajar(ahora):
    """Los últimos 30 días, en dos consultas porque cada una entrega como mucho 400 reportes."""
    sale = []
    for atras in (0, 15):
        hasta = (ahora - timedelta(days=atras)).astimezone(timezone.utc)
        for espera in (5, 20, None):
            try:
                pedido = Request(URL.format(hasta), headers={"User-Agent": "pronostico-diario/1.0"})
                with urlopen(pedido, timeout=30) as f:
                    datos = json.load(f)
                if not isinstance(datos, list):
                    raise ValueError("respuesta inesperada")
                break
            except (OSError, ValueError) as e:
                if espera is None:
                    raise NoSePuede("NOAA no respondió") from e
                time.sleep(espera)
        sale += datos
    return sale


def leer(crudo):
    """Del formato de NOAA al del historial, con hora de Ecuador."""
    filas = [(x.get("obsTime"), x.get("temp"), x.get("dewp")) for x in crudo]
    d = pd.DataFrame(filas, columns=["hora", "temp", "rocio"]).apply(pd.to_numeric, errors="coerce").dropna(subset=["hora"])
    d["hora"] = pd.to_datetime(d.hora, unit="s").astype("datetime64[us]") - pd.Timedelta(hours=5)
    for c in ("temp", "rocio"):
        d[c] = d[c].astype(float).where(d[c].between(MINIMO, MAXIMO))
    return d.dropna(subset=["temp"])


def aplicar(modelo, fila):
    total = modelo["base"]
    for n, v in modelo["variables"].items():
        x = v["si_falta"] if pd.isna(fila[n]) else fila[n]
        total += v["peso"] * (x - v["media"]) / v["escala"]
    return float(total)


def calificar(lista, y, hoy):
    """Pone la máxima real a los días ya terminados."""
    for p in lista:
        f = pd.Timestamp(p["fecha"])
        if f < hoy and p["real"] is None and pd.notna(y.get(f)):
            p["real"] = float(y[f])


def anotar_huecos(lista, hasta):
    """Los días que el programa no corrió también aparecen."""
    while lista and pd.Timestamp(lista[-1]["fecha"]) < hasta:
        f = pd.Timestamp(lista[-1]["fecha"]) + pd.Timedelta(days=1)
        lista.append(sin_pronostico(f, "El programa no corrió"))


def sin_pronostico(fecha, motivo):
    return {"fecha": f"{fecha:%Y-%m-%d}", "pronostico": None, "real": None, "motivo": motivo}


def nuevo(modelo, r, hoy, ahora):
    x = lo_que_se_sabe(r)
    if hoy not in x.index or pd.isna(x.maxima[hoy]):
        raise NoSePuede("Faltan reportes de hoy")
    fila, manana = x.loc[hoy], hoy + pd.Timedelta(days=1)
    v = aplicar(modelo, fila)
    if not MINIMO <= v <= MAXIMO:
        raise NoSePuede("El pronóstico salió fuera de lo posible")
    bajo, alto = (v + e for e in modelo["rango"])
    return {
        "fecha": f"{manana:%Y-%m-%d}",
        "pronostico": round(v, 1),
        "bajo": round(bajo, 1),
        "alto": round(alto, 1),
        "igual_que_hoy": float(fila.maxima),
        "lo_normal": modelo["lo_normal"][manana.day_of_year - 1],
        "hecho": ahora.isoformat(timespec="minutes"),
        "modelo": modelo["version"],
        "real": None,
    }


def resumir(lista):
    """Error de cada forma en los mismos días, y qué tan seguido acierta el rango."""
    listos = [p for p in lista if p["pronostico"] is not None and p["real"] is not None]
    sale = {"publicados": sum(p["pronostico"] is not None for p in lista), "sin_pronostico": sum(p["pronostico"] is None for p in lista)}
    for nombre, n in (("7", 7), ("30", 30), ("todo", len(listos))):
        u = listos[-n:] if n else []
        sale[nombre] = {"dias": len(u)} | ({
            k: round(sum(abs(p[k] - p["real"]) for p in u) / len(u), 2) for k in ("pronostico", "igual_que_hoy", "lo_normal")
        } | {"en_el_rango": sum(p["bajo"] <= p["real"] <= p["alto"] for p in u)} if u else {})
    return sale


def correr(carpeta, ahora, modelo=None, traer=bajar):
    """Devuelve un mensaje y si hay que avisar que falló."""
    modelo = modelo or MODELO
    carpeta = Path(carpeta)
    carpeta.mkdir(parents=True, exist_ok=True)
    ruta, obs = carpeta / "pronosticos.json", carpeta / "observaciones.csv"
    lista = json.loads(ruta.read_text(encoding="utf-8"))["dias"] if ruta.exists() else []
    madrugada = ahora.hour < CIERRA
    hoy = pd.Timestamp(ahora.date()) - pd.Timedelta(days=int(madrugada))  # la tarde de la que se parte
    manana = hoy + pd.Timedelta(days=1)

    if CIERRA <= ahora.hour < ABRE:
        return "Solo se pronostica entre las 18:00 y las 6:00 de Quito: no se hace nada", False
    anotado = bool(lista) and pd.Timestamp(lista[-1]["fecha"]) >= manana
    if anotado and lista[-1]["pronostico"] is not None:
        return "El pronóstico ya estaba: no se hace nada", False

    try:
        r = leer(traer(ahora))
        if obs.exists():
            r = pd.concat([pd.read_csv(obs, parse_dates=["hora"]), r])
        r = r.drop_duplicates("hora", keep="last").sort_values("hora", ignore_index=True)
        p = nuevo(modelo, r, hoy, ahora)
        calificar(lista, dias(r).maxima, hoy)
        mensaje, mal = f"Para el {p['fecha']}: {p['pronostico']} grados", False
        if anotado:
            lista.pop()  # un intento anterior de esta misma noche había fallado
        r.to_csv(obs, index=False, lineterminator="\n", date_format="%Y-%m-%d %H:%M:%S")
    except NoSePuede as e:
        if anotado or ABRE <= ahora.hour < PACIENCIA:
            return f"Sin suerte por ahora: {e}", False
        p, mensaje, mal = sin_pronostico(manana, str(e)), f"No hay pronóstico: {e}", True

    anotar_huecos(lista, hoy)
    lista.append(p)
    sale = {"actualizado": ahora.isoformat(timespec="minutes"), "resumen": resumir(lista), "dias": lista}
    ruta.write_text(json.dumps(sale, indent=1, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    return mensaje, mal


if __name__ == "__main__":
    mensaje, mal = correr(sys.argv[1], datetime.now(QUITO))
    print(mensaje)
    sys.exit(mal)
