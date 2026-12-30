"""¿Lo raro suele ser un error? Prueba con ventas reales (UCI Online Retail).

    pip install numpy pandas openpyxl
    python ventas_reales.py "Online Retail.xlsx"

Marca las líneas con una cantidad muy por encima de lo habitual en ese producto y mira cuántas se anularon.
"""
import sys

import numpy as np
import pandas as pd

d = pd.read_pickle(sys.argv[1]) if sys.argv[1].endswith("pkl") else pd.read_excel(sys.argv[1])
d["StockCode"] = d.StockCode.astype(str)
d = d[d.StockCode.str.match(r"^\d{5}") & d.CustomerID.notna() & (d.UnitPrice > 0)]
anuladas, v = d[d.Quantity < 0], d[d.Quantity > 0].copy()
v["x"] = np.log(v.Quantity)
g = v.groupby("StockCode").x
v["n"], centro = g.transform("size"), g.transform("median")
ancho = (v.x - centro).abs().groupby(v.StockCode).transform("median")
v["z"] = (v.x - centro) / np.maximum(1.4826 * ancho, 0.05)
# Una venta cuenta como anulada si después el mismo cliente devolvió esa cantidad del mismo producto.
k = anuladas.assign(q=-anuladas.Quantity).groupby(["CustomerID", "StockCode", "q"]).InvoiceDate.max().rename("devuelta")
v = v.join(k, on=["CustomerID", "StockCode", "Quantity"])
v["anulada"] = v.devuelta >= v.InvoiceDate
v = v[v.n >= 30]
raras = v.z > 4
print(f"raras: {raras.sum()}, anuladas {v[raras].anulada.mean():.2%} · normales: {(~raras).sum()}, anuladas {v[~raras].anulada.mean():.2%}")
