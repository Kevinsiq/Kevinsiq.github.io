/** Enlaces de un proyecto (sitio, código, demo, video...) con texto por idioma. */
import type { Lang } from '../i18n/ui';

export const linkKinds = [
  'sitio',
  'repo',
  'demo',
  'video',
  'articulo',
  'presentacion',
  'datos',
] as const;
export type LinkKind = (typeof linkKinds)[number];

const labels: Record<LinkKind, Record<Lang, string>> = {
  sitio: { es: 'Ver sitio', en: 'Visit site' },
  repo: { es: 'Ver código', en: 'View code' },
  demo: { es: 'Ver demo', en: 'View demo' },
  video: { es: 'Ver video', en: 'Watch video' },
  articulo: { es: 'Leer artículo', en: 'Read article' },
  presentacion: { es: 'Ver presentación', en: 'View slides' },
  datos: { es: 'Descargar datos', en: 'Download data' },
};

export interface ProjectLink {
  kind: LinkKind;
  href: string;
  label: string;
  external: boolean;
}

interface Source {
  url?: string | undefined;
  repo?: string | undefined;
  links?: { kind: LinkKind; href: string; label?: string | undefined }[] | undefined;
}

/** Une `url`, `repo` y `links` en una sola lista, en un orden estable. */
export function projectLinks(d: Source, lang: Lang): ProjectLink[] {
  const raw = [
    ...(d.url ? [{ kind: 'sitio' as const, href: d.url }] : []),
    ...(d.links ?? []),
    ...(d.repo ? [{ kind: 'repo' as const, href: d.repo }] : []),
  ];
  return raw.map((l) => ({
    kind: l.kind,
    href: l.href,
    label: ('label' in l && l.label) || labels[l.kind][lang],
    external: /^https?:/.test(l.href),
  }));
}
