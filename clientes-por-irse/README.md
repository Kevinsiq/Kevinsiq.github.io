# Clientes por irse: a quién llamar primero

**Pregunta:** de los clientes activos, ¿quiénes dejarán de comprar en los próximos 90 días y a quiénes conviene contactar si solo se alcanza al 20 %?

## Resultado

Tres pruebas en el tiempo. En cada fecha, el modelo aprende solo con lo anterior.

| Fecha | Clientes activos | Se fueron | AUC del modelo | AUC de la regla simple |
|---|---|---|---|---|
| 14 mar 2011 | 3.344 | 57,3 % | 0,769 | 0,762 |
| 12 jun 2011 | 2.631 | 50,1 % | 0,776 | 0,755 |
| 10 sep 2011 | 2.787 | 38,2 % | 0,774 | 0,752 |

Regla simple: ordenar por menos compras en el último año.

Del gasto anual de quienes se fueron, parte que alcanza cada lista (20 % de los clientes):

| Fecha | Solo gasto | Días sin comprar × gasto | **Modelo × gasto** | Mejora frente a la segunda (IC 95 %) |
|---|---|---|---|---|
| 14 mar 2011 | 42,3 % | 44,2 % | **48,5 %** | -2,3 a 9,1 puntos |
| 12 jun 2011 | 40,3 % | 39,8 % | **49,4 %** | 4,7 a 16,0 puntos |
| 10 sep 2011 | 34,2 % | 38,6 % | **44,4 %** | 2,1 a 10,0 puntos |

- La regresión logística y gradient boosting rinden casi igual; se usa la logística por ser más simple.
- Los intervalos salen de 1.000 remuestreos (bootstrap) de clientes.
- En septiembre las probabilidades salen altas (51 % estimado, 38 % real), probablemente por la temporada de Navidad: hay que recalibrarlas.
- Predecir quién se va no prueba que contactarlo lo retenga. Eso requiere un experimento.

## Ejecutarlo

```
pip install pandas scikit-learn
python modelo.py carpeta_con_los_csv
```

Los CSV se preparan con [`preparar_datos.py`](../pronostico-demanda-databricks/preparar_datos.py). Los resultados completos quedan en `resultados.json`.

`exportar_demo.py` genera los datos del [juego contra el modelo](https://kevinsiq.github.io/lab/le-ganas-al-modelo/).

## Datos

Chen, D. (2019). *Online Retail II*. UCI Machine Learning Repository. https://doi.org/10.24432/C5CG6D. Licencia CC BY 4.0.
