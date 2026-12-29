# Databricks notebook source
# MAGIC %md
# MAGIC # 2. Silver: datos limpios
# MAGIC Cada regla deja constancia de cuántas filas quita, en la tabla `calidad`.
# MAGIC
# MAGIC 1. Las dos hojas repiten los primeros días de diciembre de 2010: se queda una sola copia.
# MAGIC 2. Duplicados exactos.
# MAGIC 3. Códigos que no son productos (envío, comisiones, ajustes, pruebas).
# MAGIC 4. Cancelaciones, ajustes y precios en cero.
# MAGIC 5. Ventas anuladas: mismo cliente, producto y cantidad, cancelada en los 7 días siguientes.

# COMMAND ----------

from pyspark.sql import functions as F

spark.sql("USE workspace.demanda")
bronze = spark.table("ventas_bronze")

sin_solape = bronze.where("hoja = '2010-2011' OR fecha < '2010-12-01'")
unicas = sin_solape.drop("hoja").dropDuplicates()
productos = unicas.withColumn("producto", F.upper(F.trim("producto"))).where(
    F.col("producto").rlike("^[0-9]{5}[A-Z]*$")
)
ventas = productos.where("factura RLIKE '^[0-9]+$' AND cantidad > 0 AND precio > 0")

canceladas = (
    productos.where("factura LIKE 'C%' AND cantidad < 0 AND cliente IS NOT NULL")
    .select(
        F.col("cliente").alias("c_cliente"),
        F.col("producto").alias("c_producto"),
        (-F.col("cantidad")).alias("c_cantidad"),
        F.col("fecha").alias("c_fecha"),
    )
    .distinct()
)
silver = ventas.join(
    canceladas,
    (F.col("cliente") == F.col("c_cliente"))
    & (F.col("producto") == F.col("c_producto"))
    & (F.col("cantidad") == F.col("c_cantidad"))
    & (F.col("c_fecha") >= F.col("fecha"))
    & (F.col("c_fecha") <= F.col("fecha") + F.expr("INTERVAL 7 DAYS")),
    "left_anti",
)
silver.write.mode("overwrite").option("overwriteSchema", "true").saveAsTable("ventas_silver")

# COMMAND ----------

pasos = [
    ("1. Datos originales", bronze),
    ("2. Sin días repetidos entre hojas", sin_solape),
    ("3. Sin duplicados exactos", unicas),
    ("4. Solo productos", productos),
    ("5. Solo ventas válidas", ventas),
    ("6. Sin ventas anuladas", spark.table("ventas_silver")),
]
calidad = [(nombre, df.count()) for nombre, df in pasos]
spark.createDataFrame(calidad, "paso STRING, filas LONG").write.mode("overwrite").saveAsTable(
    "calidad"
)
for nombre, filas in calidad:
    print(f"{nombre:<36}{filas:>12,}")

# COMMAND ----------

# Pruebas de calidad: si una falla, el pipeline se detiene.
malas = spark.table("ventas_silver").where(
    "cantidad <= 0 OR precio <= 0 OR fecha IS NULL OR producto IS NULL"
)
assert malas.count() == 0, "Hay ventas inválidas en silver"
