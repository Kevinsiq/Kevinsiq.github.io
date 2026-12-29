# Pronóstico de demanda en Databricks

Pipeline de datos y pronóstico semanal de demanda para una tienda en línea, con Spark, SQL y scikit-learn en Databricks Free Edition.

**Pregunta:** ¿cuántas unidades de cada producto se venderán en cada una de las próximas 4 semanas?

## Resultado

Prueba con 6 cortes en el tiempo (24 semanas) y los 200 productos con más demanda:

| Método | Error (WAPE) | Sesgo |
|---|---|---|
| **Modelo por producto** (mediana) | **54,9 %** | -24,3 % |
| Modelo para el total (promedio) | 60,1 % | +2,1 % |
| Promedio de 4 semanas | 61,2 % | -5,1 % |
| Último valor | 77,6 % | +2,7 % |
| Mismo período del año anterior | 93,1 % | +28,7 % |

- El modelo por producto supera al mejor método simple en los 6 cortes: reduce el error cerca de un 10 %.
- Ese modelo **se queda corto en el total**. Para planificar volumen conviene la segunda versión, que en error apenas mejora al promedio de 4 semanas.
- El rango del 80 % cubrió el 77,0 % de los casos en semanas que no se usaron para calcularlo.
- El error es alto porque hay muchos compradores mayoristas con pedidos grandes e irregulares.

## Cómo funciona

| Paso | Notebook | Qué hace |
|---|---|---|
| Bronze | `01_bronze.py` | Carga 1.067.371 filas sin modificarlas |
| Silver | `02_silver.py` | Limpia y registra cuántas filas quita cada regla: quedan 1.000.518 |
| Gold | `03_gold.py` | Demanda semanal por producto, incluidas las semanas sin ventas |
| Modelo | `04_modelo.py` | Backtest, comparación con métodos simples, incertidumbre y pronóstico |

**Hallazgo de calidad:** las dos hojas del archivo original repiten los primeros días de diciembre de 2010 (22.523 filas).

**Contra la fuga de datos:** los productos se eligen solo con ventas anteriores al primer corte, y el modelo nunca ve semanas posteriores a la fecha del corte.

## Límites

- Son datos de 2009 a 2011 de una sola empresa británica.
- La demanda es lo vendido: no se sabe si hubo falta de inventario.
- No hay información de promociones ni de precios futuros.
- Con dos años de historia, la estacionalidad anual se aprende con poca evidencia.

## Datos

Chen, D. (2019). *Online Retail II*. UCI Machine Learning Repository. https://doi.org/10.24432/C5CG6D. Licencia CC BY 4.0. Se cambiaron los nombres de las columnas y el formato (Excel a CSV).

Los datos no están en este repositorio. Para prepararlos, descarga `online_retail_ii.zip` desde la página de UCI, crea la carpeta `datos_para_subir` y ejecuta:

```
python preparar_datos.py online_retail_ii.zip datos_para_subir
```

Necesita `pandas` y `python-calamine`. Los pasos en Databricks están en [PASOS.md](PASOS.md).
