/** Lo común de los demos en los que se pega una tabla. */
import { escapeHtml, num } from './format';
import type { Lang } from '../i18n/ui';

/** Lo que el visitante eligió además de la tabla. */
export interface Choices {
  /** Preguntas invertidas y preguntas quitadas, por posición. */
  flip: Set<number>;
  drop: Set<number>;
  how: string;
}
export const freshChoices = (): Choices => ({
  flip: new Set(),
  drop: new Set(),
  how: 'ya_existian',
});
export interface View {
  insight: string;
  /** Explicación de una o dos frases bajo el resultado. */
  about: string;
  kpis: string;
  cards: { title: string; html: string; wide?: boolean }[];
}

/** Celdas separadas por tabulación, punto y coma, espacios o comas. */
export const cells = (text: string) =>
  text
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) =>
      (/[\t;]/.test(l)
        ? l.split(/[\t;]/)
        : /\s/.test(l.trim())
          ? l.trim().split(/,?\s+/)
          : l.split(',')
      ).map((c) => c.trim()),
    );
export const toNumber = (c: string) =>
  /^[-+]?\d+([.,]\d+)?$/.test(c) ? Number(c.replace(',', '.')) : NaN;

export const table = (head: string[], rows: (string | { cells: string[]; mark: boolean })[]) =>
  `<div class="scroll"><table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) =>
      typeof r === 'string'
        ? r
        : `<tr${r.mark ? ' class="mark"' : ''}>${r.cells.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`,
    )
    .join('')}</tbody></table></div>`;

export const signed = (v: number | null, lang: Lang, digits = 2) =>
  v === null ? '–' : num(v, lang, digits).replace('-', '−');

interface Point {
  x: number;
  y: number;
  label?: string;
  tip: string;
  second?: boolean;
  /** En gris, detrás del grupo que interesa. */
  off?: boolean;
}
/** Nube de puntos con ejes propios. */
export function scatter(o: {
  label: string;
  x: { title: string; ticks: number[]; format: (v: number) => string };
  y: { title: string; ticks: number[]; format: (v: number) => string };
  points: Point[];
  /** Ocupa todo el ancho: el texto puede ser más pequeño. */
  wide?: boolean;
  extra?: (x: (v: number) => number, y: (v: number) => number) => string;
}) {
  const [W, H, L, R, T, B] = [760, 380, 74, 34, 40, 66];
  const [x0, x1] = [o.x.ticks[0]!, o.x.ticks.at(-1)!];
  const [y0, y1] = [o.y.ticks[0]!, o.y.ticks.at(-1)!];
  const x = (v: number) => L + ((v - x0) / (x1 - x0)) * (W - L - R);
  const y = (v: number) => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);
  const grid =
    o.y.ticks
      .map(
        (v) =>
          `<line class="axis" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 10}" y="${y(v) + 6}" text-anchor="end">${o.y.format(v)}</text>`,
      )
      .join('') +
    o.x.ticks
      .map(
        (v) => `<text x="${x(v)}" y="${H - B + 26}" text-anchor="middle">${o.x.format(v)}</text>`,
      )
      .join('');
  const marks = o.points
    .map((p) => {
      const [cx, cy] = [x(p.x).toFixed(1), y(p.y).toFixed(1)];
      const dot = `<circle class="dot${p.off ? ' off' : p.second ? ' said' : ''}" cx="${cx}" cy="${cy}" r="${p.label ? 17 : 6}" data-tip="${escapeHtml(p.tip)}"/>`;
      return p.label
        ? `${dot}<text class="on" x="${cx}" y="${(Number(cy) + 6).toFixed(1)}" text-anchor="middle">${p.label}</text>`
        : dot;
    })
    .join('');
  return `<div class="plot${o.wide ? '' : ' large'}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label}">${grid}${o.extra?.(x, y) ?? ''}${marks}<text x="${L}" y="20">${o.y.title}</text><text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">${o.x.title}</text></svg></div>`;
}
