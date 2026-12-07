# Instrucciones para Claude (sesiones futuras)

Sitio personal de Kevin Iza: Astro + MDX, estático, publicado en GitHub Pages (https://kevinsiq.github.io). Español en `/`, inglés en `/en/`.

## Cómo trabajar

- Responde en español, directo, con decisiones y no con menús de opciones. Kevin no es desarrollador web: explica en 1–2 líneas qué hiciste y qué le toca hacer.
- Trabajo **por fases** (ver `ROADMAP.md`). Al terminar una fase: resumen, cómo verlo en local, qué decidir y qué datos faltan. No avances sin "aprobado".
- Una rama por fase (`fase-N-nombre`), commits pequeños en español (Conventional Commits) y un Pull Request hacia `main`. Nunca hagas push directo a `main`, `--force` ni reescritura de historia.
- Antes de un PR: `npm run verify` (formato, lint, tipos, build y privacidad).
- Sin atribución de Claude: nada de `Co-Authored-By` en commits ni "Generated with Claude Code" en PRs.

## Reglas de contenido (innegociables)

- **R1.** No inventes datos, métricas, logros, publicaciones, certificaciones, clientes ni fechas. Si falta algo, escribe `[POR CONFIRMAR]` y pregunta. La fuente es `FACTS.md` más lo que Kevin diga.
- **R2.** Cada proyecto lleva una madurez honesta: Demostrado, En desarrollo o Concepto.
- **R3.** No publiques el nombre del empleador actual ni de sus clientes. Los proyectos del trabajo van con nombres genéricos y datos sintéticos, y cualquier métrica del trabajo requiere aprobación explícita.
- **R4.** Hay un proyecto personal privado que no aparece en el sitio, ni en texto, ni en metadatos, ni en código. Su nombre está en la lista privada de términos.
- **R5.** Sin teléfono, dirección ni documentos personales. Contacto público: correo, LinkedIn y GitHub.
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

Editorial y sobrio: listas con fecha en vez de tarjetas, una columna de lectura (~68ch), grises neutros y un solo acento terracota (`--accent`). IBM Plex Sans/Mono autoalojadas, sin llamadas externas. Tokens en `src/styles/tokens.css`; muestra viva en `/design/`.

## Mapa del código

- `src/i18n/ui.ts`: textos de interfaz, helpers de idioma y lista de secciones (`ready` controla qué aparece en el menú).
- `src/i18n/site.ts`: datos públicos de contacto.
- `src/layouts/Base.astro`: `<head>`, hreflang, tema y estructura.
- `src/components/`: Header, Nav, Footer, ThemeToggle, LanguageSwitch, Maturity.
- `scripts/check-privacy.mjs` + `scripts/privacy.config.mjs`: chequeo de privacidad.
- `.github/workflows/deploy.yml`: formato, lint, tipos, build, privacidad, Lighthouse (95+) y despliegue a Pages desde `main`.
