/**
 * Datos del CV web. Única fuente: FACTS.md (parte pública).
 * Nada del trabajo actual lleva nombre de empresa ni cifras sin aprobación (reglas R1 y R3).
 */
import type { Lang } from '../i18n/ui';

type Text = Record<Lang, string>;

export interface Experience {
  role: Text;
  org: Text;
  period: Text;
  /** Año de inicio, para la línea de tiempo. */
  start: number;
  points: Text[];
}

export interface Education {
  degree: Text;
  school: string;
  period: string;
  status?: Text;
  points: Text[];
}

export const headline: Text = {
  es: 'Ingeniero estadístico · Analista de planificación y datos',
  en: 'Statistical engineer · Planning and data analyst',
};

export const goal: Text = {
  es: 'Objetivo: AI Research Engineer / Research Engineer en una empresa tecnológica.',
  en: 'Goal: AI Research Engineer / Research Engineer at a technology company.',
};

export const location: Text = {
  es: 'Quito, Ecuador · abierto a trabajo remoto',
  en: 'Quito, Ecuador · open to remote work',
};

export const experience: Experience[] = [
  {
    role: { es: 'Analista de Planificación y Datos', en: 'Planning and Data Analyst' },
    org: { es: 'Empresa agroindustrial', en: 'Agribusiness company' },
    period: { es: 'ago 2025 – actualidad', en: 'Aug 2025 – present' },
    start: 2025,
    points: [
      {
        es: 'Construí un sistema de pronóstico de producción con regresión supervisada y N-BEATS.',
        en: 'Built a production forecasting system using supervised regression and N-BEATS.',
      },
      {
        es: 'Diseñé una plataforma de datos con arquitectura medallion (bronze, silver, gold) e ingesta incremental de SQL Server a Parquet.',
        en: 'Designed a medallion data platform (bronze, silver, gold) with incremental ingestion from SQL Server to Parquet.',
      },
      {
        es: 'Automaticé reportes en Power BI (DAX, Power Query) con actualización programada.',
        en: 'Automated Power BI reports (DAX, Power Query) with scheduled refresh.',
      },
      {
        es: 'Auditoría de registros y consolidación de datos maestros con emparejamiento canónico de entidades.',
        en: 'Record auditing and master-data consolidation with canonical entity matching.',
      },
    ],
  },
  {
    role: { es: 'Analista de Datos', en: 'Data Analyst' },
    org: { es: 'Gobierno municipal', en: 'Municipal government' },
    period: { es: 'abr – ago 2024', en: 'Apr – Aug 2024' },
    start: 2024,
    points: [],
  },
  {
    role: { es: 'Docente de matemáticas y física', en: 'Mathematics and physics teacher' },
    org: { es: 'Docencia', en: 'Teaching' },
    period: { es: 'ago 2022 – ago 2025', en: 'Aug 2022 – Aug 2025' },
    start: 2022,
    points: [],
  },
];

export const education: Education[] = [
  {
    degree: {
      es: 'Maestría en Ciencia de Datos y Machine Learning, mención en Inteligencia Artificial',
      en: 'MSc in Data Science and Machine Learning, Artificial Intelligence track',
    },
    school: 'Universidad Internacional del Ecuador',
    period: '2025 – 2026',
    status: {
      es: 'Materias terminadas; tesis en espera de defensa.',
      en: 'Coursework completed; thesis awaiting defense.',
    },
    points: [
      {
        es: 'Aprendizaje supervisado y no supervisado, optimización.',
        en: 'Supervised and unsupervised learning, optimization.',
      },
      {
        es: 'Tesis (en grupo): modelo territorial para priorizar la inversión pública en Quito.',
        en: 'Thesis (group work): a territorial model to prioritize public investment in Quito.',
      },
      {
        es: 'Proyecto grupal de clustering sobre el conjunto de datos JEP Caso 03.',
        en: 'Group clustering project on the JEP Case 03 dataset.',
      },
    ],
  },
  {
    degree: { es: 'Ingeniería Estadística', en: 'BSc in Statistical Engineering' },
    school: 'Universidad Central del Ecuador',
    period: '2016 – 2021',
    points: [],
  },
];

