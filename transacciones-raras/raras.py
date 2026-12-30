"""¿Qué pago es raro? Las mismas reglas que src/lib/odd.ts.

    pip install numpy
    python raras.py pagos.csv    # fecha;proveedor;monto
    python raras.py              # crea el ejemplo y mide las reglas en 300 libros inventados
"""
import datetime as dt
import json
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np

LIMITE = 4  # Desviaciones robustas, en escala logarítmica.


def revisar(filas):
    """filas: (fecha, proveedor, monto). Devuelve {posición: [motivos]}."""
    r = defaultdict(list)
    por = defaultdict(list)
    for i, (_, p, _) in enumerate(filas):
        por[p].append(i)
    finde = [i for i, (f, _, _) in enumerate(filas) if f.weekday() >= 5]
    if len(filas) >= 30 and len(finde) <= 0.05 * len(filas):
        for i in finde:
            r[i].append("finde")
    grande = np.quantile([m for _, _, m in filas], 0.9)
    for p, idx in por.items():
        idx = sorted(idx, key=lambda i: (filas[i][0], i))
        pasos = [(filas[b][0] - filas[a][0]).days for a, b in zip(idx, idx[1:])]
        # Dos pagos iguales más juntos de lo habitual en ese proveedor.
        tope = min(15, np.median(pasos) / 2) if len(idx) >= 4 else 15
        for k, i in enumerate(idx):
            if any(filas[j][2] == filas[i][2] and (filas[i][0] - filas[j][0]).days <= tope for j in idx[:k]):
                r[i].append("doble")
        if len(idx) >= 8:
            x = np.log([filas[i][2] for i in idx])
            med = np.median(x)
            s = max(1.4826 * np.median(abs(x - med)), 0.05)
            for i, z in zip(idx, (x - med) / s):
                if abs(z) > LIMITE:
                    r[i].append("monto")
        if len(idx) == 1 and filas[idx[0]][2] > grande:
            r[idx[0]].append("nuevo")
    return dict(r)


PROV = [("Arriendo local", 900, 0, 30), ("Empaques", 260, 0.25, 9), ("Limpieza semanal", 45, 0, 7), ("Harina", 420, 0.2, 6), ("Lácteos", 180, 0.3, 4), ("Transporte", 35, 0.35, 3), ("Luz y agua", 140, 0.12, 30), ("Papelería", 28, 0.5, 14), ("Publicidad", 120, 0.3, 14), ("Frutas", 95, 0.3, 4)]


def libro(a, dias=365):
    f, ini = [], dt.date(2026, 1, 1)
    for p, m, v, paso in PROV:
        d = int(a.integers(0, paso))
        while d < dias:
            x = ini + dt.timedelta(d)
            while x.weekday() >= 5:
                x += dt.timedelta(1)
            f.append([x, p, round(float(m * np.exp(v * a.normal())), 2), ""])
            d += paso if v == 0 else max(1, int(a.poisson(paso)))
    # Compras únicas y normales, para que un proveedor nuevo no sea siempre sospechoso.
    for k in range(6):
        x = ini + dt.timedelta(int(a.integers(0, 360)))
        x += dt.timedelta((7 - x.weekday()) % 7 if x.weekday() >= 5 else 0)
        f.append([x, f"Compra única {k + 1}", round(float(60 * np.exp(0.6 * a.normal())), 2), ""])
    return f


def plantar(a, f):
    normal = [x for x in f if x[1] in ("Empaques", "Harina", "Lácteos", "Frutas")]
    e = [normal[i] for i in a.permutation(len(normal))[:8]]
    for x in e[:3]:
        y = x[0] + dt.timedelta(1)
        while y.weekday() >= 5:
            y += dt.timedelta(1)
        f.append([y, x[1], x[2], "doble"])
    for x in e[3:5]:
        x[2], x[3] = round(x[2] * 10, 2), "monto"
    for x in e[5:7]:
        x[0], x[3] = x[0] + dt.timedelta(5 - x[0].weekday()), "finde"
    f.append([dt.date(2026, 10, 14), "Servicios varios XY", round(float(a.uniform(1500, 3000)), 2), "nuevo"])
    f.sort(key=lambda x: x[0])
    return f


if __name__ == "__main__":
    if len(sys.argv) > 1:
        filas = [l.split(";") for l in Path(sys.argv[1]).read_text(encoding="utf-8-sig").splitlines()]
        filas = [(dt.date.fromisoformat(a), p, float(m.replace(",", "."))) for a, p, m in filas if a[:1].isdigit()]
        for i, m in sorted(revisar(filas).items()):
            print(*filas[i], *m)
        sys.exit()
    v = defaultdict(lambda: [0, 0, 0])
    marcadas = buenas = total = plantadas = grandes = 0
    casos = []
    for s in range(300):
        a = np.random.default_rng(s)
        f = plantar(a, libro(a))
        r = revisar([x[:3] for x in f])
        malas = {i for i, x in enumerate(f) if x[3]}
        for i in malas:
            v[f[i][3]][0] += 1
            v[f[i][3]][1] += i in r
        # La alternativa simple: revisar la misma cantidad, empezando por los montos más grandes.
        top = set(sorted(range(len(f)), key=lambda i: -f[i][2])[:len(r)])
        for i in malas & top:
            v[f[i][3]][2] += 1
        grandes += len(malas & top)
        marcadas += len(r); buenas += len(malas & set(r)); total += len(f); plantadas += len(malas)
        if s < 40:
            casos.append(dict(f=[[x[0].isoformat(), x[1], x[2]] for x in f], r=[[i, m] for i, m in sorted(r.items())]))
    res = dict(libros=300, pagos=round(total / 300), plantadas=plantadas, encontradas=buenas, marcadas=round(marcadas / 300, 1), aciertan=round(buenas / marcadas, 3), grandes=grandes, tipos={k: x for k, x in v.items()})
    print(json.dumps(res, ensure_ascii=False))
    print([(f"{a} {b} {c}", m) for (a, b, c), m in ((casos[0]["f"][i], m) for i, m in casos[0]["r"])])
    (Path(__file__).parents[1] / "src/data/raras-demo.json").write_text(json.dumps(dict(**res, muestra=casos[0]["f"]), ensure_ascii=False), encoding="utf-8")
    Path(__file__).with_name("casos.json").write_text(json.dumps(casos, ensure_ascii=False), encoding="utf-8")
