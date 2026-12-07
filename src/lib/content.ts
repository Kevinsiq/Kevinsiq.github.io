import { getCollection, type CollectionEntry, type CollectionKey } from 'astro:content';
import type { Lang } from '../i18n/ui';

/**
 * Los ejemplos se muestran en `astro dev` o con PUBLIC_SHOW_EXAMPLES=1 (vista previa local).
 * El build del sitio publicado nunca los incluye.
 */
export const showExamples = import.meta.env.DEV || import.meta.env.PUBLIC_SHOW_EXAMPLES === '1';

type AnyEntry = CollectionEntry<CollectionKey>;

/** Idioma de una entrada según su carpeta (es/ o en/). */
export const entryLang = (entry: AnyEntry): Lang => (entry.id.startsWith('en/') ? 'en' : 'es');

/** Slug de URL sin el prefijo de idioma. */
export const entrySlug = (entry: AnyEntry): string => entry.id.replace(/^(es|en)\//, '');

const visible = (entry: AnyEntry) => !entry.data.draft && (!entry.data.example || showExamples);

export async function getEntries<C extends CollectionKey>(
  collection: C,
  lang: Lang,
): Promise<CollectionEntry<C>[]> {
  const all = await getCollection(collection);
  return all.filter((e) => entryLang(e) === lang && visible(e));
}

/** Entrada equivalente en el otro idioma (misma translationKey), si existe y es visible. */
export async function getTranslation<C extends CollectionKey>(
  entry: CollectionEntry<C>,
  target: Lang,
): Promise<CollectionEntry<C> | undefined> {
  const all = await getCollection(entry.collection as C);
  return all.find(
    (e) =>
      entryLang(e) === target && e.data.translationKey === entry.data.translationKey && visible(e),
  );
}

export const byDateDesc = (a: { data: { date: Date } }, b: { data: { date: Date } }) =>
  b.data.date.getTime() - a.data.date.getTime();

/** Minutos de lectura estimados (220 palabras por minuto). */
export function readingTime(body: string | undefined): number {
  const words = (body ?? '')
    .replace(/[`#>*_[\]()-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function formatDate(date: Date, lang: Lang, style: 'short' | 'long' = 'short'): string {
  return new Intl.DateTimeFormat(lang === 'es' ? 'es-EC' : 'en-US', {
    year: 'numeric',
    month: style === 'short' ? 'short' : 'long',
    ...(style === 'long' ? { day: 'numeric' } : {}),
    timeZone: 'UTC',
  }).format(date);
}

export type TaggedEntry =
  | CollectionEntry<'proyectos'>
  | CollectionEntry<'investigacion'>
  | CollectionEntry<'lab'>
  | CollectionEntry<'blog'>;

/** Mapa slug-de-etiqueta → { nombre, entradas } para un idioma. */
export async function getTagMap(lang: Lang) {
  const groups = await Promise.all([
    getEntries('proyectos', lang),
    getEntries('investigacion', lang),
    getEntries('lab', lang),
    getEntries('blog', lang),
  ]);
  const map = new Map<string, { tag: string; entries: TaggedEntry[] }>();
  for (const entry of groups.flat() as TaggedEntry[]) {
    for (const tag of entry.data.tags) {
      const key = slugify(tag);
      const item = map.get(key) ?? { tag, entries: [] };
      item.entries.push(entry);
      map.set(key, item);
    }
  }
  return map;
}
