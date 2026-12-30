# ¿Qué pago es raro?

Demo: [pagos-raros](https://kevinsiq.github.io/lab/pagos-raros/). Cuatro reglas para ordenar la revisión de pagos. En 300 libros inventados encontraron el 97 % de los problemas plantados; revisar los montos más grandes, el 34 %.

```bash
pip install numpy pandas openpyxl
python raras.py pagos.csv                      # fecha;proveedor;monto
python raras.py                                # crea el ejemplo y mide las reglas
python ventas_reales.py "Online Retail.xlsx"   # prueba con ventas reales
```

Las mismas reglas están en `src/lib/odd.ts`. Datos: Chen, D. (2015), [Online Retail](https://doi.org/10.24432/C5BW33), UCI Machine Learning Repository (CC BY 4.0).
