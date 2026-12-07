# Estudio de referencias (Fase 2)

Objetivo: extraer **principios** de sitios personales de personas reconocidas en ML y datos. No se copia texto, código, imágenes ni diseño (regla R11). Revisado el 2026-12-07 leyendo la portada y, cuando existía, una página interna de cada sitio.

Limitación: la revisión se hizo sobre el contenido de las páginas, no sobre su CSS. Por eso las observaciones son de **estructura y jerarquía**, no de tipografía ni color exactos.

| #   | Sitio                        | Tipo                                                     |
| --- | ---------------------------- | -------------------------------------------------------- |
| 1   | https://karpathy.ai          | Página personal mínima, tipo hub                         |
| 2   | https://lilianweng.github.io | Blog técnico de notas largas                             |
| 3   | https://eugeneyan.com        | Blog técnico con archivo grande y páginas de orientación |
| 4   | https://huyenchip.com        | Sitio de autora: blog, libros, eventos                   |
| 5   | https://juliasilge.com       | Blog de ciencia de datos con portada de presentación     |

## 1. karpathy.ai

- **Qué hace bien:** una sola página larga, sin menú. Identidad en una línea y, enseguida, una línea de tiempo con años: credibilidad en segundos. Escritos y proyectos como **listas** con fecha, no como tarjetas.
- **Principio para mi sitio:** en Sobre mí y en el CV web, una línea de tiempo sobria (año · cargo · una o dos frases). Listas con fecha en formato mes/año.

## 2. lilianweng.github.io

- **Qué hace bien:** los artículos muy largos se vuelven navegables con un índice con anclas, el tiempo de lectura arriba, enlace permanente en cada encabezado y referencias autor-año. Sin barra lateral.
- **Principio:** plantilla de artículo y de proyecto con índice automático, tiempo de lectura y encabezados enlazables. Las figuras llevan pie con la fuente de los datos (en mi caso, "datos sintéticos" cuando corresponda).

## 3. eugeneyan.com

- **Qué hace bien:** frente a un archivo enorme, una página de orientación ("por dónde empezar") agrupa los temas clave. Cada artículo abre con un resumen enlazado a sus secciones.
- **Principio:** cuando haya suficiente contenido (Fase 6), una página "Empieza aquí" con 3–4 temas. Proyectos y artículos abren con un resumen de pocas líneas.

## 4. huyenchip.com

- **Qué hace bien:** la propuesta de valor cabe en una frase en la parte superior. El listado del blog es denso (fecha a la izquierda + título), escaneable incluso con cientos de entradas, y tiene RSS visible.
- **Principio:** la portada dice en una frase qué hago y hacia dónde voy. Listados con fecha en columna fija y título; el RSS siempre visible.

## 5. juliasilge.com

- **Qué hace bien:** portada con nombre, rol, un párrafo de bio y **un solo** llamado a la acción. El blog da identidad a cada entrada con imagen de portada.
- **Principio:** un único llamado a la acción en la portada. En vez de una foto por entrada, usaré la imagen social generada en build (Fase 6) para no cargar el listado.

## Patrones comunes y decisiones

1. **Portada corta:** identidad, propuesta en una o dos frases y listas de contenido reciente. Nada de hileras de KPIs.
2. **Listas antes que tarjetas.** Los cinco sitios priorizan texto con fecha; esto confirma que hay que descartar la grilla de tarjetas del borrador de Stitch.
3. **El contenido manda:** columna de lectura única y sin barras laterales.
4. **Páginas internas con estructura:** índice, metadatos al inicio y referencias. Para proyectos: problema → datos → método → resultado → límites.
5. **Patrones de la guía no vistos en estos cinco** (filtros por herramienta, trabajo confidencial rehecho con datos sintéticos): se aplican igual. Filtro por dominio en Proyectos (Fase 5) y etiqueta explícita "datos sintéticos" en cada figura derivada del trabajo.
