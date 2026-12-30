# Riesgo de crédito explicado

¿A quién conviene ampliarle el crédito, y cómo se lo explicas a quien le dices que no? Demo: [¿Le darías crédito?](https://kevinsiq.github.io/lab/riesgo-de-credito/)

| En 11.986 clientes de prueba | AUC (IC 95 %) | Ganancia* |
|---|---|---|
| Tarjeta de puntaje, 5 hábitos | 0,762 (0,752 a 0,773) | 2.457 |
| Modelo complejo (gradient boosting) | 0,778 (0,768 a 0,789) | 2.629 |
| Regla simple: sin atrasos en 6 meses | | 2.206 |
| Aprobar a todos | | −3.926 |

*En «clientes que pagan»: +1 por cada uno que paga y −5 por cada uno que no. El 5 es un supuesto.

El modelo complejo es mejor, por poco. Elegí la tarjeta porque cada decisión se puede explicar y revisar.

Sexo, edad, estado civil y educación no entran al modelo. Se usan al final para comprobar si se equivoca más con algún grupo.

```bash
pip install pandas scikit-learn xlrd
python modelo.py "default of credit card clients.xls"
```

## Datos

Yeh, I. (2009). *Default of Credit Card Clients*. UCI Machine Learning Repository. https://doi.org/10.24432/C55S3H. Licencia CC BY 4.0. Son 30.000 clientes anónimos de Taiwán, en 2005; se quitaron 35 filas repetidas.
