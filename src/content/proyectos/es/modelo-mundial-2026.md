---
title: 'Modelo de probabilidades para el Mundial 2026'
summary: Pipeline de datos y modelo de Poisson que estima, para cada partido del Mundial 2026, la probabilidad de victoria, empate, goles y resultado exacto a partir de más de 50 000 partidos internacionales.
translationKey: modelo-mundial-2026
maturity: en-desarrollo
domain: machine-learning
origin: kobalytics
role: Datos y modelado
period: '2026'
year: 2026
stack: [Python, pandas, SciPy, Parquet, DVC]
tags: [deporte, modelo de Poisson, datos abiertos]
---

Proyecto propio de Kobalytics: un modelo para estimar qué tan probable es cada resultado en los partidos del Mundial 2026.

## Problema

Antes de un partido hay muchas opiniones y pocos números. La pregunta es concreta: con lo que se sabe de cada selección, **¿qué tan probable es que gane, empate o pierda, cuántos goles habrá y cuál es el marcador más probable?**

## Datos

Todo sale de fuentes abiertas, organizadas por capas (bronze, silver y gold):

- **Bronze:** resultados internacionales desde 1872, historia de los Mundiales, goles esperados (xG) de ligas y torneos, eventos de StatsBomb (Copa América 2024, Eurocopa 2024 y Mundial femenino 2023) y datos de jugadores.
- **Silver:** más de 51 000 partidos internacionales normalizados en un solo formato.
- **Gold:** las 48 selecciones y los 72 partidos de la fase de grupos, con la fuerza de ataque y defensa de cada equipo y su forma reciente.

Los archivos se guardan en Parquet (pasaron de 390 MB a 80 MB) y se versionan con DVC.

## Modelo

- Cada selección tiene un **parámetro de ataque y uno de defensa**. Los goles esperados de un partido combinan el ataque de un equipo con la defensa del rival, relativos al promedio del torneo (una versión simplificada del modelo de Dixon-Coles).
- La localía solo se aplica a la selección que juega en su país.
- Con esos goles esperados, una **distribución de Poisson** da la matriz de marcadores posibles y, de ahí, las probabilidades de victoria, empate, más o menos de 2,5 goles, que ambos marquen y los resultados exactos más probables.
- Las probabilidades del modelo se comparan con las implícitas del mercado para ver dónde difieren.

## Estado

En desarrollo: el pipeline de datos y el modelo funcionan para cualquier partido de la fase de grupos. Falta validar el modelo con partidos ya jugados y publicar una versión interactiva.

## Límites

- Poisson supone que los goles de cada equipo son independientes; en la práctica no siempre es así.
- La fuerza de cada selección cambia con las convocatorias y lesiones, que el modelo aún no incluye.
