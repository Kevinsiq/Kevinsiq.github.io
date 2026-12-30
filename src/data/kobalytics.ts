/**
 * Datos de Kobalytics que Kevin edita: redes, contacto y catálogo de precios.
 *
 * Los precios se cambian en /admin/ (guarda en `src/data/precios.json`): dólares (USD),
 * o `null` mientras no esté definido. Valen para español e inglés.
 * Con `null` la página muestra «Precio por definir» y un botón para cotizar.
 * Regla R1: no inventes precios; solo Kevin los fija.
 */
import type { Lang } from '../i18n/ui';
import data from './precios.json';
import testimonios from './testimonios.json';

const precios: Record<keyof typeof data, number | null> = data;

/** Correo de la marca, solo en /kobalytics/. */
export const email = 'kobalytics@gmail.com';

export const socials = [
  {
    kind: 'youtube',
    label: 'YouTube',
    handle: '@Kobalytics',
    href: 'https://www.youtube.com/@Kobalytics',
  },
  {
    kind: 'tiktok',
    label: 'TikTok',
    handle: '@kobalytics',
    href: 'https://www.tiktok.com/@kobalytics',
  },
  {
    kind: 'instagram',
    label: 'Instagram',
    handle: '@kobalytics',
    href: 'https://www.instagram.com/kobalytics/',
  },
] as const;
export type SocialKind = (typeof socials)[number]['kind'];

/**
 * WhatsApp de Kobalytics en formato internacional, solo dígitos (ej. '593...').
 * Vacío = el botón de WhatsApp no aparece. Regla R5: publicado con aprobación de Kevin (dic 2026),
 * solo en /kobalytics/. Si cambia, actualiza también `allowed` en scripts/privacy.config.mjs.
 */
export const whatsapp = '593984861148';

export interface Testimonial {
  text: Record<Lang, string>;
  name: string;
  /** Quién es, sin datos privados: «Tesista de maestría, Colombia». */
  detail: Record<Lang, string>;
  /** La persona aceptó por escrito que se publique (reglas R1 y R4). */
  permission: boolean;
}

/** Testimonios reales, se editan en /admin/. Sin permiso marcado no se publican. */
export const testimonials = (testimonios.items as Testimonial[]).filter((x) => x.permission);

export type Unit = 'hora' | 'proyecto' | 'mes' | 'documento';

export interface CatalogItem {
  title: string;
  text: string;
  /** USD; null = por definir. */
  price: number | null;
  /** true = «desde $X». */
  from?: boolean;
  unit: Unit;
}

