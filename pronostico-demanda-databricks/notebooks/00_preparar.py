# Databricks notebook source
# MAGIC %md
# MAGIC # 0. Preparar el espacio
# MAGIC Crea el esquema `demanda` y el volumen `archivos`. Se ejecuta una sola vez.
# MAGIC Después, sube `ventas_2009_2010.csv.gz` y `ventas_2010_2011.csv.gz` a ese volumen.

# COMMAND ----------

spark.sql("CREATE SCHEMA IF NOT EXISTS workspace.demanda")
spark.sql("CREATE VOLUME IF NOT EXISTS workspace.demanda.archivos")
print("Listo. Sube los dos archivos a: Catalog > workspace > demanda > archivos")
