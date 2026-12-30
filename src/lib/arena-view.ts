/** Formulario y resultado de la competencia de pronósticos. */
import { compete, minimum, shopSeries, type ModelId } from './arena';
import { parseList } from './decisions';
import type { Form, Result, Values } from './decisions-view';
import { fmt, pctAbs } from './lab-demo';
import type { Lang } from '../i18n/ui';

const names: Record<Lang, Record<ModelId, string>> = {
  es: {
    last: 'Repetir el último dato',
    season: 'Repetir el ciclo anterior',
    mean: 'Promedio reciente',
    ses: 'Suavizado exponencial',
    holt: 'Holt con tendencia',
    hw: 'Holt-Winters',
    theta: 'Theta',
    lags: 'Regresión ridge con rezagos',
    mix: 'Combinación de modelos',
  },
  en: {
    last: 'Repeat the last value',
    season: 'Repeat the previous cycle',
    mean: 'Recent average',
    ses: 'Exponential smoothing',
    holt: 'Holt with trend',
    hw: 'Holt-Winters',
    theta: 'Theta',
    lags: 'Ridge regression with lags',
    mix: 'Model combination',
  },
};

export function arenaForm(lang: Lang): Form {
  const es = lang === 'es';
  return {
    title: es ? 'Competencia de pronósticos' : 'Forecasting contest',
    note: es
      ? 'El ejemplo son ventas diarias reales de una tienda en línea británica (Online Retail II, UCI). Cámbialas por las tuyas: no se envían a ningún lado.'
      : 'The sample is real daily sales from a British online shop (Online Retail II, UCI). Replace them with yours: nothing is sent anywhere.',
    chart: es ? 'Lo que pasó y lo que viene' : 'What happened and what comes next',
    groups: [
      {
        title: es ? 'Tu historia' : 'Your history',
        inputs: [
          {
            name: 'series',
            label: es
              ? 'Un número por línea, del más antiguo al más reciente'
              : 'One number per line, oldest to newest',
            value: shopSeries.join('\n'),
            type: 'area',
          },
        ],
      },
      {
        title: es ? 'Tu pregunta' : 'Your question',
        inputs: [
          {
            name: 'every',
            label: es ? 'Cada número es un' : 'Each number is a',
            value: '7',
            type: 'select',
            options: [
              ['7', es ? 'día' : 'day'],
              ['52', es ? 'semana' : 'week'],
              ['12', es ? 'mes' : 'month'],
              ['4', es ? 'trimestre' : 'quarter'],
            ],
          },
          {
            name: 'ahead',
            label: es ? 'Cuántos quieres pronosticar' : 'How many to forecast',
            value: '14',
            min: 1,
            max: 60,
          },
        ],
      },
    ],
  };
}

const units: Record<Lang, Record<string, [string, string]>> = {
  es: {
    7: ['día', 'días'],
    52: ['semana', 'semanas'],
    12: ['mes', 'meses'],
    4: ['trimestre', 'trimestres'],
  },
  en: {
    7: ['day', 'days'],
    52: ['week', 'weeks'],
    12: ['month', 'months'],
    4: ['quarter', 'quarters'],
  },
};

