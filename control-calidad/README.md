# Control de calidad de laboratorio

Reglas de Westgard con dos controles diarios. Demo: [¿Puedo entregar los resultados de hoy?](https://kevinsiq.github.io/lab/control-de-calidad/)

| Forma de revisar | Falsas alarmas cada 100 días | Ve un corrimiento de 1,5 DE en 5 días |
|---|---|---|
| Solo ±2 DE | 8,9 | 97 % |
| Solo ±3 DE | 0,5 | 50 % |
| Cinco reglas juntas | 1,8 | 93 % |

Simulación de 40.000 equipos. Los datos del ejemplo son inventados.

```bash
pip install numpy
python reglas.py             # crea el ejemplo y mide las reglas
python reglas.py datos.csv   # revisa tu archivo: día;control 1;control 2
```

Reglas: https://www.westgard.com/westgard-rules.html
