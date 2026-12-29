/**
 * CV web. Los datos están en `cv.json` y se editan desde /admin/.
 * Única fuente: FACTS.md (parte pública). Nada del trabajo actual lleva nombre de
 * empresa ni cifras sin aprobación (reglas R1 y R3).
 */
import type { Lang } from '../i18n/ui';
import data from './cv.json';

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
  status?: Text | null;
  points: Text[];
}

interface Cv {
  headline: Text;
  /** Perfil profesional: el mismo texto del CV en PDF; también sale en la portada. */
  summary: Text;
  location: Text;
  experience: Experience[];
  education: Education[];
  /** `items`: "español|english"; sin "|" vale para ambos idiomas. */
  skills: { group: Text; items: string[] }[];
  /** Cosas que estoy aprendiendo: nunca se listan como habilidades. */
  learning: string[];
  certifications: { name: string; issuer?: string | null; date?: Text | null }[];
  languages: { name: Text; level: Text }[];
  interests: Text[];
}

export const {
  headline,
  summary,
  location,
  experience,
  education,
  skills,
  learning,
  certifications,
  languages,
  interests,
}: Cv = data;

/** "es|en" → texto en el idioma pedido (si no hay "|", es igual en ambos). */
export const pick = (item: string, lang: Lang) => {
  const [es, en] = item.split('|');
  return lang === 'en' ? (en ?? es) : es;
};
