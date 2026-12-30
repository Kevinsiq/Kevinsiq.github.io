/** Números con el formato de cada idioma, para los demos. */
import type { Lang } from '../i18n/ui';

export const num = (n: number, lang: Lang, digits = 0) =>
  n.toLocaleString(lang === 'es' ? 'es-EC' : 'en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: 'always',
  } as Intl.NumberFormatOptions);
export const percent = (n: number, lang: Lang, digits = 0) =>
  `${num(n * 100, lang, digits)}${lang === 'es' ? '\u00a0' : ''}%`;
export const escapeHtml = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const kpi = (k: string, v: string, sub: string) =>
  `<div><dt>${k}</dt><dd>${v}</dd><dd class="sub">${sub}</dd></div>`;
