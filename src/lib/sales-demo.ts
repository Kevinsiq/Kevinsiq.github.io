/**
 * Tablero de ventas y KPI del Lab. Datos SINTÉTICOS de una cadena de tiendas
 * inventada, generados con semilla fija. Lo usan el build (HTML inicial) y el
 * navegador (al cambiar filtros), así ambos muestran lo mismo.
 */
import { compact, fmt, pctAbs, pctSigned } from './lab-demo';
import type { Lang } from '../i18n/ui';

export const stores = ['norte', 'centro', 'sur', 'online'] as const;
export const categories = ['hogar', 'cocina', 'textil', 'deco'] as const;
export const periods = ['year', 'half', 'quarter'] as const;
export type Store = (typeof stores)[number];
export type Category = (typeof categories)[number];
export type Period = (typeof periods)[number];
export interface SalesFilter {
  store: Store | 'all';
  category: Category | 'all';
  period: Period;
}
export const allSales: SalesFilter = { store: 'all', category: 'all', period: 'year' };

/** Una fila por mes, tienda y categoría. `month` va de 0 a 23 (ene 2025 – dic 2026). */
export interface SalesRow {
  month: number;
  store: Store;
  category: Category;
  units: number;
  sales: number;
  cost: number;
  tickets: number;
  /** Presupuesto (solo 2026): unidades y ventas. */
  budgetUnits: number;
  budget: number;
}

// Supuestos de la simulación.
const storeSize: Record<Store, number> = { norte: 1.15, centro: 1, sur: 0.85, online: 0.6 };
const storeGrowth: Record<Store, number> = { norte: 1.07, centro: 1.01, sur: 0.99, online: 1.24 };
const catalog: Record<
  Category,
  { units: number; price: number; cost: number; inflation: number; season: number[] }
> = {
  hogar: {
    units: 900,
    price: 32,
    cost: 0.62,
    inflation: 1.03,
    season: [0.9, 0.92, 0.96, 0.98, 1.08, 1, 0.98, 1, 0.97, 0.99, 1.1, 1.42],
  },
  cocina: {
    units: 700,
    price: 45,
    cost: 0.66,
    inflation: 1.04,
    season: [0.86, 0.9, 0.95, 1, 1.26, 1, 0.94, 0.95, 0.96, 1, 1.14, 1.4],
  },
  textil: {
    units: 1100,
    price: 18,
    cost: 0.55,
    inflation: 1.02,
    season: [0.96, 0.98, 0.95, 0.97, 1.04, 1.08, 1.12, 1.06, 0.95, 0.94, 1.02, 1.22],
  },
  deco: {
    units: 620,
    price: 26,
    cost: 0.5,
    inflation: 1.01,
    season: [0.8, 0.92, 0.93, 0.95, 1.1, 0.96, 0.92, 0.94, 0.98, 1.1, 1.3, 1.62],
  },
};
const targetUnits = 1.05;
const targetPrice = 1.03;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateSales(seed = 20261229): SalesRow[] {
  const r = rng(seed);
  const rows: SalesRow[] = [];
  for (const store of stores)
    for (const category of categories) {
      const c = catalog[category];
      const base: SalesRow[] = [];
      for (let month = 0; month < 24; month++) {
        const m = month % 12;
        const second = month >= 12;
        let growth = second ? storeGrowth[store] : 1;
        let price = c.price * (second ? c.inflation : 1);
        // Dos problemas a propósito, para que el tablero tenga algo que encontrar.
        if (second && store === 'sur' && category === 'cocina' && m >= 5) growth *= 0.7;
        if (second && store === 'centro' && category === 'textil' && m >= 7) price *= 0.84;
        const units = Math.round(
          c.units * storeSize[store] * c.season[m]! * growth * (0.95 + r() * 0.1),
        );
        const sales = Math.round(units * price * (0.985 + r() * 0.03));
        const prev = base[month - 12];
        base.push({
          month,
          store,
          category,
          units,
          sales,
          cost: Math.round(units * c.price * c.cost * (second ? 1.025 : 1)),
          tickets: Math.round(units / (1.7 + r() * 0.2)),
          budgetUnits: prev ? Math.round(prev.units * targetUnits) : 0,
          budget: prev ? Math.round(prev.sales * targetUnits * targetPrice) : 0,
        });
      }
      rows.push(...base);
    }
  return rows;
}

const firstMonth: Record<Period, number> = { year: 0, half: 6, quarter: 9 };
const sum = (
  rows: SalesRow[],
  k: 'units' | 'sales' | 'cost' | 'tickets' | 'budget' | 'budgetUnits',
) => rows.reduce((s, r) => s + r[k], 0);

