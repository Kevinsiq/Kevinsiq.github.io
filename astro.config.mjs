// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { sections } from './src/i18n/ui.ts';

/** Secciones aún no listas (sin contenido real): fuera del sitemap. */
const hiddenPrefixes = sections
  .filter((s) => !s.ready)
  .flatMap((s) => [s.slug.es, `/en${s.slug.en}`]);

/** Separa en `_panel/` los módulos del navegador que son solo de terceros. */
const panelChunks = {
  name: 'panel-chunks',
  applyToEnvironment: (/** @type {{ name: string }} */ env) => env.name === 'client',
  outputOptions: (/** @type {any} */ options) => ({
    ...options,
    chunkFileNames: (/** @type {{ moduleIds: string[] }} */ chunk) =>
      chunk.moduleIds.length > 0 && chunk.moduleIds.every((id) => id.includes('node_modules'))
        ? '_panel/[name].[hash].js'
        : '_astro/[name].[hash].js',
  }),
};

// https://astro.build/config
export default defineConfig({
  site: 'https://kevinsiq.github.io',
  trailingSlash: 'always',
  // CSS dentro del HTML: la página se pinta sin esperar un archivo aparte.
  build: { inlineStylesheets: 'always' },
  // La librería del panel /admin/ va en su propia carpeta: es código de terceros y el
  // chequeo de privacidad (scripts/privacy.config.mjs) solo excluye esa carpeta.
  vite: { plugins: [panelChunks] },
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname;
        return (
          !['/design/', '/admin/'].includes(path) && !hiddenPrefixes.some((p) => path.startsWith(p))
        );
      },
      i18n: { defaultLocale: 'es', locales: { es: 'es-EC', en: 'en' } },
    }),
  ],
});
