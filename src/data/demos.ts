/**
 * Demos de Kobalytics: una fuente para sus páginas, las tarjetas de /kobalytics/ y el enlace a cotizar.
 * Viven bajo /kobalytics/ porque llevan el botón de WhatsApp (regla R5).
 */
import type { Lang } from '../i18n/ui';

export type DemoId = 'ventas' | 'pronostico' | 'tesis';

interface DemoText {
  path: string;
  title: string;
  description: string;
  lead: string;
  /** Texto corto de la tarjeta. */
  card: string;
  ctaTitle: string;
  cta: string;
  /** Cómo se nombra en el mensaje de WhatsApp. */
  name: string;
}

export interface Demo {
  id: DemoId;
  /** Servicios del catálogo que se ofrecen al final. */
  offers: { group: 'negocios' | 'estudiantes'; at: number[] };
  es: DemoText;
  en: DemoText;
}

export const demos: Demo[] = [
  {
    id: 'ventas',
    offers: { group: 'negocios', at: [0, 2] },
    es: {
      path: '/kobalytics/diagnostico-ventas/',
      title: '¿Qué dicen tus ventas?',
      description:
        'Diagnóstico de ventas gratis: mira qué cayó, qué cliente no ha vuelto y qué esperar el próximo mes, con tu propio Excel y sin subirlo a internet.',
      lead: 'Mira el ejemplo y, si te interesa, pruébalo con tu Excel. Es gratis y no pide registro.',
      card: 'Qué producto cae, qué cliente no ha vuelto y qué esperar el próximo mes.',
      ctaTitle: '¿Quieres esto para tu negocio, siempre actualizado?',
      cta: 'Este diagnóstico es una foto. Un tablero conectado a tus datos te lo muestra todos los días, con tus propias preguntas. Cuéntame qué necesitas decidir y te envío una cotización cerrada.',
      name: 'el diagnóstico de ventas',
    },
    en: {
      path: '/en/kobalytics/sales-checkup/',
      title: 'What do your sales say?',
      description:
        'Free sales checkup: see what fell, which customer has not returned and what to expect next month, using your own Excel file without uploading it.',
      lead: 'Look at the sample and, if you like it, try your own Excel file. It is free, with no sign-up.',
      card: 'Which product is falling, which customer has not returned and what to expect next month.',
      ctaTitle: 'Want this for your business, always up to date?',
      cta: 'This checkup is a snapshot. A dashboard connected to your data shows it every day, with your own questions. Tell me what you need to decide and I will send you a fixed quote.',
      name: 'the sales checkup',
    },
  },
  {
    id: 'pronostico',
    offers: { group: 'negocios', at: [2] },
    es: {
      path: '/kobalytics/competencia-de-pronosticos/',
      title: '¿Qué modelo predice mejor?',
      description:
        'Nueve modelos de pronóstico compiten con tus propios datos, en tu navegador: mira cuál falla menos, cuánto puedes vender y con qué margen de error.',
      lead: 'Nueve modelos compiten con tus datos. Gana el que menos falla, no el más complicado.',
      card: 'Nueve modelos compiten con tus datos: cuál falla menos y con qué margen.',
      ctaTitle: '¿Quieres un pronóstico que se actualice solo?',
      cta: 'Aquí compites con una sola serie. Con tus sistemas puedo pronosticar cientos de productos, sumar feriados, precios y promociones, y avisarte cuando el modelo empieza a fallar. Cuéntame qué decides con ese número y te envío una cotización cerrada.',
      name: 'la competencia de pronósticos',
    },
    en: {
      path: '/en/kobalytics/forecasting-contest/',
      title: 'Which model predicts best?',
      description:
        'Nine forecasting models compete on your own data, in your browser: see which one misses least, how much you may sell and with what margin of error.',
      lead: 'Nine models compete on your data. The one that misses least wins, not the most complex.',
      card: 'Nine models compete on your data: which one misses least, and by how much.',
      ctaTitle: 'Want a forecast that refreshes itself?',
      cta: 'Here you test a single series. With your systems I can forecast hundreds of products, add holidays, prices and promotions, and warn you when the model starts to fail. Tell me what you decide with that number and I will send you a fixed quote.',
      name: 'the forecasting contest',
    },
  },
  {
    id: 'tesis',
    offers: { group: 'estudiantes', at: [0, 1] },
    es: {
      path: '/kobalytics/que-prueba-uso/',
      title: '¿Qué prueba uso en mi tesis?',
      description:
        'Guía gratis para tesistas: responde tres preguntas y mira qué prueba estadística te corresponde, qué revisar, cómo reportarla y cuántas encuestas necesitas.',
      lead: 'Responde tres preguntas y mira qué prueba te corresponde, qué revisar y cómo reportarla.',
      card: 'Qué prueba estadística te corresponde y cuántas encuestas necesitas.',
      ctaTitle: '¿Quieres que revise tu análisis?',
      cta: 'Reviso tu metodología, te explico qué corregir y por qué, y te preparo para las preguntas del jurado. No escribo la tesis por ti: te ayudo a defenderla. Cuéntame tu tema y tu fecha de entrega.',
      name: 'la guía de pruebas para tesis',
    },
    en: {
      path: '/en/kobalytics/which-test-to-use/',
      title: 'Which test does my thesis need?',
      description:
        'Free guide for thesis students: answer three questions and see which statistical test fits, what to check, how to report it and how many responses you need.',
      lead: 'Answer three questions and see which test fits, what to check and how to report it.',
      card: 'Which statistical test fits and how many survey responses you need.',
      ctaTitle: 'Want me to review your analysis?',
      cta: 'I review your methodology, explain what to fix and why, and prepare you for the committee’s questions. I do not write the thesis for you: I help you defend it. Tell me your topic and your deadline.',
      name: 'the thesis test guide',
    },
  },
];

export const demoOf = (id: DemoId) => demos.find((d) => d.id === id)!;
export const demoPath = (id: DemoId, lang: Lang) => demoOf(id)[lang].path;