export const salesText = {
  es: {
    title: 'Ventas y KPI, 2026',
    synthetic: 'Datos sintéticos',
    store: 'Tienda',
    category: 'Categoría',
    period: 'Periodo',
    allF: 'Todas',
    stores: { norte: 'Norte', centro: 'Centro', sur: 'Sur', online: 'En línea' },
    categories: { hogar: 'Hogar', cocina: 'Cocina', textil: 'Textil', deco: 'Decoración' },
    periods: { year: 'Todo 2026', half: 'Últimos 6 meses', quarter: 'Últimos 3 meses' },
    months: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
    sales: 'Ventas',
    budget: 'Presupuesto',
    previous: '2025',
    margin: 'Margen bruto',
    ticket: 'Compra promedio',
    compliance: 'Cumplimiento',
    vsPrevious: 'frente a 2025',
    ofBudget: 'del presupuesto',
    points: 'puntos frente a 2025',
    insight: (growth: string, up: boolean, gap: string, below: boolean) =>
      `Las ventas ${up ? 'crecieron' : 'cayeron'} ${growth} frente a 2025 y quedaron ${gap} por ${below ? 'debajo' : 'encima'} del presupuesto.`,
    focus: (where: string, amount: string) =>
      ` La mayor brecha está en ${where}: faltaron ${amount}.`,
    trendTitle: 'Ventas por mes',
    heatTitle: 'Cumplimiento por tienda y categoría',
    heatDesc: 'Ventas divididas entre presupuesto. 100 % es la meta.',
    changeTitle: 'Por qué cambiaron las ventas',
    changeDesc: 'Diferencia frente a 2025, por categoría.',
    split: (volume: string, price: string) =>
      `De ese cambio, ${volume} viene de las unidades vendidas y ${price} del precio.`,
    actTitle: 'Dónde actuar primero',
    actDesc: 'Las tres mayores brechas contra el presupuesto.',
    byUnits: 'Se vendieron menos unidades de lo previsto.',
    byPrice: 'Se vendió a un precio más bajo de lo previsto.',
    none: 'Ninguna combinación está por debajo del presupuesto.',
    download: 'Descargar los datos sintéticos (CSV)',
  },
  en: {
    title: 'Sales and KPIs, 2026',
    synthetic: 'Synthetic data',
    store: 'Store',
    category: 'Category',
    period: 'Period',
    allF: 'All',
    stores: { norte: 'North', centro: 'Downtown', sur: 'South', online: 'Online' },
    categories: { hogar: 'Home', cocina: 'Kitchen', textil: 'Textiles', deco: 'Decor' },
    periods: { year: 'All of 2026', half: 'Last 6 months', quarter: 'Last 3 months' },
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    sales: 'Sales',
    budget: 'Budget',
    previous: '2025',
    margin: 'Gross margin',
    ticket: 'Average purchase',
    compliance: 'Budget attainment',
    vsPrevious: 'vs. 2025',
    ofBudget: 'of budget',
    points: 'points vs. 2025',
    insight: (growth: string, up: boolean, gap: string, below: boolean) =>
      `Sales ${up ? 'grew' : 'fell'} ${growth} vs. 2025 and finished ${gap} ${below ? 'below' : 'above'} budget.`,
    focus: (where: string, amount: string) => ` The largest gap is in ${where}: ${amount} short.`,
    trendTitle: 'Sales by month',
    heatTitle: 'Budget attainment by store and category',
    heatDesc: 'Sales divided by budget. 100% is the target.',
    changeTitle: 'Why sales changed',
    changeDesc: 'Difference vs. 2025, by category.',
    split: (volume: string, price: string) =>
      `Of that change, ${volume} comes from units sold and ${price} from price.`,
    actTitle: 'Where to act first',
    actDesc: 'The three largest gaps against budget.',
    byUnits: 'Fewer units were sold than planned.',
    byPrice: 'Items sold at a lower price than planned.',
    none: 'No combination is below budget.',
    download: 'Download the synthetic data (CSV)',
  },
} as const;

const money = (lang: Lang, v: number) => `${v < 0 ? '−' : ''}$${compact(lang, Math.abs(v))}`;
const moneySigned = (lang: Lang, v: number) => (v > 0 ? `+${money(lang, v)}` : money(lang, v));
const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export interface SalesPanels {
  insight: string;
  kpis: string;
  trend: string;
  heat: string;
  change: string;
  split: string;
  act: string;
}

