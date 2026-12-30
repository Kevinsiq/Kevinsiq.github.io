import type { Lang } from '../i18n/ui';

/** Rutas base de cada sección por idioma. Una sola fuente para enlaces y getStaticPaths. */
export const routes = {
  proyectos: { es: '/proyectos/', en: '/en/projects/' },
  investigacion: { es: '/investigacion/', en: '/en/research/' },
  lab: { es: '/lab/', en: '/en/lab/' },
  blog: { es: '/blog/', en: '/en/blog/' },
  now: { es: '/now/', en: '/en/now/' },
  tags: { es: '/etiquetas/', en: '/en/tags/' },
  domains: { es: '/proyectos/dominio/', en: '/en/projects/domain/' },
} as const;

export type Section = keyof typeof routes;

export const sectionPath = (section: Section, lang: Lang) => routes[section][lang];
export const entryPath = (section: Section, lang: Lang, slug: string) =>
  `${routes[section][lang]}${slug}/`;

/** Diagnóstico de ventas: vive bajo /kobalytics/ porque lleva el botón de WhatsApp (regla R5). */
export const checkupPath: Record<Lang, string> = {
  es: '/kobalytics/diagnostico-ventas/',
  en: '/en/kobalytics/sales-checkup/',
};
