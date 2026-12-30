"""Comprueba la limpieza y las reglas con casos pequeños de respuesta conocida.

    python pruebas.py
"""
import numpy as np
import pandas as pd

from datos import dias, grados, lo_que_se_sabe
from modelos import cubre, pronosticar, rango
from reglas import igual_que_hoy, lo_normal, medir


def un_dia(fecha, quitar=()):
    h = [x for x in range(24) if x not in quitar]
    t = [10 + (12 - abs(x - 13) if 6 <= x <= 18 else 0) for x in h]
    return pd.DataFrame({"hora": pd.to_datetime(fecha) + pd.to_timedelta(h, "h"), "temp": np.array(t, float)})


# Lectura: décimas de grado, faltantes, errores marcados y valores imposibles.
g = grados(pd.Series(["+0140,1", "-0020,1", "+9999,9", "+0150,3", "+0900,1", None]))
assert g[0] == 14 and g[1] == -2 and g[2:].isna().all()

# Un día completo da su máxima. Sin las horas centrales o con pocas horas, no se inventa.
r = pd.concat([un_dia("2024-01-01"), un_dia("2024-01-02", (12, 13)), un_dia("2024-01-03", range(5)), un_dia("2024-01-05", (13,))])
d = dias(r)
assert d.maxima["2024-01-01"] == 22
assert d.maxima[["2024-01-02", "2024-01-03", "2024-01-04"]].isna().all()
assert d.maxima["2024-01-05"] == 21  # falta una sola hora: se acepta
assert len(d) == 5  # el día sin ningún reporte también aparece

# «Igual que hoy» no salta un día vacío.
h = igual_que_hoy(d.maxima)
assert h["2024-01-02"] == 22 and np.isnan(h["2024-01-05"])

# «Lo normal» no puede ver el futuro: si cambia todo desde una fecha, lo anterior queda igual.
f = pd.date_range("2018-01-01", "2021-12-31")
y = pd.Series(20 + 3 * np.sin(np.arange(len(f)) / 58), f)
z = y.copy()
z["2021-01-01":] += 50
assert lo_normal(y)[:"2021-12-31"].equals(lo_normal(z)[:"2021-12-31"])
assert lo_normal(y)[:"2018-12-31"].isna().all()

m = medir(pd.Series([20.0, 20, 20], f[:3]), pd.Series([21.0, 18, 23], f[:3]), f[0], f[2])
assert m["error_medio"] == 2 and m["a_un_grado"] == 0.333 and m["a_dos_grados"] == 0.667

# Lo que se sabe a las 18:00 no cambia si después de esa hora hace más calor.
r = pd.concat([un_dia(f) for f in pd.date_range("2024-01-01", periods=12)], ignore_index=True).assign(rocio=8.0)
s = r.copy()
s.loc[s.hora.dt.hour > 18, "temp"] = 30
s.loc[s.hora >= "2024-01-12", "temp"] = 30
a, b = lo_que_se_sabe(r), lo_que_se_sabe(s)
assert a[:"2024-01-11"].equals(b[:"2024-01-11"]) and a.maxima["2024-01-05"] == 22

# Un modelo que copia la máxima de hoy tiene que dar lo mismo que «igual que hoy», en la fecha correcta.
class Copia:
    def fit(self, x, y):
        self.ultima = x.index.max()
        return self

    def predict(self, x):
        assert self.ultima < x.index.min() - pd.Timedelta(days=1)  # entrena solo con días ya terminados
        return x.maxima.to_numpy()


f = pd.date_range("2024-01-01", "2024-06-30")
y = pd.Series(np.arange(len(f), dtype=float), f)
p = pronosticar(pd.DataFrame({"maxima": y}), y, Copia, "2024-03-01", "2024-06-30")
assert (p == y.shift(1)[p.index]).all() and len(p) == 122

# El rango de un error parejo entre −10 y 10 cubre cerca del 80 % y no usa errores de hoy en adelante.
f = pd.date_range("2020-01-01", periods=2000)
y = pd.Series(np.random.default_rng(1).uniform(-10, 10, 2000), f)
p = pd.Series(0.0, f)
q = rango(y, p, f[400], f[-1])
assert 0.77 < cubre(y, q, f[400], f[-1])["cubre"] < 0.84
z = y.copy()
z[f[1000]:] = 99
assert rango(z, p, f[400], f[1001]).equals(rango(y, p, f[400], f[1001]))

print("Todo bien")
