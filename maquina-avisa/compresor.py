"""¿La máquina avisa antes de fallar? Compresor real de un tren de metro (UCI MetroPT-3).

    pip install numpy pandas scikit-learn
    python compresor.py "MetroPT3(AirCompressor).csv"    # escribe src/data/maquina-demo.json

La señal es simple: qué parte del tiempo trabaja el compresor. Con una fuga de aire no descansa.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest

# Averías reportadas por la empresa: todas son fugas de aire.
FALLAS = [("2020-04-18 00:00", "2020-04-18 23:59"), ("2020-05-29 23:30", "2020-05-30 06:00"), ("2020-06-05 10:00", "2020-06-07 14:30"), ("2020-07-15 14:30", "2020-07-15 19:00")]
FALLAS = [tuple(map(pd.Timestamp, f)) for f in FALLAS]
ANTES = 24  # Un aviso cuenta si llega hasta un día antes.
VENTANA = 3


def leer(ruta):
    d = pd.read_pickle(ruta) if ruta.endswith("pkl") else pd.read_csv(ruta, index_col=0, parse_dates=["timestamp"])
    d = d.set_index("timestamp")
    d["trabaja"] = 1.0 - d.COMP  # COMP = 1 cuando el compresor no recibe carga.
    h = d[["trabaja", "TP3", "Oil_temperature", "Motor_current", "H1"]].resample("h").mean()
    h[d.TP3.resample("h").size() < 180] = np.nan  # Menos de media hora de lecturas: sin dato.
    return h


def medir(señal, limite):
    """Horas de aviso de cada avería (negativo: después de empezar) y días con alarma fuera de ellas."""
    alarma = señal > limite
    cerca = pd.Series(False, señal.index)
    aviso = []
    for a, b in FALLAS:
        w = alarma[a.floor("h") - pd.Timedelta(hours=ANTES):b]
        cerca |= (señal.index >= a.floor("h") - pd.Timedelta(hours=ANTES)) & (señal.index <= b + pd.Timedelta(hours=ANTES))
        aviso.append(int((a.floor("h") - w.idxmax()) / pd.Timedelta(hours=1)) if w.any() else None)
    return aviso, len(set(señal.index[alarma & ~cerca & (señal.index >= "2020-03-01")].date))


if __name__ == "__main__":
    h = leer(sys.argv[1])
    pct = (h.trabaja * 100).round()
    s = pct.rolling(VENTANA, min_periods=VENTANA).mean()
    print("febrero", pct[:"2020-02-29"].describe().round(1).to_dict())
    reglas = {L: medir(s, L) for L in range(15, 95, 5)}
    for L, x in reglas.items():
        print(L, x)
    # ¿Se adelanta un modelo con todas las señales? Aprende con febrero y se iguala en días de alarma.
    x = h.dropna()
    m = IsolationForest(n_estimators=300, random_state=0).fit(x[:"2020-02-29"])
    q = pd.Series(-m.score_samples(x), x.index).reindex(h.index).rolling(VENTANA, min_periods=VENTANA).mean()
    modelo = {}
    for L in (30, 50, 70):
        corte = min(np.quantile(q.dropna(), np.linspace(.3, .999, 400)), key=lambda c: abs(medir(q, c)[1] - reglas[L][1]))
        modelo[L] = medir(q, corte)
        print("modelo, mismos días de alarma que", L, modelo[L])
    r = dict(inicio=str(h.index[0]), horas=[-1 if np.isnan(v) else int(v) for v in pct], fallas=[[str(a), str(b)] for a, b in FALLAS], reglas={str(k): [v[0], v[1]] for k, v in reglas.items()}, modelo={str(k): [v[0], v[1]] for k, v in modelo.items()}, dias=int(h.trabaja.dropna().index.normalize().nunique()))
    (Path(__file__).parents[1] / "src/data/maquina-demo.json").write_text(json.dumps(r, separators=(",", ":")), encoding="utf-8")
