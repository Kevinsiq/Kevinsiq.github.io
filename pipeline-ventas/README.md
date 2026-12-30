# Pipeline de ventas por capas

Tres archivos con errores típicos entran; un reporte confiable sale. El demo interactivo está en [¿Cuánto miente un reporte sin limpiar?](https://kevinsiq.github.io/lab/pipeline-de-datos/).

Las ventas son **sintéticas**: las inventa `generar.py` con una semilla fija. Por eso se conoce la respuesta correcta y se puede medir si el pipeline acierta.

```bash
pip install pandas
python generar.py    # crea datos/
python pipeline.py   # bronze, silver y gold, con sus controles
python probar.py     # cuatro pruebas
python fallas.py     # tres accidentes, con y sin protección
```

- **Bronze** copia cada archivo tal como llegó, con el archivo y la fila de origen.
- **Silver** quita repetidas y anuladas, y corrige fechas, decimales y nombres. Lo que no se puede corregir se aparta para que alguien lo revise.
- **Gold** suma por mes y producto.
- **Los controles** detienen el proceso si algo no cuadra.
