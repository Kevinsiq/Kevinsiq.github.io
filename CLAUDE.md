# Instrucciones para Claude (sesiones futuras)

Sitio personal de Kevin Iza: Astro + MDX, estático, publicado en GitHub Pages (https://kevinsiq.github.io). Español en `/`, inglés en `/en/`.

## Cómo trabajar

- Responde en español, directo, con decisiones y no con menús de opciones. Kevin no es desarrollador web: explica en 1–2 líneas qué hiciste y qué le toca hacer.
- Trabajo **por fases** (ver `ROADMAP.md`). Al terminar una fase: resumen, cómo verlo en local, qué decidir y qué datos faltan. No avances sin "aprobado".
- Una rama por fase (`fase-N-nombre`), commits pequeños en español (Conventional Commits) y un Pull Request hacia `main`. Nunca hagas push directo a `main`, `--force` ni reescritura de historia.
- Antes de un PR: `npm run verify` (formato, lint, tipos, build, enlaces internos y privacidad).
- Guía para Kevin sobre cómo publicar artículos y actualizar Now: `docs/publicar-articulo.md`. Si cambias el esquema del blog, actualízala.
- Sin atribución de Claude: nada de `Co-Authored-By` en commits ni "Generated with Claude Code" en PRs.

## Reglas de contenido (innegociables)

- **R1.** No inventes datos, métricas, logros, publicaciones, certificaciones, clientes ni fechas. Si falta algo, escribe `[POR CONFIRMAR]` y pregunta. La fuente es `FACTS.md` más lo que Kevin diga.
- **R2.** Cada proyecto lleva una madurez honesta: Demostrado, En desarrollo o Concepto.
- **R3.** No publiques el nombre del empleador actual ni de sus clientes. Los proyectos del trabajo van con nombres genéricos y datos sintéticos, y cualquier métrica del trabajo requiere aprobación explícita.
- **R4.** (Actualizada en dic 2026 por decisión de Kevin.) Kobalytics es su consultoría propia y se muestra en `/kobalytics/`: servicios, casos (proyectos con `origin: kobalytics`) y demos del Lab. Nunca se mezcla con datos, ideas concretas ni clientes de su empleo actual (Kevin firmó un acuerdo de confidencialidad). Solo se publican casos de clientes con su permiso.
- **R5.** Sin teléfono, dirección ni documentos personales. Contacto público: correo, LinkedIn y GitHub. Única excepción (dic 2026, aprobada por Kevin): el botón de WhatsApp de Kobalytics en `/kobalytics/` (`src/data/kobalytics.ts`, permitido en `scripts/privacy.config.mjs`).
- **R6.** Hay un evento/hackathon que no se muestra (también en la lista privada).
- **R7.** Solo herramientas y hosting gratuitos.
- **R8.** Sin cookies de seguimiento. Analítica solo si es respetuosa de la privacidad y con aprobación.
- **R9.** Nunca subas secretos, tokens ni datos reales de empresa.
- **R11.** No clones ni copies sitios ajenos (código, texto, imágenes ni diseño casi idéntico). Estudiar principios sí; ver `docs/estudio-referencias.md`.
- **R12.** El borrador de Stitch es solo insumo visual, no fuente de contenido.
- No digas que Kevin obtuvo la maestría: terminó las materias y la tesis está en espera de defensa.
- Su título es Ingeniero Estadístico (en inglés: BSc in Statistical Engineering), no "B.Eng." ni "Data Scientist & ML Engineer". Los roles a los que aspira se rotulan como objetivo.
- Azure, MLOps y MLflow solo pueden aparecer bajo "Aprendiendo".

## Privacidad

- `source-material/` y `.privacy-terms.local` están en `.gitignore` y nunca se suben.
- El material fuente privado (CV completo, notas con nombres reales) vive en el repo **privado** `Kevinsiq/plataforma-privado`. Clónalo dentro de `source-material/` cuando haga falta.
- `npm run privacy` revisa el código y `dist/` contra la lista privada de términos (archivo local `.privacy-terms.local` o secret `PRIVACY_TERMS` en Actions) y contra patrones genéricos (teléfonos, tokens). Si falla, el despliegue se bloquea. Nunca imprimas ni escribas esos términos en archivos públicos ni en logs.

## Diseño

Editorial y sobrio: listas con fecha en vez de tarjetas, una columna de lectura (~68ch), y la paleta de Kobalytics en todo el sitio (dic 2026): noche `#08131f`, acero `#5f7f98`, niebla `#aebdc9` y hielo `#e8eff3`; modo claro con los tonos suaves y modo oscuro sobre azul noche, con un solo acento (`--accent`). IBM Plex Sans/Mono autoalojadas, sin llamadas externas. Anton, Bebas Neue y Playfair cursiva, más el logo (`src/components/KobalyticsLogo.astro`), solo en `/kobalytics/`. Las páginas internas usan `src/components/PageHero.astro`: el título grande sobre brillo azul de la portada. Tokens en `src/styles/tokens.css`; muestra viva en `/design/`.

## Mapa del código

- `src/i18n/ui.ts`: textos de interfaz, helpers de idioma y lista de secciones (`ready` controla qué aparece en el menú).
- `src/i18n/site.ts`: datos públicos de contacto y código de GoatCounter (`analytics.goatcounter`; vacío = sin analítica). El contador está en `src/components/Analytics.astro` (sin cookies, respeta No rastrear/GPC, no cuenta en local) y el aviso en `/privacidad/`.
- `src/data/cv.ts`: datos del CV web (ES/EN), tomados solo de `FACTS.md`. La bio está en `src/content/paginas/<es|en>/`.
- `src/content.config.ts`: colecciones (proyectos, investigacion, lab, blog, now, paginas) con esquemas Zod. El build falla si se rompen las reglas: proyecto del trabajo sin `syntheticData: true`, cifras del trabajo sin `metricsApproved: true`, concepto con métricas o ejemplo cuyo título no empieza por EJEMPLO/EXAMPLE.
- Contenido en `src/content/<colección>/<es|en>/<slug>.md(x)`. La versión ES y la EN comparten `translationKey`.
- Las entradas con `example: true` solo se ven en `npm run dev` (o con `PUBLIC_SHOW_EXAMPLES=1`); nunca en el sitio publicado.
- `src/lib/`: taxonomía (madurez, dominios, etiquetas de estado), rutas por idioma y helpers de contenido.
- `src/components/LineChart.astro` y `Flow.astro`: gráficas SVG generadas en el build (con tabla de datos y tooltip ligero) y diagramas de flujo en HTML. Colores de series en `--series-1/2` (validados para daltonismo en claro y oscuro).
- `src/lib/synthetic.ts`: datos SINTÉTICOS con semilla fija para las gráficas de proyectos del trabajo. Nunca uses datos reales del trabajo.
- `src/views/`: plantillas de listado y detalle compartidas por las rutas ES y EN de `src/pages/`.
- Una sección aparece en el menú y en el sitemap solo cuando su `ready` es `true` en `src/i18n/ui.ts`; mientras tanto sus páginas llevan `noindex`.
- `src/layouts/Base.astro`: `<head>`, hreflang, Open Graph (`image`), JSON-LD (`jsonLd`), RSS, tema y estructura. `searchable={false}` saca una página del índice de búsqueda.
- `src/lib/og.ts` + `src/pages/og/[...path].png.ts`: imágenes sociales (1200×630) generadas en el build con satori y sharp.
- `src/lib/schema.ts`: JSON-LD (Person en inicio y Sobre mí, BlogPosting en artículos). `src/lib/feed.ts`: RSS ES (`/rss.xml`) y EN (`/en/rss.xml`).
- Búsqueda: Pagefind indexa `dist/` después del build (`npm run build`); `src/views/SearchView.astro` es la interfaz. En `npm run dev` la búsqueda no funciona: usa `npm run build && npm run preview`.
- `src/components/`: Header, Nav, Footer, ThemeToggle, LanguageSwitch, Maturity.
- `scripts/check-privacy.mjs` + `scripts/privacy.config.mjs`: chequeo de privacidad.
- `.github/workflows/deploy.yml`: formato, lint, tipos, build, privacidad, Lighthouse (95+) y despliegue a Pages desde `main`.
- Demos de Kobalytics (`src/data/demos.ts`: rutas, textos y servicios que ofrecen; `src/views/DemoView.astro`: la página). Todo se calcula en el navegador, sin subir nada, y los ejemplos son sintéticos.
  - Ventas: `src/lib/checkup.ts` (cálculo), `checkup-view.ts` (textos y dibujo) y `SalesCheckup.astro`. Lee .xlsx/.csv; los nombres del archivo se escapan siempre.
  - Pronósticos: `src/lib/arena.ts` (nueve modelos, prueba en el tiempo y rango conforme; comprobado contra statsmodels) y `arena-view.ts`. El ejemplo son ventas reales y públicas.
  - Tesis: `src/lib/decisions.ts` (cálculo, comprobado contra SciPy), `decisions-view.ts` y `QuickDemo.astro`. Estilos comunes en `src/styles/demo.css`.
- `/explora/` (`src/data/explora.ts` y `src/views/ExploreView.astro`): los proyectos por área y por profesión. Agrega un proyecto en `works` y su id en las puertas donde aplique; una puerta sin proyectos no se muestra. Los tres de arriba («Empieza por estos tres») están en `featured`. El Lab no está en el menú: se entra desde Explora.
- Pipeline (Lab): el real está en `pipeline-ventas/` (pandas, con pruebas); `src/lib/pipeline.ts` aplica las mismas reglas en el navegador. Si cambias una regla, cámbiala en los dos.
- Riesgo de crédito (Lab): `riesgo-credito/modelo.py` entrena y escribe `src/data/credito-demo.json`; `src/lib/credit.ts` y `credit-view.ts` lo usan en el navegador.
- Unir nombres (Lab): `unir-nombres/unir.py` y `src/lib/match.ts` tienen las mismas reglas; si cambias una, cámbiala en los dos. Causa y efecto: `causa-efecto/` y `src/lib/policy.ts`. Fútbol: `pronostico-futbol/` y `src/lib/football.ts`. Los tres escriben su JSON en `src/data/`. Los datos descargados no se suben.
- Control de calidad de laboratorio (Lab): `control-calidad/reglas.py` y `src/lib/control.ts` tienen las mismas reglas; si cambias una, cámbiala en los dos.
- Hojas de fréjol (Lab): `hojas-frejol/modelo.py` entrena y escribe `public/modelos/hojas.bin` y `src/data/hojas-demo.json`; `src/lib/leaf-net.ts` calcula la red en el navegador, sin librerías. Después de entrenar, corre también `pruebas.py` y `ejemplos.py`.
- Pegar una tabla (Lab): `PasteDemo.astro` sirve a cinco demos (`src/lib/paste-demos.ts`): examen (`exam.ts`, `analisis-examen/`), cuestionario (`scale.ts`, `analisis-cuestionario/`), cursos (`courses.ts`, `comparar-cursos/`), opiniones (`opinions.ts`, `opiniones/`) y pagos raros (`odd.ts`, `transacciones-raras/`). Cada par TS y Python hace las mismas cuentas: si cambias una, cámbiala en los dos. Estadística común en `src/lib/stats.ts`.
- Aviso temprano (Lab): `aviso-temprano/modelo.py` escribe `src/data/aviso-demo.json`; lo muestra `src/lib/warning.ts`.
- Demos con pocos controles (Lab): `FormDemo.astro` sirve a siete (`src/lib/form-demos.ts`): caja (`cash.ts`, `flujo-de-caja/`), vigilancia de un modelo (`monitor.ts`, `modelo-vigilado/`), tipos de clientes (`customers.ts`) y compras juntas (`basket.ts`), estos dos con `clientes-y-compras/`, máquina que avisa (`machine.ts`, `maquina-avisa/`), canales (`channels.ts`, `canales-de-venta/`) y fallos del pipeline (`steps.ts`, `pipeline-ventas/fallas.py`).
- Pronóstico diario: `pronostico-diario/` (ver su README). La tarea `.github/workflows/pronostico.yml` guarda los resultados en la rama `pronostico-datos`; no la borres ni la edites a mano. La página `/lab/pronostico-diario/` (`src/lib/live.ts` y `LiveForecast.astro`) la lee en el navegador. Si cambias `datos.py` o `diario.py`, corre `pruebas.py` y `pruebas_diario.py`.
- Red neuronal en vivo (Lab): `src/lib/net.ts` y `NetDemo.astro` entrenan en el navegador; `red-en-vivo/red.py` hace lo mismo con PyTorch.
- Revisar un archivo (Lab): `auditar-archivo/auditar.py` y `src/lib/audit.ts` tienen las mismas reglas; si cambias una, cámbiala en los dos. La lectura de .xlsx/.csv es común: `src/lib/read-table.ts`.
- Guía de tesis (`/aprende/que-prueba-uso/`): `guia-tesis/ejemplos.py` resuelve los ejemplos y `guia-tesis/pdf.py` arma los PDF de `public/guias/`. Textos en `src/data/guia-tesis-textos.json`.
- Taller de tesis (`/kobalytics/taller-de-tesis/`, solo en español): precio, fechas y duración en `src/data/taller.json`, que Kevin edita en `/admin/`. Sin precio y fechas la página solo reúne interesados; nunca los inventes. El temario está en el repo privado (`taller/temario.md`).
- Números y piezas comunes de los demos: `src/lib/format.ts` y `calibration.ts`; la clase `broad` de `demo.css` los hace anchos.
- Testimonios: `src/data/testimonios.json`, solo reales y con permiso marcado; la sección aparece cuando hay al menos uno.
- `/admin/` (`src/pages/admin/`, `src/admin/config.ts`): panel Sveltia CMS para que Kevin edite CV, precios y textos. Guarda commits directos en `main` con el token de Kevin (solo en su navegador). Si agregas un campo a `src/data/cv.json` o `precios.json`, agrégalo también en `src/admin/config.ts`.
