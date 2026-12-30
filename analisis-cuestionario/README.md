# ¿Mi cuestionario mide lo que creo?

Alfa, omega y número de temas. Demo: [analisis-de-cuestionario](https://kevinsiq.github.io/lab/analisis-de-cuestionario/)

| Ejemplo inventado | Alfa | Temas |
|---|---|---|
| Como viene | 0,58 | 2 |
| Invirtiendo la 3 | 0,73 | 2 |
| Y quitando la 6 | 0,77 | 2 (0,83 y 0,81) |

```bash
pip install numpy scipy
python cuestionario.py             # crea el ejemplo
python cuestionario.py datos.csv   # una persona por fila, separadas por «;»
```
