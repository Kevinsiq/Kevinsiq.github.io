import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { cui } from '../i18n/content-ui';
import { person } from '../i18n/site';
import type { Lang } from '../i18n/ui';
import { byDateDesc, entrySlug, getEntries } from './content';
import { entryPath } from './routes';

/** Canal RSS del blog en un idioma. Solo entradas publicadas (sin ejemplos ni borradores). */
export async function blogFeed(context: APIContext, lang: Lang) {
  const posts = (await getEntries('blog', lang)).sort(byDateDesc);
  return rss({
    title: `${person.name} · ${cui[lang].blog.title}`,
    description: cui[lang].blog.intro,
    site: context.site!,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.summary,
      pubDate: p.data.date,
      link: entryPath('blog', lang, entrySlug(p)),
      categories: p.data.tags,
    })),
    customData: `<language>${lang === 'es' ? 'es-EC' : 'en'}</language>`,
  });
}
