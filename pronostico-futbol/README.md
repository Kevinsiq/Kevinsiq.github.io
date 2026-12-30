# ¿Quién gana el partido?

Probabilidad de cada resultado en las ligas inglesa y española, solo con goles. Demo: [¿Quién gana el partido?](https://kevinsiq.github.io/lab/quien-gana/)

| En 760 partidos de 2025-26 | Pérdida logarítmica | Aciertos |
|---|---|---|
| Modelo | 1,005 | 50,4 % |
| Frecuencias históricas | 1,069 | 45,8 % |

La mejora en pérdida logarítmica va de 0,039 a 0,089 (IC 95 %).

```bash
pip install numpy pandas scipy scikit-learn
python modelo.py carpeta_con_los_json
```

## Datos

[openfootball/football.json](https://github.com/openfootball/football.json), dominio público (CC0). Usa los archivos `en.1.json` y `es.1.json` de 2020-21 a 2025-26, guardados como `2020-21.en.1.json`, `2020-21.es.1.json`, etc.
