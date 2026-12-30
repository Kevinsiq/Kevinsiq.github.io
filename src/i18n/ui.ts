export const languages = { es: 'Español', en: 'English' } as const;
export type Lang = keyof typeof languages;
export const defaultLang: Lang = 'es';

export const ui = {
  es: {
    'site.title': 'Kevin Iza',
    'site.description':
      'Ingeniero estadístico. Ciencia de datos, ingeniería de datos y forecasting aplicados a decisiones reales.',
    skip: 'Saltar al contenido',
    'nav.label': 'Navegación principal',
    'nav.home': 'Inicio',
    'nav.about': 'Sobre mí',
    'nav.cv': 'CV',
    'nav.projects': 'Proyectos',
    'nav.research': 'Investigación',
    'nav.explore': 'Explora',
    'nav.lab': 'Lab',
    'nav.kobalytics': 'Kobalytics',
    'nav.blog': 'Blog',
    'nav.now': 'Now',
    'nav.contact': 'Contacto',
    'nav.search': 'Buscar',
    'theme.toggle': 'Cambiar entre modo claro y oscuro',
    'lang.switch': 'Read in English',
    'lang.untranslated': 'Esta página aún no está traducida; te llevo a la portada en inglés.',
    'footer.source': 'Código fuente',
    'footer.built': 'Sitio estático, sin cookies ni rastreo.',
    'footer.builtCounted': 'Sitio estático, sin cookies; visitas contadas de forma anónima.',
    'footer.privacy': 'Privacidad',
    'notfound.title': 'Página no encontrada',
    'notfound.body': 'La dirección no existe o cambió de lugar.',
    'notfound.back': 'Volver al inicio',
  },
  en: {
    'site.title': 'Kevin Iza',
    'site.description':
      'Statistical engineer. Data science, data engineering and forecasting applied to real decisions.',
    skip: 'Skip to content',
    'nav.label': 'Main navigation',
    'nav.home': 'Home',
    'nav.about': 'About',
    'nav.cv': 'CV',
    'nav.projects': 'Projects',
    'nav.research': 'Research',
    'nav.explore': 'Explore',
    'nav.lab': 'Lab',
    'nav.kobalytics': 'Kobalytics',
    'nav.blog': 'Blog',
    'nav.now': 'Now',
    'nav.contact': 'Contact',
    'nav.search': 'Search',
    'theme.toggle': 'Toggle light and dark mode',
    'lang.switch': 'Leer en español',
    'lang.untranslated': 'This page is not translated yet; taking you to the Spanish home page.',
    'footer.source': 'Source code',
    'footer.built': 'Static site, no cookies or tracking.',
    'footer.builtCounted': 'Static site, no cookies; visits counted anonymously.',
    'footer.privacy': 'Privacy',
    'notfound.title': 'Page not found',
    'notfound.body': 'This address does not exist or has moved.',
    'notfound.back': 'Back to home',
  },
} as const;

export type UiKey = keyof (typeof ui)['es'];

export function getLangFromUrl(url: URL): Lang {
  const [, first] = url.pathname.split('/');
  return first === 'en' ? 'en' : 'es';
}

export function useTranslations(lang: Lang) {
  return (key: UiKey): string => ui[lang][key] ?? ui[defaultLang][key];
}

/** Ruta con prefijo de idioma: localizePath('/proyectos/', 'en') -> '/en/proyectos/' */
export function localizePath(path: string, lang: Lang): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return lang === defaultLang ? clean : `/${lang}${clean === '/' ? '/' : clean}`;
}

export const otherLang = (lang: Lang): Lang => (lang === 'es' ? 'en' : 'es');

/**
 * Secciones del sitio. `ready` indica si la página ya existe; las que no,
 * no se muestran en la navegación (así nunca hay enlaces rotos).
 * `slug` es la ruta por idioma (cada página tiene su equivalente).
 */
export const sections = [
  { key: 'nav.about', slug: { es: '/sobre-mi/', en: '/about/' }, ready: true },
  { key: 'nav.cv', slug: { es: '/cv/', en: '/cv/' }, ready: true },
  { key: 'nav.projects', slug: { es: '/proyectos/', en: '/projects/' }, ready: true },
  { key: 'nav.research', slug: { es: '/investigacion/', en: '/research/' }, ready: true },
  { key: 'nav.explore', slug: { es: '/explora/', en: '/explore/' }, ready: true },
  // El Lab sigue publicado, pero se entra desde Explora: el menú ya es largo.
  { key: 'nav.lab', slug: { es: '/lab/', en: '/lab/' }, ready: true, menu: false },
  { key: 'nav.kobalytics', slug: { es: '/kobalytics/', en: '/kobalytics/' }, ready: true },
  { key: 'nav.blog', slug: { es: '/blog/', en: '/blog/' }, ready: true },
  { key: 'nav.now', slug: { es: '/now/', en: '/now/' }, ready: true },
  { key: 'nav.contact', slug: { es: '/contacto/', en: '/contact/' }, ready: true },
  { key: 'nav.search', slug: { es: '/buscar/', en: '/search/' }, ready: true },
] as const satisfies readonly {
  key: UiKey;
  slug: Record<Lang, string>;
  ready: boolean;
  menu?: false;
}[];
