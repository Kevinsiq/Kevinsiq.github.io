/** Textos y listas del demo de nombres repetidos. */
import { clean, curve, group, MAX_NAMES, pairs, sampleNames, truth, type Pair } from './match';
import { escapeHtml, kpi, num, percent } from './format';
import type { Lang } from '../i18n/ui';

export const START = 1;
const SHOWN = 12;

/** Nombres de una lista pegada, uno por línea y sin líneas vacías ni copias exactas. */
export function readNames(text: string) {
  return [...new Set(text.split(/\r?\n/).map((x) => x.trim().slice(0, 120)))].filter(Boolean);
}

let cache: { names: string[]; all: Pair[] } | undefined;

export function matchView(lang: Lang, names: string[], limit: number) {
  const es = lang === 'es';
  if (names.length < 2)
    return es
      ? 'Pega al menos dos nombres, uno por línea.'
      : 'Paste at least two names, one per line.';
  if (names.length > MAX_NAMES)
    return es
      ? `Son ${num(names.length, lang)} nombres. Aquí se pueden revisar hasta ${MAX_NAMES} a la vez.`
      : `That is ${num(names.length, lang)} names. You can check up to ${MAX_NAMES} at a time here.`;
  if (cache?.names !== names) cache = { names, all: pairs(names) };
  const { groups, review } = group(names.length, cache.all, limit);
  const own = names !== sampleNames;
  const joined = groups.filter((g) => g.length > 1).sort((a, b) => b.length - a.length);
  const wrong = own ? [] : joined.filter((g) => new Set(g.map((i) => truth[i])).size > 1);
  const [, right, found] = curve[limit]!;

  // Representa al grupo la forma que más se repite; si empatan, la mejor escrita.
  const face = (g: number[]) => {
    const forms = g.map((i) => clean(names[i]!).sorted);
    const rank = (k: number) =>
      forms.filter((f) => f === forms[k]).length * 10 + score(names[g[k]!]!);
    return names[g[g.map((_, k) => k).reduce((a, b) => (rank(b) > rank(a) ? b : a))]!]!;
  };
  const list = [...wrong, ...joined.filter((g) => !wrong.includes(g))]
    .slice(0, SHOWN)
    .map((g) => {
      const main = face(g);
      const rest = g.map((i) => names[i]!).filter((n) => n !== main);
      const bad = wrong.includes(g);
      return `<li${bad ? ' class="bad"' : ''}><span><b>${escapeHtml(main)}</b><small>${rest.map(escapeHtml).join(' · ')}</small>${bad ? `<small class="alert">${es ? 'Aquí se mezclaron negocios distintos' : 'Different businesses got mixed here'}</small>` : ''}</span><strong>${g.length}</strong></li>`;
    })
    .join('');
  const more = joined.length - SHOWN;
  const doubts = review
    .slice(0, SHOWN)
    .map(
      (p) =>
        `<li><span>${escapeHtml(names[p.a]!)}<small>${escapeHtml(names[p.b]!)}</small></span><strong>${p.letters} ${es ? (p.letters === 1 ? 'letra' : 'letras') : p.letters === 1 ? 'letter' : 'letters'}</strong></li>`,
    )
    .join('');
  const none = (t: string) => `<li class="none">${t}</li>`;
  const left = review.length - SHOWN;
  return {
    insight: es
      ? `${num(names.length, lang)} nombres parecen ser ${num(groups.length, lang)} negocios.`
      : `${num(names.length, lang)} names seem to be ${num(groups.length, lang)} businesses.`,
    kpis: [
      kpi(
        es ? 'Sobran' : 'Extra names',
        num(names.length - groups.length, lang),
        es ? 'formas repetidas de escribir' : 'repeated spellings',
      ),
      kpi(
        es ? 'Por revisar' : 'To review',
        num(review.length, lang),
        es ? 'parejas dudosas' : 'doubtful pairs',
      ),
      kpi(
        es ? 'Uniones correctas' : 'Correct merges',
        percent(right, lang, right > 0.99 && right < 1 ? 1 : 0),
        es ? 'en 20 listas de prueba' : 'on 20 test lists',
      ),
      kpi(
        es ? 'Repetidos encontrados' : 'Duplicates found',
        percent(found, lang),
        es ? 'en 20 listas de prueba' : 'on 20 test lists',
      ),
    ].join(''),
    joined:
      (list || none(es ? 'Con esta tolerancia no se une nada.' : 'Nothing merges at this level.')) +
      (more > 0 ? none(es ? `Y ${more} grupos más.` : `And ${more} more groups.`) : ''),
    review:
      (doubts || none(es ? 'Nada dudoso.' : 'Nothing doubtful.')) +
      (left > 0 ? none(es ? `Y ${left} parejas más.` : `And ${left} more pairs.`) : ''),
    csv: () =>
      `\ufeff${es ? 'nombre;nombre_unificado' : 'name;unified_name'}\r\n${groups
        .flatMap((g) => g.map((i) => [names[i]!, face(g)]))
        .map((r) => r.map(cell).join(';'))
        .join('\r\n')}\r\n`,
  };
}

/** Se prefiere el nombre con tildes, sin todo en mayúsculas o minúsculas y sin «S.A.». */
const score = (n: string) =>
  (/[áéíóúñ]/i.test(n) ? 1 : 0) +
  (n !== n.toUpperCase() && n !== n.toLowerCase() ? 2 : 0) -
  (/\b(s\.?\s?a|ltda)\b/i.test(n) ? 0.5 : 0);
/** Comillas de CSV; un apóstrofo evita que Excel ejecute un texto que empieza como fórmula. */
const cell = (v: string) => `"${(/^[=+\-@\t]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
