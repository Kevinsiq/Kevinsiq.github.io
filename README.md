# Kevin Iza

Código fuente de mi sitio personal: **https://kevinsiq.github.io** (español en `/`, inglés en `/en/`).

Ingeniero estadístico. Aquí publico proyectos con su etiqueta de madurez honesta, mi investigación y un blog de análisis de datos.

## Cómo está hecho

- [Astro](https://astro.build) + MDX, 100 % estático, publicado en GitHub Pages con GitHub Actions.
- Sin cookies, sin rastreo y sin llamadas a servicios externos: tipografía IBM Plex autoalojada, gráficas SVG generadas en el build y búsqueda local con [Pagefind](https://pagefind.app).
- Bilingüe (ES/EN) con `hreflang`, RSS por idioma, sitemap, imágenes sociales generadas en el build y datos estructurados (schema.org).
- Los proyectos de mi trabajo usan nombres genéricos y **datos sintéticos**; ninguna cifra de la empresa se publica sin aprobación.

## Calidad en cada cambio

Cada Pull Request pasa por el mismo flujo antes de publicarse (`.github/workflows/deploy.yml`):

1. Formato (Prettier) y lint (ESLint).
2. Tipos (`astro check`) y build.
3. Enlaces internos rotos (`scripts/check-links.mjs`).
4. Chequeo de privacidad (`scripts/check-privacy.mjs`): bloquea el despliegue si aparece un término privado, un teléfono o un token.
5. Lighthouse CI: 95 o más en rendimiento, accesibilidad, buenas prácticas y SEO.

Solo los cambios fusionados en `main` se publican.

## Trabajar en local

Requiere Node.js (versión LTS actual).

```sh
npm install
npm run dev       # servidor de desarrollo en http://localhost:4321 (muestra también el contenido de EJEMPLO)
npm run verify    # formato, lint, tipos, build, enlaces y privacidad
npm run preview   # sirve la versión compilada (aquí sí funciona la búsqueda)
```

## Estructura

| Ruta                       | Qué hay                                                                 |
| -------------------------- | ----------------------------------------------------------------------- |
| `src/content/`             | Contenido en Markdown/MDX: proyectos, investigación, blog, now, páginas |
| `src/data/cv.ts`           | Datos del CV web                                                        |
| `src/i18n/`                | Textos de interfaz y datos públicos de contacto                         |
| `src/views/`, `src/pages/` | Plantillas y rutas ES/EN                                                |
| `src/components/`          | Componentes (gráficas, diagramas, navegación)                           |
| `scripts/`                 | Chequeos de privacidad y de enlaces                                     |
| `docs/`                    | Guías: [cómo publicar un artículo](docs/publicar-articulo.md)           |

## Licencia

- **Código:** [MIT](LICENSE). Puedes reutilizarlo libremente manteniendo el aviso de copyright.
- **Contenido** (textos, análisis, artículos, proyectos, CV e imágenes; `src/content/`, `src/data/` y `FACTS.md`): todos los derechos reservados. Para reutilizarlo, escríbeme a keviniq.97@gmail.com.
