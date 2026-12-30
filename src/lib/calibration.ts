/** Gráfica de calibración: barras con lo que pasó y un punto con lo que dijo el modelo. */
import { num } from './format';
import type { Lang } from '../i18n/ui';

/** [desde, hasta, casos, lo que dijo el modelo, lo que pasó] */
export type Band = [number, number, number, number, number];

export function calibrationPlot(
  lang: Lang,
  bands: Band[],
  t: { label: string; axis: string; tip: (n: string, said: string, real: string) => string },
) {
  const [W, H, B, L, max] = [760, 300, 58, 74, 0.8];
  const step = (W - L) / bands.length;
  const y = (v: number) => H - B - (v / max) * (H - B - 16);
  const f = (n: number) => num(n * 100, lang, Number.isInteger(Math.round(n * 1000) / 10) ? 0 : 1);
  const sign = lang === 'es' ? ' %' : '%';
  const grid = [0, 0.4, 0.8]
    .map(
      (v) =>
        `<line class="axis" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 10}" y="${y(v) + 5}" text-anchor="end">${f(v)}${sign}</text>`,
    )
    .join('');
  const marks = bands
    .map(([a, b, n, said, real], i) => {
      const x = L + i * step;
      const name = i === 0 ? `&lt;${f(b)}` : b === 1 ? `&gt;${f(a)}` : `${f(a)}–${f(b)}`;
      return `<rect class="bar" x="${x + 6}" y="${y(real)}" width="${step - 12}" height="${H - B - y(real)}" rx="3"/><circle class="dot said" cx="${x + step / 2}" cy="${y(said)}" r="7"/><text x="${x + step / 2}" y="${H - B + 24}" text-anchor="middle">${name}</text><rect class="hit" data-tip="${t.tip(num(n, lang), `${f(said)}${sign}`, `${f(real)}${sign}`)}" x="${x}" y="0" width="${step}" height="${H}"/>`;
    })
    .join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t.label}">${grid}${marks}<text x="${(L + W) / 2}" y="${H - 6}" text-anchor="middle">${t.axis}</text></svg>`;
}
