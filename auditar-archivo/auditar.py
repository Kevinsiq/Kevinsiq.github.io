"""¿Puedo confiar en este archivo? Las mismas reglas que src/lib/audit.ts.

    pip install numpy
    python auditar.py archivo.csv    # revisa un CSV separado por ; o ,
    python auditar.py                # crea el ejemplo y prueba las reglas
"""
import csv
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

import numpy as np

MESES = "ene|jan|feb|mar|abr|apr|may|jun|jul|ago|aug|sep|set|oct|nov|dic|dec"
NUM = re.compile(r"^[-+]?\d+([.,]\d+)?$")
FECHA = {"iso": re.compile(r"^\d{4}-\d{1,2}-\d{1,2}"), "barra": re.compile(r"^\d{1,2}/\d{1,2}/\d{4}"), "guion": re.compile(r"^\d{1,2}-\d{1,2}-\d{4}")}
CODIGO = re.compile(r"cod|cód|^id|_id|sku|ruc|cedula|cédula|factura|code|invoice")


def llave(t):
    t = "".join(c for c in unicodedata.normalize("NFD", t.lower()) if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9ñ]+", "", t)


def cuantil(v, q):
    return float(np.quantile(v, q))


def auditar(cab, filas):
    """Lista de (tipo, columna o '', cuántas celdas o filas)."""
    r = []
    marca = lambda tipo, col, k: r.append((tipo, col, k)) if k else None
    marca("repetidas", "", sum(c - 1 for c in Counter(tuple(x.strip() for x in f) for f in filas).values()))
    for j, nombre in enumerate(cab):
        col = [f[j] for f in filas]
        v = [x.strip() for x in col if x.strip()]
        n = len(v)
        marca("vacias", nombre, len(col) - n)
        if not n:
            continue
        marca("rotas", nombre, sum(bool(re.search(r"Ã.|Â.|â€|\ufffd", x)) for x in v))
        esp = [x for x in col if x.strip() and (x != x.strip() or "  " in x)]
        marca("espacios", nombre, len(esp))
        marca("codigo_fecha", nombre, sum(bool(re.match(rf"^(\d{{1,2}}-({MESES})|({MESES})-\d{{2}})$", x, re.I)) for x in v))
        marca("cientifica", nombre, sum(bool(re.match(r"^\d([.,]\d+)?E\+\d+$", x, re.I)) for x in v))
        es_codigo = bool(CODIGO.search(nombre.lower()))
        nums = [x for x in v if NUM.match(x)]
        fechas = Counter(k for x in v for k, p in FECHA.items() if p.match(x))
        if es_codigo:
            unicos = len(set(v))
            if n >= 10 and 0.9 * n <= unicos < n:
                marca("codigo_repetido", nombre, n - unicos)
            largos = Counter(len(x) for x in v if x.isdigit())
            if largos:
                L, c = largos.most_common(1)[0]
                if L >= 4 and c >= 0.7 * n:
                    marca("ceros", nombre, largos.get(L - 1, 0))
            continue
        if sum(fechas.values()) >= 0.6 * n:
            if len(fechas) > 1:
                marca("fechas_mezcladas", nombre, sum(fechas.values()) - max(fechas.values()))
            continue
        if len(nums) >= 0.8 * n:
            marca("texto_en_numero", nombre, n - len(nums))
            x = np.array([float(a.replace(",", ".")) for a in nums])
            if len(x) >= 12:
                a, b = cuantil(x, 0.25), cuantil(x, 0.75)
                if b > a:
                    marca("extremos", nombre, int(((x < a - 3 * (b - a)) | (x > b + 3 * (b - a))).sum()))
            neg = int((x < 0).sum())
            if neg <= 0.05 * len(x):
                marca("negativos", nombre, neg)
            continue
        grupos = {}
        for x in v:
            grupos.setdefault(llave(x), Counter())[re.sub(r" +", " ", x)] += 1
        marca("variantes", nombre, sum(sum(g.values()) - max(g.values()) for k, g in grupos.items() if k and len(g) > 1))
    return r


CAB = ["codigo", "cliente", "ciudad", "fecha", "cantidad", "precio"]


def limpio(a, n=80):
    cli = ["Panadería Sol", "Café Andino", "Hotel Lago", "Tienda Rosita", "Bazar Norte", "Librería Alba", "Farmacia Vida", "Mercado Luz"]
    ciu = ["Quito", "Cuenca", "Loja", "Ambato", "Ibarra"]
    cod = a.permutation(np.arange(1, 9999))[:n]
    return [[f"{c:05d}", str(a.choice(cli)), str(a.choice(ciu)), f"2026-{a.integers(1, 13):02d}-{a.integers(1, 29):02d}", str(a.integers(1, 25)), f"{a.normal(12, 2):.2f}"] for c in cod]


def ensuciar(a, f):
    """Planta un problema de cada tipo en filas distintas y devuelve lo que debe encontrarse."""
    f = [list(x) for x in f]
    i = iter(a.permutation(len(f)))
    p = {}
    def planta(tipo, col, k, cambio):
        for _ in range(k):
            x = f[next(i)]
            x[CAB.index(col)] = cambio(x[CAB.index(col)])
        p[tipo, col] = k
    planta("ceros", "codigo", 6, lambda x: x[1:])
    planta("codigo_fecha", "codigo", 2, lambda _: "5-mar")
    planta("cientifica", "codigo", 1, lambda _: "7,86E+12")
    planta("vacias", "cliente", 3, lambda _: "")
    planta("rotas", "cliente", 2, lambda _: "PanaderÃ­a Sol")
    planta("espacios", "ciudad", 4, lambda x: x + " ")
    planta("variantes", "ciudad", 5, lambda x: x.upper())
    planta("fechas_mezcladas", "fecha", 7, lambda x: "/".join(x.split("-")[::-1]))
    planta("texto_en_numero", "cantidad", 3, lambda x: x + " u")
    planta("negativos", "cantidad", 1, lambda x: "-" + x)
    planta("extremos", "precio", 2, lambda x: x.replace(".", ""))
    limpias = [x for x in f if x[0][:1] == "0"][-2:]
    f += [list(x) for x in limpias]
    p["repetidas", ""] = 2
    return f, p


if __name__ == "__main__":
    if len(sys.argv) > 1:
        t = Path(sys.argv[1]).read_text(encoding="utf-8-sig")
        f = list(csv.reader(t.splitlines(), delimiter=";" if t.splitlines()[0].count(";") else ","))
        for x in auditar(f[0], f[1:]):
            print(*x)
        sys.exit()
    falsas = visto = plantado = 0
    casos = []
    for s in range(300):
        a = np.random.default_rng(s)
        f = limpio(a)
        falsas += bool(auditar(CAB, f))
        g, p = ensuciar(a, f)
        h = {(t, c): k for t, c, k in auditar(CAB, g)}
        plantado += len(p)
        visto += sum(k in h for k in p)
        if s < 60:
            casos.append(dict(f=g, r=[list(x) for x in auditar(CAB, g)]))
        if s == 0:
            muestra = g
            print(p, "\n", h)
    r = dict(tablas=300, plantado=plantado, visto=visto, falsas=falsas)
    print(r)
    (Path(__file__).parents[1] / "src/data/auditar-demo.json").write_text(json.dumps(dict(**r, cab=CAB, filas=muestra), ensure_ascii=False), encoding="utf-8")
    Path(__file__).with_name("casos.json").write_text(json.dumps(casos, ensure_ascii=False), encoding="utf-8")
