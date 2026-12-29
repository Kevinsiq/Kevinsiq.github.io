# Databricks notebook source
# MAGIC %md
# MAGIC # 3. Gold: demanda semanal por producto
# MAGIC Una fila por producto y semana, **incluidas las semanas sin ventas** (demanda 0).
# MAGIC La primera y la última semana están incompletas, así que no se usan.

# COMMAND ----------

spark.sql("USE workspace.demanda")

demanda = spark.sql("""
WITH limites AS (
  SELECT date_trunc('week', min(fecha)) AS primera, date_trunc('week', max(fecha)) AS ultima
  FROM ventas_silver
),
semanal AS (
  SELECT producto,
         date_trunc('week', fecha)              AS semana,
         sum(cantidad)                          AS unidades,
         sum(cantidad * precio)                 AS ingresos
  FROM ventas_silver
  GROUP BY producto, date_trunc('week', fecha)
),
calendario AS (
  SELECT explode(sequence(primera + INTERVAL 7 DAYS, ultima - INTERVAL 7 DAYS, INTERVAL 7 DAYS)) AS semana
  FROM limites
),
productos AS (
  SELECT producto, min(date_trunc('week', fecha)) AS desde FROM ventas_silver GROUP BY producto
)
SELECT p.producto,
       CAST(c.semana AS DATE)                   AS semana,
       CAST(coalesce(s.unidades, 0) AS DOUBLE)  AS unidades,
       coalesce(s.ingresos, 0)                  AS ingresos
FROM productos p
JOIN calendario c ON c.semana >= p.desde
LEFT JOIN semanal s ON s.producto = p.producto AND s.semana = c.semana
""")
demanda.write.mode("overwrite").option("overwriteSchema", "true").saveAsTable("demanda_semanal")

# COMMAND ----------

# Nombre más usado de cada producto (función de ventana)
spark.sql("""
WITH nombres AS (
  SELECT producto, descripcion,
         row_number() OVER (PARTITION BY producto ORDER BY count(*) DESC, descripcion) AS orden
  FROM ventas_silver
  WHERE descripcion IS NOT NULL
  GROUP BY producto, descripcion
)
SELECT producto, trim(descripcion) AS nombre FROM nombres WHERE orden = 1
""").write.mode("overwrite").option("overwriteSchema", "true").saveAsTable("productos")

# COMMAND ----------

repetidas = spark.sql(
    "SELECT producto, semana FROM demanda_semanal GROUP BY producto, semana HAVING count(*) > 1"
)
assert repetidas.count() == 0, "Hay semanas repetidas"
spark.sql(
    "SELECT min(semana) AS desde, max(semana) AS hasta, count(DISTINCT producto) AS productos, count(*) AS filas FROM demanda_semanal"
).show()
