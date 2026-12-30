"""Encontrar el mismo cliente escrito de muchas formas.

    python unir.py            # crea la lista sintética, elige cuántas letras aceptar y mide
    python unir.py lista.txt  # agrupa tu propia lista, un nombre por línea

1. Se limpia: sin tildes, mayúsculas, puntos ni «S.A.»; se completan abreviaturas.
2. Se cuentan las letras que hay que corregir para pasar de un nombre a otro (dos letras cambiadas de lugar son una).
3. Se unen los que necesitan pocas correcciones, salvo que tengan números distintos.
"""

import json
import random
import re
import sys
import unicodedata
from itertools import combinations
from pathlib import Path

import numpy as np
from rapidfuzz.distance import OSA

AQUI = Path(__file__).parent
ABREVIATURAS = {"dist": "distribuidora", "com": "comercial", "ferret": "ferreteria", "farm": "farmacia", "imp": "importadora"}
LEGALES = r"\b(s a( s)?|sas?|cia|ltda|compania|limitada)\b"
# Negocios inventados. Varios se parecen a propósito: son distintos y no deben unirse.
NEGOCIOS = """Distribuidora Andina Sur|Distribuidora Andina Norte|Comercial Andrade|Comercial Andrango|Ferretería El Tornillo Feliz
Ferretería El Martillo|Panadería La Espiga Dorada|Panadería La Espiga|Farmacia Luz de Luna|Farmacia Santa Clarita|Importadora Rumipamba
Importadora Rumiloma|Textiles Quinindé|Textiles Quilotoa|Lácteos Páramo Verde|Lácteos Pradera Verde|Café Tres Volcanes|Cacao Tres Ríos
Papelería El Cuaderno Azul|Papelería El Lápiz Azul|Muebles Roble Viejo|Muebles Cedro Nuevo|Agrícola Tierra Negra|Agrícola Tierra Blanca
Transportes Vía Libre|Transportes Vía Rápida|Imprenta Tinta Fresca|Librería Página Uno|Veterinaria Cuatro Patas|Óptica Buena Vista
Florícola Pétalo Rojo|Florícola Pétalo Rosa|Repuestos Motor Ocho|Restaurante La Cuchara|Heladería Copo de Nieve|Joyería Luna Llena""".replace("\n", "|").split("|")


def sin_tildes(t):
    return "".join(c for c in unicodedata.normalize("NFD", t) if not unicodedata.combining(c))


def limpiar(nombre):
    t = re.sub(r"[^a-z0-9]+", " ", sin_tildes(nombre).lower())
    t = re.sub(LEGALES, " ", t)
    return [ABREVIATURAS.get(p, p) for p in t.split()]


def letras(a, b):
    """Correcciones entre dos nombres ya limpios. Sin espacios, y también con las palabras en orden alfabético."""
    if re.findall(r"\d+", " ".join(a)) != re.findall(r"\d+", " ".join(b)):
        return 99  # «Sucursal 1» y «Sucursal 2» no son la misma
    d = min(OSA.distance("".join(a), "".join(b)), OSA.distance("".join(sorted(a)), "".join(sorted(b))))
    # En un nombre corto, dos letras ya son otro nombre: como mucho una de cada cuatro.
    return d if d * 4 <= min(len("".join(a)), len("".join(b))) else 99


def distancias(nombres):
    x = [limpiar(n) for n in nombres]
    return np.array([[0 if i == j else letras(a, b) for j, b in enumerate(x)] for i, a in enumerate(x)])


def agrupar(d, maximo):
    """Une en cadena: si A se parece a B y B a C, los tres quedan juntos."""
    jefe = list(range(len(d)))

    def raiz(i):
        while jefe[i] != i:
            i = jefe[i]
        return i

    for i, j in zip(*np.argwhere(np.triu(d <= maximo, 1)).T):
        jefe[max(raiz(i), raiz(j))] = min(raiz(i), raiz(j))
    return [raiz(i) for i in range(len(d))]


