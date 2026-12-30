import type { Lang } from '../i18n/ui';

export const maturities = ['demostrado', 'en-desarrollo', 'concepto'] as const;
export type Maturity = (typeof maturities)[number];

export const domains = [
  'pronostico',
  'geoespacial',
  'ingenieria-datos',
  'bi',
  'calidad-datos',
  'machine-learning',
  'vision',
  'software',
] as const;
export type Domain = (typeof domains)[number];

/** Nombre y slug de URL de cada dominio por idioma. */
export const domainInfo: Record<Domain, Record<Lang, { label: string; slug: string }>> = {
  pronostico: {
    es: { label: 'Forecasting', slug: 'pronostico' },
    en: { label: 'Forecasting', slug: 'forecasting' },
  },
  geoespacial: {
    es: { label: 'Geoespacial', slug: 'geoespacial' },
    en: { label: 'Geospatial', slug: 'geospatial' },
  },
  'ingenieria-datos': {
    es: { label: 'Ingeniería de datos', slug: 'ingenieria-de-datos' },
    en: { label: 'Data engineering', slug: 'data-engineering' },
  },
  bi: {
    es: { label: 'BI y reportes', slug: 'bi' },
    en: { label: 'BI and reporting', slug: 'bi' },
  },
  'calidad-datos': {
    es: { label: 'Calidad de datos', slug: 'calidad-de-datos' },
    en: { label: 'Data quality', slug: 'data-quality' },
  },
  'machine-learning': {
    es: { label: 'Machine learning', slug: 'machine-learning' },
    en: { label: 'Machine learning', slug: 'machine-learning' },
  },
  vision: {
    es: { label: 'Visión por computador', slug: 'vision-por-computador' },
    en: { label: 'Computer vision', slug: 'computer-vision' },
  },
  software: {
    es: { label: 'Software', slug: 'software' },
    en: { label: 'Software', slug: 'software' },
  },
};

export const labels = {
  es: {
    origin: {
      personal: 'Proyecto personal',
      academico: 'Proyecto académico',
      trabajo: 'Trabajo profesional, anonimizado',
      kobalytics: 'Kobalytics (mi consultoría)',
    },
    synthetic: 'Las cifras y gráficas usan datos sintéticos; el original es confidencial.',
    syntheticRounded:
      'Las gráficas usan datos sintéticos; las cifras son reales pero redondeadas, con aprobación.',
    researchKind: { linea: 'Línea de interés', trabajo: 'Trabajo', tesis: 'Tesis' },
    researchStatus: {
      activo: 'Activo',
      'en-pausa': 'En pausa',
      completado: 'Completado',
      'en-espera-de-defensa': 'En espera de defensa',
    },
    labStatus: { activo: 'Activo', pausado: 'Pausado', archivado: 'Archivado' },
  },
  en: {
    origin: {
      personal: 'Personal project',
      academico: 'Academic project',
      trabajo: 'Professional work, anonymized',
      kobalytics: 'Kobalytics (my consultancy)',
    },
    synthetic: 'Figures and charts use synthetic data; the original is confidential.',
    syntheticRounded: 'Charts use synthetic data; figures are real but rounded, with approval.',
    researchKind: { linea: 'Research interest', trabajo: 'Work', tesis: 'Thesis' },
    researchStatus: {
      activo: 'Active',
      'en-pausa': 'Paused',
      completado: 'Completed',
      'en-espera-de-defensa': 'Awaiting defense',
    },
    labStatus: { activo: 'Active', pausado: 'Paused', archivado: 'Archived' },
  },
} as const;
