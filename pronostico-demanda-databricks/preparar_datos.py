"""Convierte el Excel de UCI en dos CSV comprimidos, listos para subir a Databricks.

Uso: python preparar_datos.py online_retail_ii.zip datos_para_subir
"""

import io
import sys
import zipfile
from pathlib import Path

import pandas as pd

COLUMNAS = ["factura", "producto", "descripcion", "cantidad", "fecha", "precio", "cliente", "pais"]
origen, destino = Path(sys.argv[1]), Path(sys.argv[2])
excel = io.BytesIO(zipfile.ZipFile(origen).read("online_retail_II.xlsx"))
hojas = pd.read_excel(excel, sheet_name=None, engine="calamine")
for nombre, df in hojas.items():
    df.columns = COLUMNAS
    df["cliente"] = df["cliente"].astype("Int64")
    archivo = destino / f"ventas_{nombre.replace('Year ', '').replace('-', '_')}.csv.gz"
    df.to_csv(archivo, index=False, date_format="%Y-%m-%d %H:%M:%S")
    print(archivo.name, len(df))
