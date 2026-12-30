/** Probabilidades de un partido con la fuerza de cada equipo (pronostico-futbol/modelo.py). */
import raw from '../data/futbol-demo.json';
import { calibrationPlot, type Band } from './calibration';
import { escapeHtml, kpi, num, percent } from './format';
import type { Lang } from '../i18n/ui';

export const leagues = ['en.1', 'es.1'] as const;
export type League = (typeof leagues)[number];
interface Strength {
  base: number;
  casa: number;
  /** [ataque, defensa]: más ataque, más goles; más defensa, más goles recibidos. */
  equipos: Record<string, [number, number]>;
}
const data = raw.ligas as unknown as Record<League, Strength>;
export const teams = (l: League) => Object.keys(data[l].equipos);
export const start = { league: 'es.1', home: 'Real Madrid CF', away: 'FC Barcelona' } as const;

const MAX = 10;
const poisson = (mean: number) => {
  const p = [Math.exp(-mean)];
  for (let k = 1; k <= MAX; k++) p.push((p[k - 1]! * mean) / k);
  return p;
};

export function match(l: League, home: string, away: string) {
  const { base, casa, equipos } = data[l];
  const [h, a] = [equipos[home]!, equipos[away]!];
  const goals = [Math.exp(base + casa + h[0] + a[1]), Math.exp(base + a[0] + h[1])] as const;
  const [p, q] = [poisson(goals[0]), poisson(goals[1])];
  const total = p.reduce((s, v) => s + v, 0) * q.reduce((s, v) => s + v, 0);
  const grid = p.map((x) => q.map((y) => (x * y) / total));
  const sum = (ok: (i: number, j: number) => boolean) =>
    grid.reduce((s, row, i) => s + row.reduce((t, v, j) => t + (ok(i, j) ? v : 0), 0), 0);
  return {
    goals,
    grid,
    home: sum((i, j) => i > j),
    draw: sum((i, j) => i === j),
    away: sum((i, j) => i < j),
  };
}

export function matchView(lang: Lang, l: League, home: string, away: string) {
  const es = lang === 'es';
  if (home === away) return es ? 'Elige dos equipos distintos.' : 'Choose two different teams.';
  const m = match(l, home, away);
  const top = Math.max(m.home, m.draw, m.away);
  const best = top === m.home ? home : top === m.away ? away : null;
  let score = [0, 0];
  m.grid.forEach((row, i) =>
    row.forEach((v, j) => {
      if (v > m.grid[score[0]!]![score[1]!]!) score = [i, j];
    }),
  );
  const [i, j] = score as [number, number];
  const bar = (cls: string, name: string, p: number) =>
    `<li><span>${escapeHtml(name)}</span><span class="track"><i class="${cls}" style="width:${(p * 100).toFixed(1)}%"></i></span><strong>${percent(p, lang)}</strong></li>`;
  // Mapa de marcadores de 0 a 5 goles; el tono dice qué tan probable es cada uno.
  const peak = m.grid[i]![j]!;
  const shown = [0, 1, 2, 3, 4, 5];
  const rows = shown
    .map(
      (g) =>
        `<tr><th scope="row">${g}</th>${shown
          .map((k) => {
            const p = m.grid[g]![k]!;
            return `<td style="--p:${Math.round((p / peak) * 60)}%"${g === i && k === j ? ' class="peak"' : ''}>${num(p * 100, lang, p < 0.0995 ? 1 : 0)}</td>`;
          })
          .join('')}</tr>`,
    )
    .join('');
  return {
    insight:
      best === null
        ? es
          ? `Lo más probable es el empate: ${percent(top, lang)}.`
          : `A draw is the most likely result: ${percent(top, lang)}.`
        : es
          ? `${best} es el favorito, con ${percent(top, lang)}. Aun así, ${Math.round((1 - top) * 100)} de cada 100 veces no gana.`
          : `${best} is the favourite, at ${percent(top, lang)}. Even so, it fails to win ${Math.round((1 - top) * 100)} times out of 100.`,
    bars:
      bar('home', es ? `Gana ${home}` : `${home} wins`, m.home) +
      bar('draw', es ? 'Empate' : 'Draw', m.draw) +
      bar('away', es ? `Gana ${away}` : `${away} wins`, m.away),
    goals: es
      ? `Goles esperados: ${home} ${num(m.goals[0], lang, 1)}, ${away} ${num(m.goals[1], lang, 1)}. El marcador más probable es ${i}-${j}, y ocurre solo ${Math.round(peak * 100)} de cada 100 veces.`
      : `Expected goals: ${home} ${num(m.goals[0], lang, 1)}, ${away} ${num(m.goals[1], lang, 1)}. The likeliest score is ${i}-${j}, and it happens only ${Math.round(peak * 100)} times out of 100.`,
    table: `<table><caption class="small">${es ? `Filas: goles de ${escapeHtml(home)}. Columnas: goles de ${escapeHtml(away)}.` : `Rows: goals by ${escapeHtml(home)}. Columns: goals by ${escapeHtml(away)}.`}</caption><thead><tr><td></td>${shown.map((g) => `<th scope="col">${g}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`,
  };
}

const r = raw.resultados;
export const testKpis = (lang: Lang) => {
  const es = lang === 'es';
  return [
    kpi(
      es ? 'Partidos de prueba' : 'Test matches',
      num(r.partidos_de_prueba, lang),
      es ? 'temporada 2025-26, sin verla antes' : '2025-26 season, never seen before',
    ),
    kpi(
      es ? 'Acierta el resultado' : 'Gets the result right',
      percent(r.modelo.aciertos, lang),
      es
        ? `decir siempre «local»: ${percent(r.frecuencias.aciertos, lang)}`
        : `always saying “home”: ${percent(r.frecuencias.aciertos, lang)}`,
    ),
    kpi(
      es ? 'Empates que esperaba' : 'Draws it expected',
      percent(r.empates.modelo, lang),
      es ? `hubo ${percent(r.empates.real, lang)}` : `there were ${percent(r.empates.real, lang)}`,
    ),
  ].join('');
};
export const trustPlot = (lang: Lang) =>
  calibrationPlot(
    lang,
    r.calibracion as Band[],
    lang === 'es'
      ? {
          label: 'Probabilidad que dio el modelo y frecuencia real, por tramo',
          axis: 'Probabilidad que dio el modelo (%)',
          tip: (n, said, real) => `${n} pronósticos: el modelo dijo ${said}, ocurrió ${real}`,
        }
      : {
          label: 'Probability given by the model and actual frequency, by band',
          axis: 'Probability given by the model (%)',
          tip: (n, said, real) => `${n} forecasts: the model said ${said}, it happened ${real}`,
        },
  );
