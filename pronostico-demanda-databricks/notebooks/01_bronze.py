# Databricks notebook source
# MAGIC %md
# MAGIC # 1. Bronze: los datos tal como llegan
# MAGIC Lee los dos archivos con un esquema fijo y anota de qué hoja viene cada fila.
# MAGIC Aquí no se corrige nada: así siempre se puede volver al dato original.

# COMMAND ----------

from pyspark.sql import functions as F

spark.sql("USE workspace.demanda")
CARPETA = "/Volumes/workspace/demanda/archivos"
ESQUEMA = """factura STRING, producto STRING, descripcion STRING, cantidad INT,
             fecha TIMESTAMP, precio DOUBLE, cliente STRING, pais STRING"""


def leer(archivo, hoja):
    return (
        spark.read.option("header", True)
        .option("quote", '"')
        .option("escape", '"')
        .option("multiLine", True)
        .option("timestampFormat", "yyyy-MM-dd HH:mm:ss")
        .schema(ESQUEMA)
        .csv(f"{CARPETA}/{archivo}")
        .withColumn("hoja", F.lit(hoja))
    )


bronze = leer("ventas_2009_2010.csv.gz", "2009-2010").unionByName(
    leer("ventas_2010_2011.csv.gz", "2010-2011")
)
bronze.write.mode("overwrite").option("overwriteSchema", "true").saveAsTable("ventas_bronze")

# COMMAND ----------

# El archivo original tiene 1.067.371 filas: si no coincide, algo se perdió al leer.
filas = spark.table("ventas_bronze").count()
assert filas == 1_067_371, f"Se esperaban 1.067.371 filas y llegaron {filas}"
print("Filas en bronze:", filas)
