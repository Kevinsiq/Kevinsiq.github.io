"""Pipeline por capas: bronze (copia fiel), silver (datos limpios) y gold (listo para el reporte).

    python generar.py     # crea los archivos sintéticos
    python pipeline.py    # corre las tres capas y sus controles
"""

import re
import unicodedata
from pathlib import Path

import pandas as pd

AQUI = Path(__file__).parent
CATALOGO = ["Café 500 g", "Café 250 g", "Chocolate 200 g", "Té verde 20 u", "Miel 350 g", "Taza"]


def bronze(carpeta=AQUI / "datos"):
    """Copia cada archivo tal como llegó: todo texto, más de qué archivo y fila salió."""
    partes = []
    for ruta in sorted(carpeta.glob("*.csv")):
        d = pd.read_csv(ruta, sep=";", dtype=str, keep_default_na=False)
        partes.append(d.assign(archivo=ruta.name, fila=range(2, len(d) + 2)))
    return pd.concat(partes, ignore_index=True)


def clave(texto):
    """«CAFE  500G» y «Café 500 g» dan la misma clave: sin tildes, espacios ni mayúsculas."""
    sin_tildes = unicodedata.normalize("NFD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"\s+", "", sin_tildes).lower()


def silver(b):
    """Limpia. Devuelve las ventas válidas y, aparte, las filas que alguien debe revisar."""
    d = b.drop_duplicates("id").copy()
    iso = d["fecha"].str.match(r"\d{4}-")
    d["fecha"] = pd.to_datetime(d["fecha"].where(iso), format="%Y-%m-%d").fillna(
        pd.to_datetime(d["fecha"].where(~iso), format="%d/%m/%Y"))
    d["precio"] = pd.to_numeric(d["precio"].str.replace(",", "."), errors="coerce")
    d["cantidad"] = pd.to_numeric(d["cantidad"], errors="coerce")
    d["producto"] = d["producto"].map(clave).map({clave(p): p for p in CATALOGO})
    d = d[d["estado"].str.lower() != "anulada"]
    incompleta = d[["fecha", "producto", "cantidad", "precio"]].isna().any(axis=1)
    limpio = d[~incompleta].assign(monto=lambda x: (x["cantidad"] * x["precio"]).round(2))
    return limpio.reset_index(drop=True), d[incompleta].reset_index(drop=True)


def gold(s):
    return (s.assign(mes=s["fecha"].dt.strftime("%Y-%m"))
            .groupby(["mes", "producto"], as_index=False)
            .agg(unidades=("cantidad", "sum"), ventas=("monto", "sum")))


def controles(b, s, cuarentena, g):
    """Si algo de esto falla, el reporte no se publica."""
    anuladas = b.drop_duplicates("id")["estado"].str.lower().eq("anulada").sum()
    reglas = {
        "ninguna venta repetida": s["id"].is_unique,
        "todos los productos están en el catálogo": s["producto"].isin(CATALOGO).all(),
        "ninguna cantidad ni precio en cero o negativo": (s[["cantidad", "precio"]] > 0).all().all(),
        "no se pierde ninguna fila sin explicación": b["id"].nunique() == len(s) + len(cuarentena) + anuladas,
        "gold suma lo mismo que silver": abs(g["ventas"].sum() - s["monto"].sum()) < 0.01,
    }
    fallas = [r for r, ok in reglas.items() if not ok]
    if fallas:
        raise ValueError("Pipeline detenido: " + "; ".join(fallas))
    return list(reglas)


def correr(carpeta=AQUI / "datos"):
    b = bronze(carpeta)
    s, cuarentena = silver(b)
    g = gold(s)
    return b, s, cuarentena, g, controles(b, s, cuarentena, g)


if __name__ == "__main__":
    b, s, cuarentena, g, pasaron = correr()
    print(f"bronze {len(b)} filas · silver {len(s)} · por revisar {len(cuarentena)} · gold {len(g)}")
    print(*[f"  bien: {r}" for r in pasaron], sep="\n")
    print(g.groupby("mes")["ventas"].sum().round(2).to_string(), f"\ntotal {s['monto'].sum():.2f}")
    salida = AQUI / "salida"
    salida.mkdir(exist_ok=True)
    for nombre, tabla in {"bronze": b, "silver": s, "por_revisar": cuarentena, "gold": g}.items():
        tabla.to_csv(salida / f"{nombre}.csv", index=False)