export function arena(lang: Lang, v: Values): Result | string {
  const es = lang === 'es';
  const y = parseList(v.series ?? '').slice(-730);
  const h = Number(v.ahead);
  if (!(Number.isInteger(h) && h >= 1 && h <= 60))
    return es ? 'Pronostica entre 1 y 60 períodos.' : 'Forecast between 1 and 60 periods.';
  const cycle = Number(v.every);
  const m = y.length >= minimum(cycle, h) ? cycle : 1;
  if (y.length < minimum(m, h))
    return es
      ? `Necesito al menos ${minimum(1, h)} datos para pronosticar ${h}. Tienes ${y.length}.`
      : `I need at least ${minimum(1, h)} values to forecast ${h}. You have ${y.length}.`;
  if (!y.some((x) => x > 0)) return es ? 'Todos los datos están en cero.' : 'All values are zero.';
  const r = compete(y, m, h);
  if (!isFinite(r.ranking[0]!.error))
    return es
      ? 'Los datos recientes están en cero: no hay cómo comparar los modelos.'
      : 'Recent values are zero: there is no way to compare the models.';
  const label = names[lang];
  const [one, many] = units[lang][v.every!] ?? units[lang][7]!;
  const unit = h === 1 ? one : many;
  const total = r.value.reduce((a, b) => a + b, 0);
  const small = Math.max(...y) < 100;
  const n = (x: number, d = small ? 1 : 0) => fmt(lang, x, d);
  const pct = (x: number) => pctAbs(lang, x, 0);
  const baseId: ModelId = m > 1 ? 'season' : 'last';
  const base = r.ranking.find((x) => x.id === baseId)!;
  const top = r.ranking[0]!;
  const simple = label[baseId].toLowerCase();
  const insight =
    base.error - top.error < 0.005
      ? es
        ? `Gana lo más simple: ${simple}. Ningún modelo lo mejora de verdad.`
        : `The simplest wins: ${simple}. No model really improves on it.`
      : es
        ? `Gana ${label[top.id]}: falló ${pct(top.error)}, frente a ${pct(base.error)} de ${simple}.`
        : `${label[top.id]} wins: it missed by ${pct(top.error)}, versus ${pct(base.error)} for ${simple}.`;
  const kpi = (k: string, x: string, sub: string) =>
    `<div><dt>${k}</dt><dd>${x}</dd><dd class="sub">${sub}</dd></div>`;
  const kpis = [
    kpi(
      es ? 'Total estimado' : 'Estimated total',
      n(total, 0),
      es ? `en ${h} ${unit}` : `next ${h} ${unit}`,
    ),
    kpi(
      es ? 'Error del ganador' : 'Winner’s error',
      pct(top.error),
      es ? 'sobre lo que pasó de verdad' : 'of what really happened',
    ),
    kpi(
      es ? 'Pruebas en el pasado' : 'Tests in the past',
      String(r.tests),
      es ? `de ${h} ${unit} cada una` : `of ${h} ${unit} each`,
    ),
    kpi(
      es ? 'El rango acertó' : 'The range was right',
      pct(r.coverage),
      es ? 'la meta era 80 %' : 'the target was 80%',
    ),
  ].join('');

  const W = 720;
  const H = 280;
  const past = y.slice(-Math.max(28, h * 3));
  const N = past.length + h;
  const max = Math.max(...past, ...r.high) * 1.05 || 1;
  const x = (i: number) => 4 + (i / (N - 1)) * (W - 8);
  const Y = (q: number) => 16 + (1 - q / max) * (H - 46);
  const path = (q: number[], from: number) =>
    q.map((p, i) => `${i ? 'L' : 'M'}${x(from + i).toFixed(1)} ${Y(p).toFixed(1)}`).join('');
  const k = past.length;
  const band = `${path(r.high, k)}${r.low
    .map((p, i) => [p, k + i] as const)
    .reverse()
    .map(([p, i]) => `L${x(i).toFixed(1)} ${Y(p).toFixed(1)}`)
    .join('')}Z`;
  const step = (W - 8) / (N - 1);
  const hits = Array.from({ length: N }, (_, i) => {
    const f = i - k;
    const tip =
      f < 0
        ? `${es ? 'Pasó' : 'Actual'}: ${n(past[i]!)}`
        : es
          ? `${one} +${f + 1}: ${n(r.value[f]!)} (entre ${n(r.low[f]!)} y ${n(r.high[f]!)})`
          : `${one} +${f + 1}: ${n(r.value[f]!)} (between ${n(r.low[f]!)} and ${n(r.high[f]!)})`;
    return `<rect class="hit" data-tip="${tip}" x="${(x(i) - step / 2).toFixed(1)}" y="0" width="${step.toFixed(1)}" height="${H}"/>`;
  }).join('');
  const now = x(k - 0.5);
  const alt = es
    ? `Historia reciente y pronóstico de ${h} ${unit}: ${n(total, 0)} en total.`
    : `Recent history and forecast for ${h} ${unit}: ${n(total, 0)} in total.`;
  const plot = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${alt}"><path class="band" d="${band}"/><line class="axis" x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}"/><line class="now" x1="${now.toFixed(1)}" x2="${now.toFixed(1)}" y1="6" y2="${Y(0)}"/><path class="line" d="${path(past, 0)}"/><path class="line next" d="${path([past.at(-1)!, ...r.value], k - 1)}"/><text x="${(now - 8).toFixed(1)}" y="${H - 8}" text-anchor="end">${es ? 'historia' : 'history'}</text><text x="${(now + 8).toFixed(1)}" y="${H - 8}">${es ? 'pronóstico' : 'forecast'}</text>${hits}</svg>`;

  const worst = r.ranking.at(-1)!.error || 1;
  const race = r.ranking
    .map(
      (q, i) =>
        `<li${i ? '' : ' class="first"'}><span>${label[q.id]}</span><span class="track"><i style="width:${Math.max(1, (q.error / worst) * 100).toFixed(1)}%"></i></span><strong>${pctAbs(lang, q.error, 1)}</strong></li>`,
    )
    .join('');
  const card = (title: string, text: string, wide = false) =>
    `<div class="card${wide ? ' wide' : ''}"><h2>${title}</h2>${text}</div>`;
  const fell =
    m === 1 && cycle > 1
      ? es
        ? ' Con esta cantidad de datos no se puede medir la temporada, así que compiten solo los modelos sin ella.'
        : ' With this much data the season cannot be measured, so only models without it compete.'
      : '';
  const details =
    card(
      es ? 'La competencia: cuánto falló cada modelo' : 'The contest: how much each model missed',
      `<ol class="race">${race}</ol>`,
      true,
    ) +
    card(
      es ? 'Cómo se decide' : 'How it is decided',
      `<p>${
        es
          ? `Vuelvo ${r.tests} veces al pasado. En cada una, los modelos ven solo lo anterior y pronostican lo que ya sé que ocurrió. Gana el que menos falla.${fell}`
          : `I go back in time ${r.tests} times. Each time, the models only see what came before and forecast what I already know happened. The one that misses least wins.${fell}`
      }</p>`,
    ) +
    card(
      es ? 'De dónde sale el rango' : 'Where the range comes from',
      `<p>${
        es
          ? 'Es una predicción conforme: usa los errores reales del pasado, sin suponer una campana. El ganador se eligió con estas mismas pruebas, así que en la práctica puede fallar un poco más. No sabe de feriados ni promociones.'
          : 'It is conformal prediction: it uses real past errors, without assuming a bell curve. The winner was chosen on these same tests, so in practice it may miss by a little more. It does not know about holidays or promotions.'
      }</p>`,
    );
  return { insight, kpis, plot, details };
}
