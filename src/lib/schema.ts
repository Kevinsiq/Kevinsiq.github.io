/** Datos estructurados (schema.org, JSON-LD). Solo datos públicos de FACTS.md. */
import { person } from '../i18n/site';
import type { Lang } from '../i18n/ui';

const site = 'https://kevinsiq.github.io/';
const personId = `${site}#person`;

export function personLd(lang: Lang) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': personId,
    name: person.fullName,
    alternateName: person.name,
    url: lang === 'es' ? site : `${site}en/`,
    email: `mailto:${person.email}`,
    jobTitle: lang === 'es' ? 'Analista de Planificación' : 'Planning Analyst',
    hasCredential: {
      '@type': 'EducationalOccupationalCredential',
      name: lang === 'es' ? 'Ingeniería Estadística' : 'BSc in Statistical Engineering',
    },
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Universidad Central del Ecuador' },
    knowsAbout: [
      'Statistics',
      'Data science',
      'Machine Learning',
      'Time series forecasting',
      'Data engineering',
      'Geospatial analysis',
    ],
    knowsLanguage: ['es', 'en'],
    sameAs: [person.github, person.linkedin],
  };
}

export function articleLd(a: {
  title: string;
  summary: string;
  url: URL;
  image: URL;
  date: Date;
  updated?: Date;
  lang: Lang;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: a.title,
    description: a.summary,
    url: a.url.href,
    mainEntityOfPage: a.url.href,
    image: a.image.href,
    datePublished: a.date.toISOString().slice(0, 10),
    dateModified: (a.updated ?? a.date).toISOString().slice(0, 10),
    inLanguage: a.lang === 'es' ? 'es-EC' : 'en',
    author: { '@type': 'Person', '@id': personId, name: person.fullName, url: site },
  };
}
