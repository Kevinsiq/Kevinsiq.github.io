/** Tipos de clientes (clientes-y-compras/analisis.py). */
import raw from '../data/clientes-demo.json';
import type { Field, Values } from './form-demos';
import { kpi, num, percent } from './format';
import { scatter, table, type View } from './paste';
import type { Lang } from '../i18n/ui';

const names: Record<Lang, string[]> = {
  es: ['Fieles', 'En riesgo de enfriarse', 'Recién llegados', 'Alejados'],
  en: ['Loyal', 'Cooling off', 'Newcomers', 'Gone quiet'],
};
const advice: Record<Lang, string[]> = {
  es: [
    'Cuídalos: atención directa, aviso de novedades y prioridad si algo se agota. Perder uno cuesta mucho.',
    'Ya compraron varias veces y llevan unos dos meses sin volver. Es el grupo donde un recordatorio a tiempo tiene más que rescatar.',
    'Compraron hace poco y todavía poco. Dales un motivo para volver pronto y mira cuántos pasan a Fieles.',
    'La mayoría compró una sola vez, hace meses. Un mensaje general y barato basta; no gastes aquí tu presupuesto.',
  ],
  en: [
    'Look after them: direct contact, news first and priority when something runs out. Losing one is expensive.',
    'They bought several times and have been away for about two months. A timely reminder has the most to rescue here.',
    'They bought recently and still little. Give them a reason to come back soon and track how many become Loyal.',
    'Most bought once, months ago. One cheap, general message is enough; do not spend your budget here.',
  ],
};

export const fields = (lang: Lang): Field[] => [
  {
    name: 'group',
    kind: 'choice',
    label: lang === 'es' ? 'Grupo' : 'Group',
    value: '0',
    options: names[lang].map((n, i) => [String(i), n]),
  },
];

export function view(lang: Lang, v: Values): View {
  const es = lang === 'es';
  const k = Math.min(3, Math.max(0, Number(v.group) || 0));
  const g = raw.grupos[k]!;
  const name = names[lang][k]!;
  const share = g.n / raw.clientes;
  const pounds = (x: number) => `£${num(x, lang)}`;
  // Los puntos del grupo elegido se dibujan al final, encima del resto.
  const points = [...raw.puntos].sort((a, b) => Number(a[3] === k) - Number(b[3] === k));
  return {
    insight: es
      ? `${name}: son el ${percent(share, lang)} de los clientes y trajeron el ${percent(g.parte, lang)} de las ventas.`
      : `${name}: they are ${percent(share, lang)} of customers and brought ${percent(g.parte, lang)} of sales.`,
    about: advice[lang][k]!,
    kpis: [
      kpi(
        es ? 'Volvieron a comprar' : 'Bought again',
        percent(g.vuelve, lang),
        es ? 'en los tres meses siguientes' : 'in the following three months',
      ),
      kpi(
        es ? 'Última compra' : 'Last purchase',
        es ? `${g.dias} días` : `${g.dias} days`,
        es ? 'antes del corte, cliente típico' : 'before the cut-off, typical customer',
      ),
      kpi(
        es ? 'Compras' : 'Purchases',
        num(g.compras, lang),
        es ? 'en nueve meses, cliente típico' : 'in nine months, typical customer',
      ),
      kpi(
        es ? 'Gasto' : 'Spending',
        pounds(g.gasto),
        es ? 'en nueve meses, cliente típico' : 'in nine months, typical customer',
      ),
    ].join(''),
    cards: [
      {
        title: es ? 'El mapa de clientes' : 'The customer map',
        wide: true,
        html: `<p class="small"><span class="key two round"></span>${name}<span class="key quiet round"></span>${es ? 'Los demás' : 'Everyone else'}</p>${scatter(
          {
            wide: true,
            label: es
              ? 'Días desde la última compra y gasto de cada cliente'
              : 'Days since last purchase and spending of each customer',
            x: {
              title: es ? 'Días desde su última compra' : 'Days since last purchase',
              ticks: [0, 90, 180, 270, 290],
              format: (d) => (d === 290 ? '' : num(d, lang)),
            },
            y: {
              title: es ? '↑ Gasto en nueve meses' : '↑ Spending in nine months',
              ticks: [0, 1, 2, 3, 4, 5],
              format: (d) => (d > 3 ? `£${10 ** (d - 3)}k` : pounds(10 ** d)),
            },
            points: points.map(([days, buys, spent, group]) => ({
              x: days!,
              y: Math.max(0, Math.log10(spent!)),
              second: group === k,
              off: group !== k,
              tip: `${names[lang][group!]}: ${pounds(spent!)}, ${buys} ${es ? (buys === 1 ? 'compra' : 'compras') : buys === 1 ? 'purchase' : 'purchases'}, ${es ? `hace ${days} días` : `${days} days ago`}`,
            })),
          },
        )}<p class="small">${es ? 'Una muestra de 500 clientes. Cada línea hacia arriba es diez veces más gasto (k = miles).' : 'A sample of 500 customers. Each line up is ten times more spending (k = thousands).'}</p>`,
      },
      {
        title: es
          ? '¿Los grupos sirven? Lo que pasó después'
          : 'Are the groups useful? What happened next',
        wide: true,
        html: `${table(
          es
            ? ['Grupo', 'Clientes', 'Ventas', 'Volvió', 'Luego']
            : ['Group', 'Customers', 'Sales', 'Came back', 'Later'],
          raw.grupos.map((x, i) => ({
            mark: i === k,
            cells: [
              names[lang][i]!,
              percent(x.n / raw.clientes, lang),
              percent(x.parte, lang),
              percent(x.vuelve, lang),
              percent(x.parte_futuro, lang),
            ],
          })),
        )}<p class="small">${es ? 'Los grupos se armaron con nueve meses de ventas. «Volvió» y «Luego» (su parte de las ventas) son de los tres meses siguientes, que el modelo no vio.' : 'The groups were built on nine months of sales. “Came back” and “Later” (their share of sales) are from the next three months, which the model did not see.'}</p>`,
      },
    ],
  };
}
