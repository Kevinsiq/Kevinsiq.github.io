"""Prepara el mapa del Lab con los resultados públicos de la tesis.

Uso: python scripts/quito-sectores.py ruta/tfm-priorizacion-territorial-quito
Necesita geopandas y shapely 2.1 o posterior.
"""

import json
import sys

import geopandas as gpd
import numpy as np
import pandas as pd
import shapely

base = sys.argv[1]
d = gpd.read_file(f"{base}/datos/oro/resultados_sectores.gpkg")
parroquias = pd.read_csv(f"{base}/datos/oro/sector_parroquia.csv", dtype=str, encoding="utf-8-sig")
d = d.merge(parroquias, on="sector", how="left").sort_values("sector")
assert len(d) == 7175 and d["parroquia_dmq"].isna().sum() == 1  # un sector no cae en ninguna parroquia

PASO = 10  # metros por unidad
x0, _, _, y1 = d.total_bounds
geo = shapely.coverage_simplify(d.geometry.values, 25)  # conserva los bordes compartidos


def anillos(g):
    salida = []
    for p in shapely.get_parts(g):
        c = shapely.get_coordinates(p.exterior)
        q = np.round(np.column_stack([c[:, 0] - x0, y1 - c[:, 1]]) / PASO).astype(int)
        q = q[np.r_[True, np.any(np.diff(q, axis=0) != 0, axis=1)]][:-1]
        if len(q) >= 3:
            salida.append(np.vstack([q[:1], np.diff(q, axis=0)]).ravel().tolist())
    return salida


TILDES = {
    "Alangasi": "Alangasí", "Calacali": "Calacalí", "Puellaro": "Puéllaro", "Yaruqui": "Yaruquí", "Calderon": "Calderón", "Carcelen": "Carcelén", "Centro Historico": "Centro Histórico",
    "Comite del Pueblo": "Comité del Pueblo", "Cumbaya": "Cumbayá", "Guamani": "Guamaní", "Itchimbia": "Itchimbía",
    "La Concepcion": "La Concepción", "Nayon": "Nayón", "Pintag": "Píntag", "Puengasi": "Puengasí",
    "San Jose de Minas": "San José de Minas", "Zambiza": "Zámbiza",
}


def nombre(x):
    if pd.isna(x):
        return None
    t = " ".join(w if w in ("de", "del") else w.capitalize() for w in x.lower().split())
    return TILDES.get(t, t)


d["parroquia_dmq"] = d["parroquia_dmq"].map(nombre)
nombres = sorted(d["parroquia_dmq"].dropna().unique())
niveles = {"Baja": 0, "Media": 1, "Alta": 2}
lisa = {"No significativo": 0, "Alto-alto": 1, "Bajo-bajo": 2, "Alto-bajo": 3, "Bajo-alto": 4}
fuera = {
    "parroquias": nombres,
    # [parroquia, nivel, índice×10, NBI×10, población, agrupación espacial, ciudad]
    "sectores": [
        [nombres.index(r.parroquia_dmq) if isinstance(r.parroquia_dmq, str) else -1, niveles[r.nivel_kmeans], round(r.indice * 10),
         round(r.nbi_pob * 10), int(r.n_pob), lisa[r.lisa], int(r.sector.startswith("170150"))]
        for r in d.itertuples()
    ],
    "formas": [anillos(g) for g in geo],
}
with open("public/lab/datos/quito-sectores.json", "w", encoding="utf-8") as f:
    json.dump(fuera, f, ensure_ascii=False, separators=(",", ":"))

# Comprobación: lo que muestra la tarjeta «Qué distingue a la prioridad alta».
z = pd.read_csv(f"{base}/resultados/tablas/medias_z_por_nivel.csv", index_col=0, encoding="utf-8-sig")
print(z["Alta"].sort_values(ascending=False).head(7))
print(nombres[:70], sum(not f for f in fuera["formas"]))
