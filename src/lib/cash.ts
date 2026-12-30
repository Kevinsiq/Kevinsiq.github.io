/** ¿Me alcanzará la caja? Las mismas reglas que flujo-de-caja/caja.py. */
import { kpi, num, percent } from './format';
import type { Field, Values } from './form-demos';
import type { View } from './paste';
import { normals } from './stats';
import type { Lang } from '../i18n/ui';

const RUNS = 10000;
/** Un mes malo suele venir seguido de otro. */
const CARRY = 0.5;

export interface Plan {
  cash: number;
  sales: number;
  spread: number;
  cost: number;
  fixed: number;
  late: number;
  months: number;
  /** Lo que ya te deben al empezar. */
  owed: number;
}

/** Ventas de cada escenario, como múltiplo de lo normal. */
export function draws(spread: number, months: number, carry = CARRY) {
  const s = Math.sqrt(Math.log(1 + spread ** 2));
  const next = normals(1);
  const out = new Float64Array(RUNS * months);
  for (let i = 0; i < RUNS; i++) {
    let z = 0;
    for (let t = 0; t < months; t++) {
      z = t ? carry * z + Math.sqrt(1 - carry ** 2) * next() : next();
      out[i * months + t] = Math.exp(s * z - (s * s) / 2);
    }
  }
  return out;
}

/** Saldo al final de cada mes en cada escenario, y el más bajo de cada uno. */
export function simulate(p: Plan, d: Float64Array) {
  const balance = new Float64Array(d.length);
  const lowest = new Float64Array(RUNS);
  const firstBelow = new Array<number>(p.months).fill(0);
  let broke = 0;
  for (let i = 0; i < RUNS; i++) {
    let [cash, owed, low, below] = [p.cash, p.owed, Infinity, -1];
    for (let t = 0; t < p.months; t++) {
      const sold = p.sales * d[i * p.months + t]!;
      cash += sold * (1 - p.late) + owed - sold * p.cost - p.fixed;
      owed = sold * p.late;
      balance[i * p.months + t] = cash;
      if (cash < low) low = cash;
      if (cash < 0 && below < 0) below = t;
    }
    lowest[i] = low;
    if (below >= 0) {
      broke++;
      firstBelow[below]!++;
    }
  }
  return { balance, lowest, risk: broke / RUNS, firstBelow };
}
const at = (sorted: Float64Array, q: number) => sorted[Math.floor(q * (sorted.length - 1))]!;

export const fields = (lang: Lang): Field[] => {
  const es = lang === 'es';
  const level = es
    ? [
        ['0.1', 'Poco'],
        ['0.25', 'Más o menos'],
        ['0.45', 'Mucho'],
      ]
    : [
        ['0.1', 'A little'],
        ['0.25', 'Somewhat'],
        ['0.45', 'A lot'],
      ];
  return [
    {
      name: 'cash',
      kind: 'number',
      label: es ? 'Dinero en caja hoy ($)' : 'Cash today ($)',
      value: '4000',
      min: 0,
    },
    {
      name: 'sales',
      kind: 'number',
      label: es ? 'Ventas de un mes normal ($)' : 'Sales in a normal month ($)',
      value: '12000',
      min: 1,
    },
    {
      name: 'fixed',
      kind: 'number',
      label: es ? 'Gastos fijos al mes ($)' : 'Fixed costs per month ($)',
      value: '6000',
      min: 0,
    },
    {
      name: 'cost',
      kind: 'number',
      label: es
        ? 'De cada $100 vendidos, cuánto te cuesta la mercadería ($)'
        : 'Out of every $100 sold, what the goods cost you ($)',
      value: '45',
      min: 0,
      max: 100,
    },
    {
      name: 'late',
      kind: 'number',
      label: es
        ? 'De cada $100 vendidos, cuánto cobras un mes después ($)'
        : 'Out of every $100 sold, what you collect a month later ($)',
      value: '40',
      min: 0,
      max: 100,
    },
    {
      name: 'spread',
      kind: 'choice',
      label: es
        ? '¿Cuánto cambian tus ventas de un mes a otro?'
        : 'How much do your sales change from month to month?',
      value: '0.25',
      options: level as [string, string][],
    },
  ];
};