export const catalog: Record<Lang, { negocios: CatalogItem[]; estudiantes: CatalogItem[] }> = {
  es: {
    negocios: [
      {
        title: 'Tablero en Power BI',
        text: 'Un tablero con tus indicadores principales, conectado a tus datos (Excel, base de datos o sistema) y con guía de uso.',
        price: precios.tablero,
        from: true,
        unit: 'proyecto',
      },
      {
        title: 'Reportes automáticos',
        text: 'Reportes que hoy armas a mano, convertidos en un proceso que se actualiza solo.',
        price: precios.reportes,
        from: true,
        unit: 'proyecto',
      },
      {
        title: 'Pronóstico de ventas, producción o inventario',
        text: 'Un modelo que anticipa lo que viene, con su margen de error y una revisión de resultados contigo.',
        price: precios.pronostico,
        from: true,
        unit: 'proyecto',
      },
      {
        title: 'Página web',
        text: 'Sitio rápido y fácil de actualizar, como la web del club Rumiñahui S.C.',
        price: precios.web,
        from: true,
        unit: 'proyecto',
      },
      {
        title: 'Sistema a medida (ERP pequeño)',
        text: 'Ventas, clientes e inventario en un solo lugar, como el que usa a diario la granja de mi familia.',
        price: precios.sistema,
        from: true,
        unit: 'proyecto',
      },
      {
        title: 'Soporte y mejoras',
        text: 'Ajustes, nuevos indicadores y acompañamiento después de la entrega.',
        price: precios.soporte,
        unit: 'mes',
      },
    ],
    estudiantes: [
      {
        title: 'Revisión de tesis',
        text: 'Reviso el análisis estadístico y la metodología de tu tesis, y te devuelvo observaciones claras para corregir.',
        price: precios.tesis,
        from: true,
        unit: 'documento',
      },
      {
        title: 'Clases de estadística',
        text: 'Clases particulares de estadística y probabilidad, desde lo básico hasta modelos, a tu ritmo.',
        price: precios.clases_estadistica,
        from: true,
        unit: 'hora',
      },
      {
        title: 'Clases de análisis de datos',
        text: 'Python, R, SQL o Power BI aplicados a tus propios datos o a los de tu curso.',
        price: precios.clases_datos,
        from: true,
        unit: 'hora',
      },
      {
        title: 'Clases de matemáticas y física',
        text: 'Refuerzo para colegio y primeros semestres de universidad.',
        price: precios.clases_matematicas,
        unit: 'hora',
      },
    ],
  },
  en: {
    negocios: [
      {
        title: 'Power BI dashboard',
        text: 'A dashboard with your key indicators, connected to your data (Excel, a database or a system), with a user guide.',
        price: precios.tablero,
        from: true,
        unit: 'proyecto',
      },
      {
        title: 'Automated reporting',
        text: 'The reports you build by hand today, turned into a process that refreshes itself.',
        price: precios.reportes,
        from: true,
        unit: 'proyecto',
      },
      {
        title: 'Sales, production or inventory forecasting',
        text: 'A model that anticipates what comes next, with its error margin and a results review with you.',
        price: precios.pronostico,
        from: true,
        unit: 'proyecto',
      },
      {
        title: 'Website',
        text: 'A fast site that is easy to update, like the Rumiñahui S.C. club website.',
        price: precios.web,
        from: true,
        unit: 'proyecto',
      },
      {
        title: 'Custom system (small ERP)',
        text: 'Sales, customers and inventory in one place, like the one my family’s farm uses every day.',
        price: precios.sistema,
        from: true,
        unit: 'proyecto',
      },
      {
        title: 'Support and improvements',
        text: 'Adjustments, new indicators and follow-up after delivery.',
        price: precios.soporte,
        unit: 'mes',
      },
    ],
    estudiantes: [
      {
        title: 'Thesis review',
        text: 'I review the statistical analysis and methodology of your thesis and return clear notes for you to fix.',
        price: precios.tesis,
        from: true,
        unit: 'documento',
      },
      {
        title: 'Statistics lessons',
        text: 'One-to-one lessons in statistics and probability, from the basics to models, at your pace.',
        price: precios.clases_estadistica,
        from: true,
        unit: 'hora',
      },
      {
        title: 'Data analysis lessons',
        text: 'Python, R, SQL or Power BI applied to your own data or your course data.',
        price: precios.clases_datos,
        from: true,
        unit: 'hora',
      },
      {
        title: 'Math and physics lessons',
        text: 'Support for high school and the first university semesters.',
        price: precios.clases_matematicas,
        unit: 'hora',
      },
    ],
  },
};

const units: Record<Unit, Record<Lang, string>> = {
  hora: { es: 'por hora', en: 'per hour' },
  proyecto: { es: 'por proyecto', en: 'per project' },
  mes: { es: 'al mes', en: 'per month' },
  documento: { es: 'por documento', en: 'per document' },
};

/** «Desde $120 por proyecto», «$15 por hora» o «Precio por definir». */
export function priceLabel(item: CatalogItem, lang: Lang): string {
  if (item.price === null) return lang === 'es' ? 'Precio por definir' : 'Price to be set';
  const amount = `$${item.price.toLocaleString(lang === 'es' ? 'es-EC' : 'en-US')}`;
  const from = item.from ? (lang === 'es' ? 'Desde ' : 'From ') : '';
  return `${from}${amount} ${units[item.unit][lang]}`;
}
