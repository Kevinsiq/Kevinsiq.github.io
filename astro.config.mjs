// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { sections } from './src/i18n/ui.ts';

/** Secciones aún no listas (sin contenido real): fuera del sitemap. */
const hiddenPrefixes = sections
  .filter((s) => !s.ready)
  .flatMap((s) => [s.slug.es, `/en${s.slug.en}`]);

// https://astro.build/config
export default defineConfig({
  site: 'https://kevinsiq.github.io',
  trailingSlash: 'always',
  // CSS dentro del HTML: la página se pinta sin esperar un archivo aparte.
  build: { inlineStylesheets: 'always' },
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
        return path !== '/design/' && !hiddenPrefixes.some((p) => path.startsWith(p));
      },
      i18n: { defaultLocale: 'es', locales: { es: 'es-EC', en: 'en' } },
    }),
  ],
});