def medir(grupos, verdad):
    """Por parejas: de las que uní, cuántas eran iguales; de las iguales, cuántas encontré."""
    pares = list(combinations(range(len(verdad)), 2))
    unidas = {p for p in pares if grupos[p[0]] == grupos[p[1]]}
    iguales = {p for p in pares if verdad[p[0]] == verdad[p[1]]}
    bien = len(unidas & iguales)
    return bien / max(len(unidas), 1), bien / len(iguales), len(unidas - iguales), len(iguales - unidas)


def ensuciar(nombre, azar):
    t = nombre
    if azar.random() < 0.35:
        for corta, larga in ABREVIATURAS.items():
            primera = t.split()[0]
            if sin_tildes(primera).lower() == larga:
                t = t.replace(primera, corta.capitalize() + ".", 1)
    # Errores de tipeo: ninguno, uno, dos o tres; nunca en la primera letra.
    for _ in range(azar.choices([0, 1, 2, 3], [50, 30, 15, 5])[0]):
        i = azar.randrange(1, len(t) - 1)
        t = azar.choice([t[:i] + t[i + 1:], t[:i] + t[i] + t[i:], t[:i] + t[i + 1] + t[i] + t[i + 2:]])
    if azar.random() < 0.15:
        p = t.split()
        t = " ".join(p[1:] + p[:1])
    t += azar.choice(["", "", "", " S.A.", " SA", " Cía. Ltda.", " CIA LTDA"])
    if azar.random() < 0.4:
        t = sin_tildes(t)
    return azar.choice([str, str, str.upper, str.lower])(t)


def crear(semilla):
    azar = random.Random(semilla)
    filas = [(k, ensuciar(n, azar)) for k, n in enumerate(NEGOCIOS) for v in range(azar.choice([1, 2, 3, 4, 5]))]
    filas = list({(k, n) for k, n in filas})
    filas.sort(key=lambda f: (f[0], f[1]))
    azar.shuffle(filas)
    return [n for _, n in filas], [k for k, _ in filas]


def promedio(semillas, maximos):
    tabla = {m: [] for m in maximos}
    for semilla in semillas:
        nombres, verdad = crear(semilla)
        d = distancias(nombres)
        for m in maximos:
            tabla[m].append(medir(agrupar(d, m), verdad)[:2])
    return {m: np.mean(v, axis=0) for m, v in tabla.items()}


def main():
    maximos = range(7)
    # El máximo se elige en 20 listas y se mide en otras 20, con otros errores.
    elegir, probar = promedio(range(100, 120), maximos), promedio(range(200, 220), maximos)
    mejor = max(maximos, key=lambda m: 2 / sum(1 / x for x in elegir[m]))
    nombres, verdad = crear(2026)
    g = agrupar(distancias(nombres), mejor)
    r = {"letras": mejor, "bien_unidos": round(float(probar[mejor][0]), 3), "encontrados": round(float(probar[mejor][1]), 3),
         "curva": [[m, round(float(p), 3), round(float(q), 3)] for m, (p, q) in probar.items()],
         "ejemplo": {"nombres": len(nombres), "negocios": len(set(verdad)), "grupos": len(set(g)), "errores": medir(g, verdad)[2:]}}
    (AQUI / "resultados.json").write_text(json.dumps(r, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(json.dumps(r))
    (AQUI.parent / "src" / "data" / "nombres-demo.json").write_text(
        json.dumps({"nombres": nombres, "verdad": verdad, "letras": mejor, "curva": r["curva"]}, separators=(",", ":"), ensure_ascii=False) + "\n",
        encoding="utf-8", newline="\n")
    print([len(set(agrupar(distancias(nombres), m))) for m in maximos], [medir(agrupar(distancias(nombres), m), verdad)[2:] for m in maximos])


if __name__ == "__main__":
    if len(sys.argv) == 2:
        lista = [x.strip() for x in Path(sys.argv[1]).read_text(encoding="utf-8").splitlines() if x.strip()]
        g = agrupar(distancias(lista), json.loads((AQUI / "resultados.json").read_text())["letras"])
        for k in dict.fromkeys(g):
            print(" | ".join(n for n, x in zip(lista, g) if x == k))
    else:
        main()