export const skills: { group: Text; items: string[] }[] = [
  { group: { es: 'Lenguajes', en: 'Languages' }, items: ['Python', 'SQL', 'R', 'DAX'] },
  {
    // Métodos y tipos de modelo. Las bibliotecas que los implementan van aparte.
    group: { es: 'Machine learning', en: 'Machine learning' },
    items: [
      'regresión|regression',
      'clasificación|classification',
      'clustering',
      'gradient boosting',
      'redes neuronales y deep learning|neural networks and deep learning',
    ],
  },
  {
    group: { es: 'Estadística', en: 'Statistics' },
    items: [
      'inferencia|inference',
      'series de tiempo|time series',
      'diseño de experimentos|design of experiments',
      'bootstrap',
      'estadística espacial|spatial statistics',
      'evaluación de modelos|model evaluation',
    ],
  },
  {
    group: { es: 'Bibliotecas de Python', en: 'Python libraries' },
    items: ['pandas', 'Polars', 'scikit-learn', 'LightGBM', 'XGBoost', 'TensorFlow'],
  },
  {
    group: { es: 'Ingeniería de datos', en: 'Data engineering' },
    items: [
      'ETL/ELT',
      'arquitectura medallion|medallion architecture',
      'data warehousing',
      'modelado dimensional|dimensional modeling',
      'automatización de pipelines|pipeline automation',
      'calidad de datos|data quality',
    ],
  },
  {
    group: { es: 'Bases de datos y formatos', en: 'Databases and formats' },
    items: ['SQL Server', 'MongoDB (fundamentos)|MongoDB (fundamentals)', 'Parquet'],
  },
  {
    group: { es: 'Análisis y BI', en: 'Analytics and BI' },
    items: ['Power BI', 'Power Query', 'Excel'],
  },
  {
    group: { es: 'Herramientas de desarrollo', en: 'Development tools' },
    items: [
      'Git/GitHub',
      'Claude Code (desarrollo asistido por LLM)|Claude Code (LLM-assisted development)',
    ],
  },
];

/** Cosas que estoy aprendiendo: nunca se listan como habilidades. */
export const learning = ['Azure', 'MLOps', 'MLflow'];

/** "es|en" → texto en el idioma pedido (si no hay "|", es igual en ambos). */
export const pick = (item: string, lang: Lang) => {
  const [es, en] = item.split('|');
  return lang === 'en' ? (en ?? es) : es;
};

export const certifications: { name: string; issuer?: string; date?: Text }[] = [
  {
    name: 'Supervised Machine Learning: Regression and Classification',
    issuer: 'DeepLearning.AI',
    date: { es: 'dic 2025', en: 'Dec 2025' },
  },
  {
    name: 'Data Science Methodology',
    issuer: 'IBM',
    date: { es: 'dic 2025', en: 'Dec 2025' },
  },
  {
    name: 'MongoDB Python Developer Path',
    issuer: 'MongoDB',
    date: { es: 'dic 2025', en: 'Dec 2025' },
  },
  {
    name: 'Introduction to Data Science',
    issuer: 'Cisco',
    date: { es: 'dic 2025', en: 'Dec 2025' },
  },
  { name: 'What is Data Science?', issuer: 'IBM', date: { es: 'dic 2025', en: 'Dec 2025' } },
  {
    name: 'Mathematics for Machine Learning: Linear Algebra',
    issuer: 'Imperial College London',
    date: { es: 'nov 2025', en: 'Nov 2025' },
  },
  {
    name: 'Python Essentials 1 y 2|Python Essentials 1 and 2',
    issuer: 'Cisco',
    date: { es: 'nov 2025', en: 'Nov 2025' },
  },
  { name: 'Python for Everybody', date: { es: 'nov 2025', en: 'Nov 2025' } },
  { name: 'Machine Learning A-Z (R y Python)|Machine Learning A-Z (R and Python)' },
];

export const languages: { name: Text; level: Text }[] = [
  { name: { es: 'Español', en: 'Spanish' }, level: { es: 'Nativo', en: 'Native' } },
  {
    name: { es: 'Inglés', en: 'English' },
    level: { es: 'Intermedio (autoevaluado)', en: 'Intermediate (self-assessed)' },
  },
];

export const interests: Text[] = [
  {
    es: 'Pronóstico de series de tiempo y apoyo a la decisión',
    en: 'Time series forecasting and decision support',
  },
  {
    es: 'Machine learning geoespacial para política pública',
    en: 'Geospatial machine learning for public policy',
  },
  { es: 'Visión por computador', en: 'Computer vision' },
];