export function view(lang: Lang, v: Values): string | View {
  const es = lang === 'es';
  const n = (k: string) => Number(v[k]);
  const all = ['cash', 'sales', 'fixed', 'cost', 'late'];
  if (
    all.some((k) => v[k]!.trim() === '' || !(n(k) >= 0) || n(k) > 1e9) ||
    n('cost') > 100 ||
    n('late') > 100 ||
    !n('sales')
  )
    return es
      ? 'Completa todo con números positivos. Los dos últimos van de 0 a 100.'
      : 'Fill everything in with positive numbers. The last two go from 0 to 100.';
  const months = 12;
  const late = n('late') / 100;
  const p: Plan = {
    cash: n('cash'),
    sales: n('sales'),
    fixed: n('fixed'),
    cost: n('cost') / 100,
    late,
    spread: n('spread'),
    months,
    owed: n('sales') * late,
  };
  const d = draws(p.spread, months);
  const r = simulate(p, d);
  const money = (x: number) => `${x < 0 ? '−' : ''}$${num(Math.abs(x), lang)}`;
  const lowest = r.lowest.slice().sort();
  const extra = Math.max(0, Math.ceil(-at(lowest, 0.05) / 100) * 100);
  const worst = r.firstBelow.indexOf(Math.max(...r.firstBelow));
  const bands = Array.from({ length: months }, (_, t) => {
    const col = new Float64Array(RUNS);
    for (let i = 0; i < RUNS; i++) col[i] = r.balance[i * months + t]!;
    col.sort();
    return [0.05, 0.5, 0.95].map((q) => at(col, q));
  });
  const average = p.sales * (1 - p.cost) - p.fixed;
  const levers: [string, number][] = [
    [es ? 'Como estás hoy' : 'As you are today', r.risk],
    [
      es
        ? 'Cobrar a tiempo la mitad de lo que hoy llega tarde'
        : 'Collect on time half of what now comes late',
      simulate({ ...p, late: late / 2 }, d).risk,
    ],
    [
      es ? 'Bajar 10 % los gastos fijos' : 'Cut fixed costs by 10%',
      simulate({ ...p, fixed: p.fixed * 0.9 }, d).risk,
    ],
    [es ? 'Vender 10 % más' : 'Sell 10% more', simulate({ ...p, sales: p.sales * 1.1 }, d).risk],
  ];
  const of100 = (x: number) =>
    x > 0 && x < 0.005
      ? es
        ? 'menos de 1'
        : 'fewer than 1'
      : x < 1 && x >= 0.995
        ? es
          ? 'más de 99'
          : 'more than 99'
        : num(x * 100, lang);
  const insight =
    average < 0
      ? es
        ? `En un mes normal pierdes ${money(-average)}. ${p.cash + average * months < 0 ? 'La caja se acaba antes de un año, aunque nada salga mal.' : 'Tu caja aguanta este año, pero no para siempre.'}`
        : `In a normal month you lose ${money(-average)}. ${p.cash + average * months < 0 ? 'Cash runs out within a year, even if nothing goes wrong.' : 'Your cash lasts this year, but not forever.'}`
      : r.risk < 0.005
        ? es
          ? 'Con estos números, casi ningún escenario te deja sin dinero en 12 meses.'
          : 'With these numbers, almost no scenario leaves you out of cash in 12 months.'
        : es
          ? `Un mes normal te deja ${money(average)}. Aun así, en ${of100(r.risk)} de cada 100 escenarios te quedas sin dinero.`
          : `A normal month leaves you ${money(average)}. Even so, you run out of cash in ${of100(r.risk)} out of 100 scenarios.`;
  // Gráfico: banda de los saldos y su línea central.
  const [W, H, L, R, T, B] = [760, 360, 104, 16, 40, 60];
  const top = Math.max(0, p.cash, ...bands.map((b) => b[2]!));
  const bottom = Math.min(0, ...bands.map((b) => b[0]!));
  const x = (m: number) => L + (m / months) * (W - L - R);
  const y = (m: number) => T + ((top - m) / (top - bottom || 1)) * (H - T - B);
  const line = (k: number) =>
    [[0, p.cash], ...bands.map((b, t) => [t + 1, b[k]!])].map(
      ([a, b]) => `${x(a!).toFixed(1)} ${y(b!).toFixed(1)}`,
    );
  const ticks = [...new Set([top, 0, bottom])].filter(
    (m, _, a) => m === 0 || Math.abs(y(m) - y(0)) > 24 || a.length === 1,
  );
  const chart = `<div class="plot"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${es ? 'Saldo de caja en los próximos 12 meses' : 'Cash balance over the next 12 months'}"><text x="${L}" y="18">${es ? 'Dinero en caja' : 'Cash'}</text>${ticks.map((m) => `<line class="${m === 0 ? 'limit' : 'axis'}" x1="${L}" x2="${W - R}" y1="${y(m)}" y2="${y(m)}"/><text x="${L - 10}" y="${y(m) + 5}" text-anchor="end">${money(Math.round(m))}</text>`).join('')}<path class="band" d="M${line(2).join('L')}L${line(0).reverse().join('L')}Z"/><path class="line" d="M${line(1).join('L')}"/>${[3, 6, 9, 12].map((m) => `<text x="${x(m)}" y="${H - B + 26}" text-anchor="${m === 12 ? 'end' : 'middle'}">${es ? 'mes' : 'month'} ${m}</text>`).join('')}${bands.map((b, t) => `<rect class="hit" x="${x(t + 0.5)}" y="${T}" width="${(W - L - R) / months}" height="${H - T - B}" data-tip="${es ? 'Mes' : 'Month'} ${t + 1}: ${es ? 'lo más probable' : 'most likely'} ${money(b[1]!)}; ${es ? 'entre' : 'between'} ${money(b[0]!)} ${es ? 'y' : 'and'} ${money(b[2]!)}"/>`).join('')}</svg></div>`;
  return {
    insight,
    about: es
      ? 'Cada escenario es un año posible: algunos meses venden menos, y un mes malo suele venir seguido de otro.'
      : 'Each scenario is one possible year: some months sell less, and a bad month is often followed by another.',
    kpis: [
      kpi(
        es ? 'Riesgo de quedarte sin dinero' : 'Risk of running out of cash',
        percent(r.risk, lang),
        es ? 'en los próximos 12 meses' : 'in the next 12 months',
      ),
      kpi(
        es ? 'Dinero extra que necesitas' : 'Extra cash you need',
        money(extra),
        es ? 'para bajar ese riesgo a 5 %' : 'to bring that risk down to 5%',
      ),
      kpi(
        es ? 'Cuándo suele faltar' : 'When it usually falls short',
        r.risk >= 0.005 ? `${es ? 'Mes' : 'Month'} ${worst + 1}` : '–',
        es ? 'el primer mes en rojo más común' : 'the most common first month in the red',
      ),
    ].join(''),
    cards: [
      {
        title: es ? 'Tu caja, mes a mes' : 'Your cash, month by month',
        wide: true,
        html: `${chart}<p class="small">${es ? 'La línea es el escenario del medio. La zona de color reúne 90 de cada 100 escenarios.' : 'The line is the middle scenario. The coloured area holds 90 out of 100 scenarios.'}</p>`,
      },
      {
        title: es ? '¿Qué ayuda más?' : 'What helps most?',
        wide: true,
        html: `<ul class="race">${levers.map(([name, k], i) => `<li${i ? '' : ' class="first"'}><span>${name}</span><span class="track"><i style="width:${(k * 100).toFixed(1)}%"></i></span><strong>${percent(k, lang)}</strong></li>`).join('')}</ul><p class="small">${es ? 'Riesgo de quedarte sin dinero con cada cambio, uno a la vez.' : 'Risk of running out of cash with each change, one at a time.'}</p>`,
      },
    ],
  };
}
