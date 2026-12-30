# Pronóstico diario

Pronostica la temperatura máxima de mañana en el aeropuerto de Quito (Tababela, 2.386 m). **En desarrollo:** por ahora están los datos y las dos reglas simples que un modelo tendrá que vencer.

```
pip install pandas numpy
python datos.py     # baja el historial (11 MB) y lo limpia
python reglas.py    # mide las dos reglas y escribe reglas.json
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

El modelo se elegirá con el primer año. El segundo se usará una sola vez, para informar el resultado.
