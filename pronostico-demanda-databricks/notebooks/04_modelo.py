# Databricks notebook source
# MAGIC %md
# MAGIC # 4. Modelo: pronóstico a 4 semanas
# MAGIC **Pregunta:** ¿cuántas unidades de cada producto se venderán en cada una de las próximas 4 semanas?
# MAGIC
# MAGIC **Cómo se evalúa:** se simula el pasado 6 veces. En cada corte, el modelo solo ve lo anterior y
# MAGIC pronostica las 4 semanas siguientes. Se compara con tres métodos simples: si no les gana, no vale la pena.
# MAGIC
# MAGIC **Dos versiones del modelo**, porque hay dos preguntas distintas:
# MAGIC - `modelo_producto` aprende el valor típico (mediana): se equivoca menos en cada producto, pero suma de menos.
# MAGIC - `modelo_total` aprende el promedio: no se queda corto en el total, a cambio de más error por producto.
# MAGIC
# MAGIC **Contra la fuga de datos:** los productos se eligen solo con ventas anteriores al primer corte, y cada
# MAGIC entrenamiento usa únicamente semanas cuyo resultado ya se conocía en la fecha del corte.

# COMMAND ----------

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor

spark.sql("USE workspace.demanda")
HORIZONTE, CORTES, N_PRODUCTOS = 4, 6, 200

largo = spark.table("demanda_semanal").select("producto", "semana", "unidades").toPandas()
largo["semana"] = pd.to_datetime(largo["semana"])
Y = largo.pivot(index="semana", columns="producto", values="unidades").sort_index().fillna(0.0)

primer_corte = len(Y) - HORIZONTE * CORTES  # semanas conocidas en el primer corte
antes = Y.iloc[:primer_corte]
activos = antes.columns[(antes.tail(26) > 0).mean() >= 0.8]
elegidos = antes[activos].tail(52).sum().sort_values(ascending=False).head(N_PRODUCTOS).index
Y = Y[elegidos]
print(f"{len(Y)} semanas, {Y.shape[1]} productos, primer corte: {Y.index[primer_corte - 1].date()}")

# COMMAND ----------


def variables(Y, t, h):
    """Lo que se sabe al cierre de la semana t para pronosticar la semana t + h."""
    pasado = Y.iloc[: t + 1]
    media13 = pasado.tail(13).mean()
    escala = media13 + 1.0
    objetivo = Y.index[t] + pd.Timedelta(weeks=h)
    f = pd.DataFrame(index=Y.columns)
    for k in range(4):
        f[f"rezago_{k}"] = pasado.iloc[-1 - k] / escala
    for n in (4, 8, 26):
        f[f"media_{n}"] = pasado.tail(n).mean() / escala
    f["desv_13"] = pasado.tail(13).std() / escala
    f["semanas_con_venta"] = (pasado.tail(13) > 0).mean()
    hace_un_ano = t + h - 52
    f["hace_un_ano"] = Y.iloc[hace_un_ano] / escala if hace_un_ano >= 0 else np.nan
    f["nivel"] = np.log1p(media13)
    f["semana_del_ano"] = objetivo.isocalendar().week
    f["h"] = h
    return f, escala


PERDIDAS = {"modelo_producto": "absolute_error", "modelo_total": "squared_error"}


def entrenar(Y, t):
    """Entrena con todos los pares cuyo resultado ya se conocía en la semana t."""
    X, y, w = [], [], []
    for origen in range(26, t):
        for h in range(1, HORIZONTE + 1):
            if origen + h <= t:
                f, escala = variables(Y, origen, h)
                X.append(f)
                y.append(Y.iloc[origen + h] / escala)
                w.append(escala)
    X, y, w = pd.concat(X), pd.concat(y), pd.concat(w)
    return {
        nombre: HistGradientBoostingRegressor(
            loss=perdida, learning_rate=0.05, max_iter=300, max_leaf_nodes=15,
            min_samples_leaf=50, l2_regularization=1.0, random_state=7,
        ).fit(X, y, sample_weight=w)
        for nombre, perdida in PERDIDAS.items()
    }


