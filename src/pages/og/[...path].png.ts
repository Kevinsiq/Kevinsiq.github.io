import type { APIRoute, GetStaticPaths } from 'astro';
import { cui } from '../../i18n/content-ui';
import { useTranslations, type Lang } from '../../i18n/ui';
import { entryLang, entrySlug, getEntries } from '../../lib/content';
import { clip, renderOg, type OgInput } from '../../lib/og';

/**
 * Imagen social de cada página:
 *   /og/es.png, /og/en.png                → imagen general del sitio
 *   /og/<sección>/<idioma>/<slug>.png     → proyectos, investigación, lab y blog
 */
const langs: Lang[] = ['es', 'en'];
const sectionKey = {
  proyectos: 'projects',
  investigacion: 'research',
  lab: 'lab',
  blog: 'blog',
} as const;

export const getStaticPaths = (async () => {
  const paths: { params: { path: string }; props: OgInput }[] = langs.map((lang) => ({
    params: { path: lang },
    props: {
      eyebrow: lang === 'es' ? 'Ingeniero estadístico · Quito' : 'Statistical engineer · Quito',
      title: 'Kevin Iza',
      summary: useTranslations(lang)('site.description'),
    },
  }));
  for (const section of Object.keys(sectionKey) as (keyof typeof sectionKey)[]) {
    for (const lang of langs) {
      for (const entry of await getEntries(section, lang)) {
        paths.push({
          params: { path: `${section}/${entryLang(entry)}/${entrySlug(entry)}` },
          props: {
            eyebrow: cui[lang][sectionKey[section]].eyebrow,
            title: entry.data.title,
            summary: clip(entry.data.summary, 150),
          },
        });
      }
    }
  }
  return paths;
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) =>
  new Response(new Uint8Array(await renderOg(props as OgInput)), {
    headers: { 'Content-Type': 'image/png' },
  });
