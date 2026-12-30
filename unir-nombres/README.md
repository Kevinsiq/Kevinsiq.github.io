# Unir nombres repetidos

Encuentra el mismo negocio escrito de muchas formas. Demo: [¿Cuántos proveedores tienes de verdad?](https://kevinsiq.github.io/lab/unir-nombres/)

| Letras que se aceptan | Uniones correctas | Repetidos encontrados |
|---|---|---|
| 0 (solo limpiar) | 100 % | 28 % |
| 1 | 100 % | 70 % |
| 2 | 95 % | 91 % |
| 3 | 86 % | 96 % |

Promedio de 20 listas de prueba. El mejor equilibrio (2) se eligió con otras 20; el demo empieza en 1 y manda lo dudoso a revisión, porque unir mal suele costar más. Los nombres son inventados.

```bash
pip install numpy rapidfuzz
python unir.py             # crea la lista, elige y mide
python unir.py lista.txt   # agrupa tu lista, un nombre por línea
```
