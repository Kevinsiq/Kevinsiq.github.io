# Pronóstico diario

Pronostica la temperatura máxima de mañana en el aeropuerto de Quito (Tababela, 2.386 m). **En desarrollo:** corre solo cada tarde en GitHub Actions; falta mostrarlo en la web.

```
pip install pandas numpy scikit-learn
python datos.py     # baja el historial (11 MB) y lo limpia
python reglas.py    # mide las dos reglas y escribe reglas.json
python modelos.py   # compara los cuatro candidatos y escribe modelos.json
python pruebas.py
python entrenar.py  # entrena con todo el historial y escribe modelo.json
python pruebas_diario.py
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

A las 18:00 se conocen la máxima y la mínima de hoy, la temperatura y la humedad de la tarde, las máximas de los días previos y la época del año. Con eso se pronostica mañana. Para comparar, cada mes se entrenó de nuevo, solo con días anteriores.

| Año para probar (328 días) | Error medio | Acierta a 1 grado | El rango del 80 % acertó |
| -------------------------- | ----------- | ----------------- | ------------------------ |
| Igual que hoy              | 1,52        | 57 %              | 92 %                     |
| Lo normal para la fecha    | 1,59        | 56 %              | 87 %                     |
| **Regresión**              | **1,27**    | **67 %**          | **86 %**                 |
| Árboles                    | 1,27        | 67 %              | 86 %                     |

- **Se elige la regresión.** En el año para elegir empató con los árboles (1,58 y 1,57 grados; el intervalo de la diferencia incluye el cero). Ante un empate, la más simple. Esa regla se fijó antes de mirar el año para probar.
- **Falla 0,25 grados menos que «igual que hoy»,** con intervalo del 95 % entre 0,12 y 0,36.
- **El rango no acertó justo el 80 %:** 76 % en el año para elegir y 86 % en el de probar. Un solo año de errores depende de si fue tranquilo, así que el modelo publicado usa seis.

## Cada tarde

`.github/workflows/pronostico.yml` corre `diario.py` a las 18:17, 19:47, 21:17 y 23:17, hora de Ecuador. Son varios intentos porque GitHub puede arrancar horas tarde. Vale cualquiera antes de las 6:00: siempre usa lo que se sabía a las 18:10, y cada pronóstico guarda la hora en que se hizo.

1. Baja los últimos 30 días del Aviation Weather Center de NOAA.
2. Revisa que el día esté casi completo. Si no, no pronostica.
3. Pone la temperatura real a los días que ya terminaron.
4. Pronostica mañana y guarda todo en la rama `pronostico-datos`. No toca `main` ni la web.

Publica el primer intento que lo logra y los demás no hacen nada. Si ninguno puede, el día queda anotado sin pronóstico, con su motivo, y la tarea sale en rojo. **Un día perdido nunca se rellena después.**

El modelo no se cambia hasta tener 60 días en vivo. Entonces se entrena otro y solo entra si falla menos en esos días.

**Ensayo antes de empezar:** rehíce los 28 días que NOAA aún guardaba (del 2 al 29 de diciembre de 2026). Falló 1,68 grados, frente a 2,00 de «igual que hoy». Es más que en la prueba; en los últimos diez días la temperatura saltó mucho. Ese ensayo no cuenta como pronóstico publicado.

## Límites

- El historial termina en agosto de 2025. No se sabe cómo le habría ido en 2026.
- No usa satélites ni modelos de la atmósfera. No reemplaza a un servicio meteorológico.
- Mide en el aeropuerto, no en la ciudad de Quito.

El año para probar se usó una sola vez para decidir. Después se repitió el cálculo por un arreglo (no usar reportes posteriores a las 18:10) y el error no cambió. Si se cambia el modelo por lo que salió ahí, deja de ser una prueba.
