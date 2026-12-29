# Cómo publico un artículo (sin instalar nada)

Todo se hace desde el navegador, en GitHub. Tiempo: unos 10 minutos más lo que tardes en escribir.

## 1. Crea el archivo

1. Abre el repositorio: https://github.com/Kevinsiq/Kevinsiq.github.io
2. Entra a la carpeta `src/content/blog/es/`.
3. Pulsa **Add file → Create new file**.
4. Nombre del archivo: el "slug" de la URL, en minúsculas, sin tildes ni espacios, terminado en `.md`. Ejemplo: `lecciones-de-mi-primer-pronostico.md` → se publicará en `kevinsiq.github.io/blog/lecciones-de-mi-primer-pronostico/`.

## 2. Pega esta plantilla y complétala

```md
---
title: Título del artículo
summary: Una o dos frases (entre 10 y 300 caracteres) que dicen de qué trata y qué aprende quien lo lea.
translationKey: lecciones-primer-pronostico
date: 2027-01-15
tags: [pronóstico, divulgación]
social: 'Versión corta para LinkedIn u otras redes (máximo 280 caracteres).'
---

Primer párrafo: la pregunta y la respuesta corta.

## Un subtítulo

Texto normal. **Negrita**, _cursiva_, [un enlace](https://ejemplo.com).

- Una lista
- de puntos
```

Qué significa cada campo:

| Campo            | Para qué sirve                                                           |
| ---------------- | ------------------------------------------------------------------------ |
| `title`          | Título visible, de la pestaña y de la imagen para redes.                 |
| `summary`        | Resumen del listado, de Google y del RSS. Entre 10 y 300 caracteres.     |
| `translationKey` | Une la versión en español con la inglesa. Usa el mismo valor en las dos. |
| `date`           | Fecha de publicación, formato `AAAA-MM-DD`.                              |
| `tags`           | Etiquetas entre corchetes, separadas por comas.                          |
| `social`         | (Opcional) Texto listo para copiar en redes.                             |
| `draft: true`    | (Opcional) Agrégalo si quieres subirlo sin publicarlo todavía.           |
| `updated`        | (Opcional) Fecha de la última actualización importante.                  |

Con 3 o más subtítulos `##`, el artículo muestra un índice automático.

## 3. Guarda en una rama nueva y abre un Pull Request

1. Pulsa **Commit changes…**
2. Mensaje: `feat: artículo sobre …`
3. Elige **Create a new branch for this commit and start a pull request** → **Propose changes** → **Create pull request**.
4. Espera unos minutos a que el chequeo automático termine en verde. Si sale en rojo, abre el detalle: casi siempre es un campo mal escrito (por ejemplo, un `summary` demasiado corto) o un enlace roto.
5. Pulsa **Merge pull request**. Unos minutos después el artículo está en línea, en el RSS, en la búsqueda y con su imagen para redes.

## 4. (Opcional) Versión en inglés

Repite lo mismo en `src/content/blog/en/`, con el mismo `translationKey`. El botón "Read in English" del artículo enlazará automáticamente las dos versiones. Si no hay versión en inglés, no pasa nada.

## Antes de publicar: lista de control

- [ ] ¿Todas las cifras son verificables? Nada inventado.
- [ ] ¿Menciona la empresa donde trabajo, sus clientes o datos reales? **No se publican.** Usa nombres genéricos y datos sintéticos.
- [ ] ¿Hay teléfono, dirección o documentos personales? Quítalos.
- [ ] ¿Algún dato del trabajo (métricas, volúmenes)? Solo con aprobación explícita.

Si algo de esto se cuela, el chequeo de privacidad bloquea la publicación, pero la primera línea de defensa eres tú.

## Actualizar la página "Ahora"

Igual que un artículo, pero en `src/content/now/es/` (y `now/en/`), con un archivo por mes, por ejemplo `2027-01.md`:

```md
---
title: Ahora, enero de 2027
summary: En qué estoy trabajando, qué estoy aprendiendo y qué estoy construyendo en enero de 2027.
translationKey: now-2027-01
date: 2027-01-05
---

- **Trabajo:** …
- **Aprendiendo:** …
```

La página muestra siempre el más reciente; los anteriores quedan como historial.

## ¿Gráficas, diagramas o imágenes?

Los artículos en `.mdx` pueden usar las gráficas y diagramas del sitio (mira `src/content/blog/es/como-ordenar-una-ciudad-por-necesidad.mdx`). Si necesitas uno, o una imagen, pídelo en una sesión de trabajo con Claude: es más seguro que editarlo a mano.

## Cambiar los precios de Kobalytics

1. Abre [precios.json en modo edición](https://github.com/Kevinsiq/Kevinsiq.github.io/edit/main/src/data/precios.json) con tu cuenta de GitHub.
2. Cambia solo el número. `null` (sin comillas) muestra «Precio por definir».
3. Pulsa **Commit changes**. El sitio se actualiza en unos 10 minutos, en español e inglés.

Si borras una coma o una comilla, las pruebas fallan y se queda publicada la versión anterior.
