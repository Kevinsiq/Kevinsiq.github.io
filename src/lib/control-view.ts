/** Textos y cartas del demo de control de calidad. */
import {
  check,
  drifts,
  MAX_DAYS,
  simulation,
  type Checked,
  type Day,
  type Level,
  type Rule,
} from './control';
import { escapeHtml, kpi, num, percent } from './format';
import type { Lang } from '../i18n/ui';

const SHOWN = 8;
const ruleText: Record<Lang, Record<Rule, string>> = {
  es: {
    '1-3s': 'un control pasó de 3 DE',
    '2-2s': 'dos resultados seguidos pasaron de 2 DE del mismo lado',
    'R-4s': 'un control muy alto y el otro muy bajo el mismo día',
    '4-1s': 'cuatro resultados seguidos pasaron de 1 DE del mismo lado',
    '10x': 'diez resultados seguidos del mismo lado de la media',
  },
  en: {
    '1-3s': 'one control went beyond 3 SD',
    '2-2s': 'two results in a row went beyond 2 SD on the same side',
    'R-4s': 'one control very high and the other very low on the same day',
    '4-1s': 'four results in a row went beyond 1 SD on the same side',
    '10x': 'ten results in a row on the same side of the mean',
  },
};

function chart(lang: Lang, days: Checked[], level: Level, k: number) {
  const [W, H, L, R, T, B] = [760, 250, 66, 12, 12, 34];
  const step = (W - L - R) / days.length;
  const x = (i: number) => L + (i + 0.5) * step;
  // Lo que pasa de 4 DE se dibuja en el borde; la etiqueta dice el valor real.
  const y = (z: number) => T + ((4 - Math.max(-4, Math.min(4, z))) / 8) * (H - T - B);
  const digits = level.sd < 1 ? 2 : level.sd < 10 ? 1 : 0;
  const grid = [-3, -2, -1, 0, 1, 2, 3]
    .map((s) => {
      const label =
        s % 3 === 0 || Math.abs(s) === 2
          ? `<text x="${L - 8}" y="${y(s) + 5}" text-anchor="end">${s > 0 ? '+' : s < 0 ? '−' : ''}${s ? Math.abs(s) : num(level.mean, lang, digits)}</text>`
          : '';
      return `<line class="axis${Math.abs(s) === 3 ? ' edge' : s === 0 ? ' mid' : ''}" x1="${L}" x2="${W - R}" y1="${y(s)}" y2="${y(s)}"/>${label}`;
    })
    .join('');
  const every = Math.ceil(days.length / 8);
  const marks = days
    .map((d, i) => {
      const tip = `${lang === 'es' ? 'Día' : 'Day'} ${escapeHtml(d.label)}: ${num(d.values[k]!, lang, digits)} (${d.z[k]! >= 0 ? '+' : '−'}${num(Math.abs(d.z[k]!), lang, 1)} ${lang === 'es' ? 'DE' : 'SD'})${d.broken.length ? ` · ${d.broken.join(', ')}` : ''}`;
      return `${d.broken.length ? `<rect class="bad" x="${x(i) - step / 2}" y="${T}" width="${step}" height="${H - T - B}"/>` : ''}<circle class="dot${Math.abs(d.z[k]!) > 2 ? ' said' : ''}" cx="${x(i)}" cy="${y(d.z[k]!)}" r="${Math.min(6, Math.max(3, step / 3))}"/>${i % every === 0 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${escapeHtml(d.label.slice(0, 8))}</text>` : ''}<rect class="hit" data-tip="${tip}" x="${x(i) - step / 2}" y="0" width="${step}" height="${H}"/>`;
    })
    .join('');
  const path = days
    .map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d.z[k]!).toFixed(1)}`)
    .join('');
  const name =
    lang === 'es'
      ? `Resultados del control ${k + 1} por día, en desviaciones estándar desde su media`
      : `Results of control ${k + 1} by day, in standard deviations from its mean`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${name}">${grid}<path class="line" d="${path}"/>${marks}</svg>`;
}