export function renderSales(lang: Lang, rows: SalesRow[], f: SalesFilter): SalesPanels {
  const t = salesText[lang];
  const from = firstMonth[f.period];
  const inScope = (r: SalesRow) =>
    (f.store === 'all' || r.store === f.store) &&
    (f.category === 'all' || r.category === f.category);
  const inPeriod = (r: SalesRow) => r.month % 12 >= from;
  const scoped = rows.filter(inScope);
  const now = scoped.filter((r) => r.month >= 12 && inPeriod(r));
  const before = scoped.filter((r) => r.month < 12 && inPeriod(r));

  const sales = sum(now, 'sales');
  const salesBefore = sum(before, 'sales');
  const budget = sum(now, 'budget');
  const growth = sales / salesBefore - 1;
  const gap = sales / budget - 1;
  const margin = 1 - sum(now, 'cost') / sales;
  const marginBefore = 1 - sum(before, 'cost') / salesBefore;
  const ticket = sales / sum(now, 'tickets');
  const ticketBefore = salesBefore / sum(before, 'tickets');

  // Brecha de cada tienda y categoría contra el presupuesto, y su causa principal.
  const cells = stores.flatMap((store) =>
    categories.map((category) => {
      const cur = rows.filter(
        (r) => r.month >= 12 && inPeriod(r) && r.store === store && r.category === category,
      );
      const s = sum(cur, 'sales');
      const b = sum(cur, 'budget');
      const u = sum(cur, 'units');
      const bu = sum(cur, 'budgetUnits');
      return {
        store,
        category,
        ratio: s / b,
        gap: s - b,
        unitsGap: (u - bu) * (b / bu),
        priceGap: (s / u - b / bu) * u,
        active:
          (f.store === 'all' || f.store === store) &&
          (f.category === 'all' || f.category === category),
      };
    }),
  );
  const worst = cells
    .filter((c) => c.active && c.gap < 0)
    .sort((a, b) => a.gap - b.gap)
    .slice(0, 3);
  const name = (c: { store: Store; category: Category }) =>
    `${t.stores[c.store]} · ${t.categories[c.category]}`;

  const kpi = (label: string, value: string, sub: string) =>
    `<div><dt>${label}</dt><dd>${value}</dd><dd class="sub">${sub}</dd></div>`;
  // Redondeado antes de mostrar el signo, para no escribir «-0,0».
  const pts = Math.round((margin - marginBefore) * 1000) / 10 || 0;
  const kpis = [
    kpi(t.sales, money(lang, sales), `${pctSigned(lang, growth)} ${t.vsPrevious}`),
    kpi(t.compliance, pctAbs(lang, sales / budget), `${moneySigned(lang, sales - budget)}`),
    kpi(t.margin, pctAbs(lang, margin), `${pts > 0 ? '+' : ''}${fmt(lang, pts, 1)} ${t.points}`),
    kpi(
      t.ticket,
      `$${fmt(lang, ticket, 2)}`,
      `${pctSigned(lang, ticket / ticketBefore - 1)} ${t.vsPrevious}`,
    ),
  ].join('');
  const insight =
    t.insight(pctAbs(lang, Math.abs(growth)), growth >= 0, pctAbs(lang, Math.abs(gap)), gap < 0) +
    (worst[0] ? t.focus(name(worst[0]), money(lang, -worst[0].gap)) : '');

  // ---- Ventas por mes: barras, presupuesto (marca) y 2025 (línea) ----
  const W = 720;
  const H = 300;
  const pad = { top: 14, right: 8, bottom: 30, left: 92 };
  const month = (m: number, k: 'sales' | 'budget') =>
    sum(
      scoped.filter((r) => r.month === m),
      k,
    );
  const cur = t.months.map((_, m) => month(m + 12, 'sales'));
  const bud = t.months.map((_, m) => month(m + 12, 'budget'));
  const prev = t.months.map((_, m) => month(m, 'sales'));
  const peak = Math.max(...cur, ...bud, ...prev);
  const p10 = 10 ** Math.floor(Math.log10(peak));
  const max = ([1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].find((s) => peak <= s * p10) ?? 10) * p10;
  const slot = (W - pad.left - pad.right) / 12;
  const x = (m: number) => pad.left + slot * (m + 0.5);
  const y = (v: number) => H - pad.bottom - (v / max) * (H - pad.top - pad.bottom);
  const bw = slot * 0.62;
  const trend = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${attr(`${t.trendTitle}. ${t.months.map((m, i) => `${m}: ${money(lang, cur[i]!)}`).join(', ')}`)}">
${[0, 0.25, 0.5, 0.75, 1].map((k) => `<line class="gridline" x1="${pad.left}" x2="${W - pad.right}" y1="${y(k * max)}" y2="${y(k * max)}"/><text x="${pad.left - 8}" y="${y(k * max)}" dy="0.32em" text-anchor="end">${money(lang, k * max)}</text>`).join('')}
${t.months
  .map((label, m) => {
    const top = y(cur[m]!);
    const tip = `${label} 2026 · ${t.sales}: ${money(lang, cur[m]!)} · ${t.budget}: ${money(lang, bud[m]!)} · ${t.previous}: ${money(lang, prev[m]!)}`;
    return `<g class="${m < from ? 'off' : ''}"><path class="bar" d="M${x(m) - bw / 2},${H - pad.bottom} V${top + 4} q0,-4 4,-4 H${x(m) + bw / 2 - 4} q4,0 4,4 V${H - pad.bottom} Z"/><line class="goal" x1="${x(m) - bw / 2 - 5}" x2="${x(m) + bw / 2 + 5}" y1="${y(bud[m]!)}" y2="${y(bud[m]!)}"/></g><text class="${m % 2 ? 'odd' : ''}" x="${x(m)}" y="${H - 9}" text-anchor="middle">${label}</text><rect class="hit" x="${x(m) - slot / 2}" y="${pad.top}" width="${slot}" height="${H - pad.top - pad.bottom}" data-tip="${attr(tip)}"/>`;
  })
  .join('')}
<polyline class="prev" points="${prev.map((v, m) => `${x(m).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/></svg>`;

  // ---- Mapa de cumplimiento ----
  const heat =
    `<thead><tr><td></td>${categories.map((c) => `<th scope="col">${t.categories[c]}</th>`).join('')}</tr></thead><tbody>` +
    stores
      .map(
        (s) =>
          `<tr><th scope="row">${t.stores[s]}</th>${cells
            .filter((c) => c.store === s)
            .map((c) => {
              const strength = Math.min(42, Math.abs(c.ratio - 1) * 240).toFixed(0);
              const color = c.ratio < 1 ? '--series-2' : '--series-1';
              const tip = `${name(c)}: ${moneySigned(lang, c.gap)} ${lang === 'es' ? 'frente al presupuesto' : 'vs. budget'}`;
              return `<td class="num ${c.active ? '' : 'off'}" style="background:color-mix(in oklab, var(${color}) ${strength}%, var(--bg))" data-tip="${attr(tip)}">${pctAbs(lang, c.ratio, 0)}</td>`;
            })
            .join('')}</tr>`,
      )
      .join('') +
    '</tbody>';

  // ---- Cambio frente a 2025, por categoría; y efecto de unidades y precio ----
  let volume = 0;
  let price = 0;
  for (const store of stores)
    for (const category of categories) {
      const a = before.filter((r) => r.store === store && r.category === category);
      const b = now.filter((r) => r.store === store && r.category === category);
      if (!a.length) continue;
      const p0 = sum(a, 'sales') / sum(a, 'units');
      volume += (sum(b, 'units') - sum(a, 'units')) * p0;
      price += sum(b, 'sales') - sum(b, 'units') * p0;
    }
  const deltas = categories
    .filter((c) => f.category === 'all' || f.category === c)
    .map((c) => ({
      label: t.categories[c],
      v:
        sum(
          now.filter((r) => r.category === c),
          'sales',
        ) -
        sum(
          before.filter((r) => r.category === c),
          'sales',
        ),
    }))
    .sort((a, b) => b.v - a.v);
  const scale = Math.max(...deltas.map((d) => Math.abs(d.v)), 1);
  const change = deltas
    .map((d) => {
      const w = ((Math.abs(d.v) / scale) * 50).toFixed(1);
      return `<li><span>${d.label}</span><span class="track"><span class="${d.v < 0 ? 'neg' : 'pos'}" style="width:${w}%"></span></span><span class="num">${moneySigned(lang, d.v)}</span></li>`;
    })
    .join('');

  const act = worst.length
    ? worst
        .map(
          (c) =>
            `<li><span class="num">${money(lang, c.gap)}</span><span><strong>${name(c)}</strong><br>${c.unitsGap <= c.priceGap ? t.byUnits : t.byPrice}</span></li>`,
        )
        .join('')
    : `<li class="none">${t.none}</li>`;

  return {
    insight,
    kpis,
    trend,
    heat,
    change,
    split: t.split(moneySigned(lang, volume), moneySigned(lang, price)),
    act,
  };
}

export function csvSales(rows: SalesRow[]) {
  const head =
    'fecha,tienda,categoria,unidades,ventas_usd,costo_usd,compras,presupuesto_unidades,presupuesto_usd';
  const line = (r: SalesRow) =>
    [
      `${2025 + Math.floor(r.month / 12)}-${String((r.month % 12) + 1).padStart(2, '0')}-01`,
      salesText.es.stores[r.store],
      salesText.es.categories[r.category],
      r.units,
      r.sales,
      r.cost,
      r.tickets,
      r.budgetUnits || '',
      r.budget || '',
    ].join(',');
  return [head, ...rows.map(line)].join('\n');
}
