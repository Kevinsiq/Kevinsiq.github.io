---
title: 'Web del club Rumiñahui S.C.'
summary: Sitio oficial de un club de fútbol barrial fundado en 1989, con partidos, resultados, tabla, noticias y plantilla, que el propio club actualiza sin programar.
translationKey: web-ruminahui-sc
maturity: demostrado
domain: software
origin: kobalytics
role: Diseño y desarrollo
period: '2026'
year: 2026
stack: [Next.js, TypeScript, sitio estático, Cloudflare Pages]
url: https://ruminahuisc.com/
repo: https://github.com/Kevinsiq/ruminahui-sc
tags: [desarrollo web, deporte]
---

Rumiñahui S.C. es un club de fútbol barrial de El Pedregal, Ecuador, fundado en 1989. Es el club de mi familia y su web oficial es el primer proyecto publicado de Kobalytics.

## Problema

El club necesitaba un lugar propio para publicar el calendario, los resultados, la tabla de la liga, las noticias y la plantilla. Además, quienes lo mantienen no programan: tenía que poder actualizarse sin tocar código.

## Solución

- **Todo el contenido vive en archivos de datos** (partidos, tabla, noticias, jugadores, patrocinadores). Para actualizar la web se edita un archivo y se publica; si un dato queda mal escrito, la publicación avisa en qué archivo está el error.
- **La tabla se calcula sola:** se cargan partidos jugados, goles a favor y en contra, y la web calcula puntos, diferencia de goles y posiciones.
- **El próximo partido** aparece en la portada con cuenta regresiva; al cargar el resultado, pasa solo a "Resultados".
- **Guía de uso** paso a paso para editar cada parte desde GitHub.

## Cómo está hecho

Next.js con TypeScript, exportado como sitio estático y publicado gratis en Cloudflare Pages. Páginas: portada, plantilla, calendario y noticias, cada noticia con su propia página.

## Límites

- Las actualizaciones dependen de que alguien del club edite los archivos; no hay panel de administración.