def pronosticar(modelos, Y, t):
    filas = []
    for h in range(1, HORIZONTE + 1):
        f, escala = variables(Y, t, h)
        ano = t + h - 52
        filas.append(pd.DataFrame({
            "producto": Y.columns,
            "origen": Y.index[t],
            "semana": Y.index[t] + pd.Timedelta(weeks=h),
            "h": h,
            "escala": escala.values,
            "ultimo_valor": Y.iloc[t].values,
            "media_4": Y.iloc[t - 3 : t + 1].mean().values,
            "mismo_periodo_ano_anterior": Y.iloc[ano].values if ano >= 0 else np.nan,
            **{n: np.clip(m.predict(f), 0, None) * escala.values for n, m in modelos.items()},
        }))
    return pd.concat(filas, ignore_index=True)


# COMMAND ----------

partes = []
for c in range(CORTES):
    t = primer_corte - 1 + c * HORIZONTE
    p = pronosticar(entrenar(Y, t), Y, t)
    p["corte"] = c + 1
    p["real"] = [Y.at[s, k] for s, k in zip(p["semana"], p["producto"])]
    partes.append(p)
bt = pd.concat(partes, ignore_index=True)

METODOS = ["ultimo_valor", "media_4", "mismo_periodo_ano_anterior", *PERDIDAS]


def resumen(g):
    return pd.Series({m: (g[m] - g["real"]).abs().sum() / g["real"].sum() for m in METODOS})


total = pd.DataFrame({
    "metodo": METODOS,
    "wape": [resumen(bt)[m] for m in METODOS],
    "sesgo": [(bt[m] - bt["real"]).sum() / bt["real"].sum() for m in METODOS],
})
por_corte = bt.groupby("corte")[METODOS + ["real"]].apply(resumen).reset_index()
por_h = bt.groupby("h")[METODOS + ["real"]].apply(resumen).reset_index()
print(total.round(3).to_string(index=False))
print(por_corte.round(3).to_string(index=False))
print(por_h.round(3).to_string(index=False))

# COMMAND ----------

# MAGIC %md
# MAGIC ## Incertidumbre
# MAGIC El rango del 80 % sale de los errores de cortes anteriores. Se comprueba en los dos últimos cortes,
# MAGIC que no participan en el cálculo: debería cubrir cerca del 80 % de los casos.

# COMMAND ----------

bt["error_rel"] = (bt["real"] - bt["modelo_producto"]) / bt["escala"]


def rangos(d):
    q = d.groupby("h")["error_rel"].quantile([0.1, 0.9]).unstack()
    return q.rename(columns={0.1: "q10", 0.9: "q90"})


def aplicar(d, q):
    d = d.join(q, on="h")
    d["bajo"] = (d["modelo_producto"] + d["q10"] * d["escala"]).clip(lower=0)
    d["alto"] = (d["modelo_producto"] + d["q90"] * d["escala"]).clip(lower=0)
    return d.drop(columns=["q10", "q90"])


prueba = aplicar(bt[bt["corte"] > CORTES - 2], rangos(bt[bt["corte"] <= CORTES - 2]))
cobertura = prueba["real"].between(prueba["bajo"], prueba["alto"]).mean()
print(f"Cobertura real del rango del 80 %: {cobertura:.1%}")

# COMMAND ----------

# Pronóstico final: entrena con todo y mira 4 semanas adelante.
t = len(Y) - 1
futuro = aplicar(pronosticar(entrenar(Y, t), Y, t), rangos(bt))
futuro = futuro[["producto", "semana", "h", *PERDIDAS, "bajo", "alto"]]


def guardar(d, tabla):
    d = d.copy()
    for col in ("semana", "origen"):
        if col in d:
            d[col] = d[col].dt.date
    spark.createDataFrame(d).write.mode("overwrite").option("overwriteSchema", "true").saveAsTable(tabla)


total["cobertura_80"] = [None if m != "modelo_producto" else float(cobertura) for m in METODOS]
guardar(total, "metricas")
guardar(por_corte, "metricas_por_corte")
guardar(bt.drop(columns=["escala", "error_rel"]), "backtest")
guardar(futuro, "pronostico")
