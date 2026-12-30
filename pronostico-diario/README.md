# Pronóstico diario

Pronostica la temperatura máxima de mañana en el aeropuerto de Quito (Tababela, 2.386 m). **En desarrollo:** el modelo ya está elegido y probado con el historial; falta que corra solo cada tarde.

```
pip install pandas numpy scikit-learn
python datos.py     # baja el historial (11 MB) y lo limpia
python reglas.py    # mide las dos reglas y escribe reglas.json
python modelos.py   # compara los cuatro candidatos y escribe modelos.json
python pruebas.py
```

## Datos

123.477 reportes, casi uno por hora, del 19 de febrero de 2013 al 24 de agosto de 2025. Un día cuenta si tiene al menos 20 horas y le falta como mucho una entre las 10:00 y las 16:00. Cumplen 4.312 de 4.570. La temperatura llega en grados enteros.

Fuente: NOAA, National Centers for Environmental Information, Global Hourly, estación 84072599999. Es de dominio público. NOAA no respalda este proyecto. Los datos no se suben al repositorio.

## Las reglas

| Error medio, en grados  | Año para elegir | Año para probar |
| ----------------------- | --------------- | --------------- |
| Igual que hoy           | 1,78            | 1,51            |
| Lo normal para la fecha | 2,15            | 1,59            |

El primer año va del 25 de agosto de 2023 al 24 de agosto de 2024 (329 días) y el segundo termina el 24 de agosto de 2025 (328 días). En el segundo no se puede decir cuál regla es mejor: la diferencia es de −0,08 grados, con intervalo del 95 % entre −0,32 y 0,15.

## Los modelos

A las 18:00 se conocen la máxima y la mínima de hoy, la temperatura y la humedad de la tarde, las máximas de los días previos y la época del año. Con eso se pronostica mañana. Cada mes se entrena de nuevo, solo con días anteriores.

| Año para probar (328 días) | Error medio | Acierta a 1 grado | El rango del 80 % acertó |
| -------------------------- | ----------- | ----------------- | ------------------------ |
| Igual que hoy              | 1,52        | 57 %              | 92 %                     |
| Lo normal para la fecha    | 1,59        | 56 %              | 87 %                     |
| **Regresión**              | **1,27**    | **67 %**          | **85 %**                 |
| Árboles                    | 1,28        | 67 %              | 86 %                     |

- **Se elige la regresión.** En el año para elegir empató con los árboles (1,58 y 1,56 grados; el intervalo de la diferencia incluye el cero). Ante un empate, la más simple. Esa regla se fijó antes de mirar el año para probar.
- **Falla 0,25 grados menos que «igual que hoy»,** con intervalo del 95 % entre 0,12 y 0,36.
- **El rango salió algo ancho:** acertó el 85,1 % cuando prometía el 80 %. En el año para elegir acertó el 76,4 %.

## Límites

- El historial termina en agosto de 2025. No se sabe cómo le habría ido en 2026.
- No usa satélites ni modelos de la atmósfera. No reemplaza a un servicio meteorológico.
- Mide en el aeropuerto, no en la ciudad de Quito.

El año para probar se usó una sola vez. Si se cambia el modelo por lo que salió ahí, deja de ser una prueba.