export function controlView(lang: Lang, days: Day[], levels: Level[]) {
  const es = lang === 'es';
  if (days.length < 2) return es ? 'Pega al menos dos días.' : 'Paste at least two days.';
  if (days.length > MAX_DAYS)
    return es
      ? `Son ${num(days.length, lang)} días. Aquí caben hasta ${MAX_DAYS}.`
      : `That is ${num(days.length, lang)} days. Up to ${MAX_DAYS} fit here.`;
  const used = levels.slice(0, days[0]!.values.length);
  if (used.some((l) => !Number.isFinite(l.mean) || !(l.sd > 0)))
    return es
      ? 'Escribe la media y una desviación estándar mayor que cero para cada control.'
      : 'Enter the mean and a standard deviation above zero for each control.';
  const all = check(days, used);
  const last = all.at(-1)!;
  const bad = all.filter((d) => d.broken.length);
  const rows = bad
    .slice(-SHOWN)
    .reverse()
    .map((d) => {
      const what = d.broken.map((r) => `${ruleText[lang][r]} (${r})`).join('; ');
      const kind = drifts(d.broken)
        ? es
          ? 'Corrimiento'
          : 'Shift'
        : es
          ? 'Error suelto'
          : 'Single error';
      return `<li><span>${es ? 'Día' : 'Day'} ${escapeHtml(d.label)}<small>${what[0]!.toUpperCase()}${what.slice(1)}.</small></span><strong>${kind}</strong></li>`;
    })
    .join('');
  const more = bad.length - SHOWN;
  const warnings = all.filter((d) => d.warning).length;
  const recent = all.slice(-10);
  return {
    insight: last.broken.length
      ? drifts(last.broken)
        ? es
          ? `No entregues los resultados del día ${last.label}: los controles se corrieron.`
          : `Do not release the results of day ${last.label}: the controls have shifted.`
        : es
          ? `No entregues los resultados del día ${last.label}: un control salió mal. Investiga antes de repetir.`
          : `Do not release the results of day ${last.label}: a control failed. Investigate before repeating.`
      : es
        ? `El día ${last.label} está bajo control.${last.warning ? ' Un resultado pasó de 2 DE: es un aviso, no un rechazo.' : ''}`
        : `Day ${last.label} is in control.${last.warning ? ' One result went beyond 2 SD: a warning, not a rejection.' : ''}`,
    kpis: [
      kpi(
        es ? 'Días rechazados' : 'Rejected days',
        num(bad.length, lang),
        es ? `de ${num(all.length, lang)}` : `of ${num(all.length, lang)}`,
      ),
      kpi(
        es ? 'Solo aviso' : 'Warning only',
        num(warnings, lang),
        es ? 'pasaron de 2 DE sin romper una regla' : 'beyond 2 SD without breaking a rule',
      ),
      ...used.map((l, k) => {
        const mean = recent.reduce((s, d) => s + d.values[k]!, 0) / recent.length;
        const shift = (mean - l.mean) / l.mean;
        return kpi(
          es
            ? `Control ${k + 1}, últimos ${recent.length} días`
            : `Control ${k + 1}, last ${recent.length} days`,
          Number.isFinite(shift)
            ? `${shift < 0 ? '−' : '+'}${percent(Math.abs(shift), lang, 1)}`
            : '–',
          es ? 'frente a su media' : 'against its mean',
        );
      }),
    ].join(''),
    charts: used.map((l, k) => chart(lang, all, l, k)),
    rows:
      (rows || `<li class="none">${es ? 'Ninguna regla se rompió.' : 'No rule was broken.'}</li>`) +
      (more > 0
        ? `<li class="none">${es ? `Y ${more} días más antes de estos.` : `And ${more} more days before these.`}</li>`
        : ''),
  };
}

export function methodRows(lang: Lang) {
  const names = {
    es: { solo_2de: 'Solo ±2 DE', solo_3de: 'Solo ±3 DE', juntas: 'Las cinco reglas juntas' },
    en: { solo_2de: '±2 SD only', solo_3de: '±3 SD only', juntas: 'The five rules together' },
  }[lang];
  return (['solo_2de', 'solo_3de', 'juntas'] as const).map((k) => ({
    name: names[k],
    false: num(simulation[k].falsas * 100, lang, 1),
    first: percent(simulation[k]['1.5'][0]!, lang),
    fifth: percent(simulation[k]['1.5'][4]!, lang),
    best: k === 'juntas',
  }));
}
