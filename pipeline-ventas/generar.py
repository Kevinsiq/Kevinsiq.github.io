"""Crea las ventas SINTÉTICAS de una cafetería inventada, con los errores típicos de la vida real.

Como los datos se inventan aquí, se conoce la respuesta correcta y se puede medir si el pipeline acierta.
"""

import csv
import json
import random
from datetime import date, timedelta
from pathlib import Path

AQUI = Path(__file__).parent
PRODUCTOS = {
    "Café 500 g": (8.50, ["Café 500 g", "CAFE 500G", "cafe 500 g", "Café  500g"]),
    "Café 250 g": (4.75, ["Café 250 g", "CAFE 250G", "cafe 250 g"]),
    "Chocolate 200 g": (3.90, ["Chocolate 200 g", "CHOCOLATE 200G", "chocolate 200g"]),
    "Té verde 20 u": (2.80, ["Té verde 20 u", "TE VERDE 20U", "te verde 20 u"]),
    "Miel 350 g": (6.25, ["Miel 350 g", "MIEL 350G", "miel  350 g"]),
    "Taza": (5.40, ["Taza", "TAZA", "taza "]),
}
PESOS = [30, 24, 16, 12, 10, 8]
CAMPOS = ["id", "fecha", "producto", "cantidad", "precio", "estado"]


def main():
    azar = random.Random(2026)
    tienda, web, verdad = [], [], {"total": 0.0, "por_mes": {}, "por_producto": {}}
    dia, fin, n = date(2026, 1, 1), date(2026, 6, 30), 0
    while dia <= fin:
        for _ in range(azar.randint(2, 5)):
            n += 1
            producto = azar.choices(list(PRODUCTOS), PESOS)[0]
            precio, escrituras = PRODUCTOS[producto]
            cantidad = azar.choices([1, 2, 3, 4, 6], [45, 28, 14, 8, 5])[0]
            anulada = azar.random() < 0.05
            en_tienda = azar.random() < 0.6
            vacia = en_tienda and azar.random() < 0.03
            if en_tienda:
                tienda.append([f"T{n:04}", dia.strftime("%d/%m/%Y"), azar.choice(escrituras),
                               "" if vacia else str(cantidad), f"{precio:.2f}".replace(".", ","),
                               "ANULADA" if anulada else "ok"])
            else:
                web.append([f"W{n:04}", dia.isoformat(), producto, str(cantidad), f"{precio:.2f}",
                            "anulada" if anulada else "ok"])
            if not anulada:
                monto, mes = cantidad * precio, dia.isoformat()[:7]
                verdad["total"] += monto
                verdad["por_mes"][mes] = verdad["por_mes"].get(mes, 0) + monto
                verdad["por_producto"][producto] = verdad["por_producto"].get(producto, 0) + monto
        dia += timedelta(days=1)

    # La tienda reenvió abril completo «por si acaso».
    abril = [f for f in tienda if f[1][3:5] == "04"]
    archivos = {"tienda.csv": tienda, "tienda_abril_reenvio.csv": abril, "web.csv": web}
    (AQUI / "datos").mkdir(exist_ok=True)
    for nombre, filas in archivos.items():
        with (AQUI / "datos" / nombre).open("w", newline="", encoding="utf-8") as f:
            w = csv.writer(f, delimiter=";", lineterminator="\n")
            w.writerow(CAMPOS)
            w.writerows(filas)
    verdad = {"total": round(verdad["total"], 2),
              **{k: {a: round(b, 2) for a, b in sorted(verdad[k].items())} for k in ("por_mes", "por_producto")}}
    (AQUI / "datos" / "verdad.json").write_text(json.dumps(verdad, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    # Los mismos archivos, para el demo del sitio.
    destino = AQUI.parent / "src" / "data" / "pipeline-demo.json"
    destino.write_text(json.dumps({"archivos": archivos, "verdad": verdad["total"]}, ensure_ascii=False,
                                  separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
