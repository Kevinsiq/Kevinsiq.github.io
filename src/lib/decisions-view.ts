/** Formularios, textos y dibujo de los demos cortos. Los usan el build (ejemplo) y el navegador. */
import {
  chooseTest,
  compareRates,
  parseList,
  stockPlan,
  surveySize,
  type Goal,
  type Groups,
  type Scale,
  type TestId,
} from './decisions';
import { arena, arenaForm } from './arena-view';
import { fmt, pctAbs } from './lab-demo';
import type { DemoId } from '../data/demos';
import type { Lang } from '../i18n/ui';

export type QuickId = Exclude<DemoId, 'ventas'>;
export interface Input {
  name: string;
  label: string;
  value: string;
  type?: 'area' | 'select';
  options?: [string, string][];
  min?: number;
  max?: number;
  step?: string;
  optional?: boolean;
}
export interface Form {
  title: string;
  note: string;
  chart: string;
  groups: { title: string; inputs: Input[] }[];
}
export type Values = Record<string, string>;

const history = '4 6 5 9 3 12 8 5 6 7 4 10 11 5 6 4 8 7 13 9 4 5 6 6 8 12 10 5'
  .split(' ')
  .join('\n');

export function formOf(id: QuickId, lang: Lang): Form {
  if (id === 'pronostico') return arenaForm(lang);
  const es = lang === 'es';
  const num = (name: string, label: string, value: string, extra: Partial<Input> = {}): Input => ({
    name,
    label,
    value,
    min: 0,
    max: 1e7,
    ...extra,
  });
  const pick = (
    name: string,
    label: string,
    value: string,
    options: [string, string][],
  ): Input => ({ name, label, value, type: 'select', options });

  if (id === 'inventario')
    return {
      title: es ? 'Calculadora de pedidos' : 'Order calculator',
      note: es
        ? 'Los datos son de ejemplo: cámbialos por los tuyos. No se envían a ningún lado.'
        : 'These are sample data: replace them with yours. Nothing is sent anywhere.',
      chart: es
        ? 'Cuánto podrías vender mientras llega el pedido'
        : 'How much you could sell while the order arrives',
      groups: [
        {
          title: es ? 'Tus ventas' : 'Your sales',
          inputs: [
            {
              name: 'sales',
              label: es
                ? 'Unidades vendidas por día, una por línea (cópialas de Excel, con los días en cero)'
                : 'Units sold per day, one per line (copy them from Excel, zero days included)',
              value: history,
              type: 'area',
            },
          ],
        },
        {
          title: es ? 'Tu pedido' : 'Your order',
          inputs: [
            num('stock', es ? 'Unidades que tienes hoy' : 'Units you have today', '30'),
            num('lead', es ? 'Días que tarda en llegar' : 'Days it takes to arrive', '5', {
              min: 1,
              max: 90,
            }),
            num('review', es ? 'Cada cuántos días pides' : 'Days between orders', '7', {
              min: 1,
              max: 90,
            }),
            pick(
              'service',
              es ? 'Seguridad de no quedarte sin producto' : 'Certainty of not running out',
              '0.95',
              [
                ['0.9', '90 %'],
                ['0.95', '95 %'],
                ['0.99', '99 %'],
              ].map(([v, l]) => [v!, es ? l! : l!.replace(' ', '')]),
            ),
          ],
        },
      ],
    };

  if (id === 'promocion') {
    const option = (k: 'a' | 'b', title: string, v: [string, string, string]) => ({
      title,
      inputs: [
        num(`${k}n`, es ? 'Personas que la recibieron' : 'People who received it', v[0], {
          min: 1,
        }),
        num(`${k}x`, es ? 'Personas que compraron' : 'People who bought', v[1]),
        num(
          `${k}g`,
          es ? 'Ganancia por compra, en dólares' : 'Profit per purchase, in dollars',
          v[2],
          { step: 'any' },
        ),
      ],
    });
    return {
      title: es ? 'Comparador de promociones' : 'Promotion comparison',
      note: es
        ? 'Los datos son de ejemplo: cámbialos por los tuyos. No se envían a ningún lado.'
        : 'These are sample data: replace them with yours. Nothing is sent anywhere.',
      chart: es ? 'De cada 100 personas, cuántas compran' : 'Out of every 100 people, how many buy',
      groups: [
        option('a', es ? 'Opción A: precio normal' : 'Option A: regular price', [
          '400',
          '48',
          '10',
        ]),
        option('b', es ? 'Opción B: con descuento' : 'Option B: with a discount', [
          '400',
          '70',
          '7',
        ]),
      ],
    };
  }

  return {
    title: es ? 'Guía de pruebas' : 'Test guide',
    note: es
      ? 'Elige lo que más se parezca a tu tesis. No se guarda ninguna respuesta.'
      : 'Choose what is closest to your thesis. No answer is stored.',
    chart: '',
    groups: [
      {
        title: es ? 'Tu pregunta' : 'Your question',
        inputs: [
          pick('goal', es ? '¿Qué quieres hacer?' : 'What do you want to do?', 'compare', [
            ['compare', es ? 'Comparar grupos distintos' : 'Compare different groups'],
            [
              'paired',
              es
                ? 'Comparar a las mismas personas (antes y después)'
                : 'Compare the same people (before and after)',
            ],
            [
              'relate',
              es ? 'Ver si dos variables se relacionan' : 'See if two variables are related',
            ],
            [
              'predict',
              es
                ? 'Explicar un resultado con varias variables'
                : 'Explain a result with several variables',
            ],
          ]),
          pick('scale', es ? '¿Qué mides?' : 'What do you measure?', 'number', [
            ['number', es ? 'Un número (nota, peso, ingreso)' : 'A number (grade, weight, income)'],
            [
              'likert',
              es ? 'Una pregunta de acuerdo, del 1 al 5' : 'One agreement question, from 1 to 5',
            ],
            ['category', es ? 'Una categoría (sí o no, tipo)' : 'A category (yes or no, type)'],
          ]),
          pick(
            'groups',
            es ? '¿Cuántos grupos o momentos comparas?' : 'How many groups or moments?',
            '2',
            [
              ['2', '2'],
              ['3', es ? '3 o más' : '3 or more'],
            ],
          ),
        ],
      },
      {
        title: es ? 'Tu encuesta' : 'Your survey',
        inputs: [
          num(
            'population',
            es
              ? 'Tamaño de la población (vacío si no lo sabes)'
              : 'Population size (blank if unknown)',
            '1000',
            { min: 1, max: 1e10, optional: true },
          ),
          pick(
            'error',
            es ? 'Margen de error' : 'Margin of error',
            '0.05',
            [3, 5, 10].map((v) => [String(v / 100), es ? `${v} %` : `${v}%`]),
          ),
          pick(
            'confidence',
            es ? 'Confianza' : 'Confidence',
            '0.95',
            [90, 95, 99].map((v) => [String(v / 100), es ? `${v} %` : `${v}%`]),
          ),
        ],
      },
    ],
  };
}

/** [nombre, qué revisar, qué reportar] */
type TestText = [string, string, string];
const tests: Record<Lang, Record<TestId, TestText>> = {
  es: {
    welch: [
      't de Welch',
      'Que los grupos sean independientes y no haya valores extremos fuertes, sobre todo con menos de 30 casos por grupo.',
      'Media y desviación de cada grupo, t, grados de libertad, valor p y la diferencia con su intervalo de confianza.',
    ],
    mannwhitney: [
      'U de Mann-Whitney',
      'Que los grupos sean independientes. Compara si un grupo tiende a valores más altos, no las medias.',
      'Mediana de cada grupo, U, valor p y un tamaño del efecto, como la correlación biserial de rangos.',
    ],
    anova: [
      'ANOVA de un factor',
      'Residuos sin valores extremos y varianzas parecidas. Si son distintas, usa el ANOVA de Welch.',
      'F, grados de libertad, valor p, eta cuadrado y las comparaciones entre pares (Tukey).',
    ],
    kruskal: [
      'Kruskal-Wallis',
      'Que los grupos sean independientes. Te dice que alguno difiere, no cuál.',
      'Mediana de cada grupo, H, valor p y las comparaciones de Dunn con corrección.',
    ],
    chi2: [
      'Chi cuadrado de independencia',
      'Que cada persona cuente una sola vez y que las frecuencias esperadas lleguen a 5 en casi todas las celdas. Si no, usa la prueba exacta de Fisher.',
      'La tabla con porcentajes, chi cuadrado, grados de libertad, valor p y V de Cramér.',
    ],
    pairedt: [
      't para muestras relacionadas',
      'Que las diferencias entre los dos momentos no tengan valores extremos fuertes.',
      'Media de las diferencias con su intervalo de confianza, t, grados de libertad y valor p.',
    ],
    wilcoxon: [
      'Wilcoxon de rangos con signo',
      'Que sean las mismas personas en los dos momentos y que las diferencias sean más o menos simétricas.',
      'Mediana de cada momento, el estadístico, valor p y un tamaño del efecto.',
    ],
    rmanova: [
      'ANOVA de medidas repetidas',
      'La esfericidad (prueba de Mauchly). Si no se cumple, usa la corrección de Greenhouse-Geisser.',
      'F, grados de libertad corregidos, valor p, eta cuadrado parcial y las comparaciones entre momentos.',
    ],
    friedman: [
      'Friedman',
      'Que sean las mismas personas en todos los momentos. Te dice que alguno difiere, no cuál.',
      'Mediana de cada momento, chi cuadrado, valor p y las comparaciones entre momentos con corrección.',
    ],
    mcnemar: [
      'McNemar',
      'Que la respuesta tenga solo dos opciones. Con pocos cambios, usa la versión exacta.',
      'Cuántas personas cambiaron en cada sentido, el estadístico y el valor p.',
    ],
    cochran: [
      'Q de Cochran',
      'Que la respuesta tenga solo dos opciones y sean las mismas personas en todos los momentos.',
      'Porcentaje en cada momento, Q, valor p y las comparaciones de McNemar con corrección.',
    ],
    pearson: [
      'Correlación de Pearson',
      'El diagrama de dispersión: la relación debe parecer una línea, sin puntos extremos que la inventen.',
      'r con su intervalo de confianza, valor p y el gráfico. Relación no es causa.',
    ],
    spearman: [
      'Correlación de Spearman',
      'El diagrama de dispersión: la relación debe ir siempre en la misma dirección, aunque no sea una línea.',
      'rho, valor p y número de casos. Relación no es causa.',
    ],
    linear: [
      'Regresión lineal múltiple',
      'Los residuos (forma y dispersión) y que las variables explicativas no se repitan entre sí (VIF).',
      'Coeficientes con intervalo de confianza, valores p y R cuadrado ajustado.',
    ],
    ordinal: [
      'Regresión logística ordinal',
      'El supuesto de proporcionalidad entre categorías y que haya casos en todas las respuestas.',
      'Razones de probabilidades (odds ratio) con su intervalo de confianza y valor p.',
    ],
    logistic: [
      'Regresión logística',
      'Suficientes casos en la categoría menos frecuente. Con más de dos categorías, usa la multinomial.',
      'Razones de probabilidades (odds ratio) con su intervalo de confianza y qué tan bien clasifica el modelo.',
    ],
  },
  en: {
    welch: [
      'Welch’s t-test',
      'That groups are independent and there are no strong outliers, especially with fewer than 30 cases per group.',
      'Mean and standard deviation per group, t, degrees of freedom, p-value and the difference with its confidence interval.',
    ],
    mannwhitney: [
      'Mann-Whitney U',
      'That groups are independent. It compares whether one group tends to higher values, not the means.',
      'Median per group, U, p-value and an effect size such as the rank-biserial correlation.',
    ],
    anova: [
      'One-way ANOVA',
      'Residuals without strong outliers and similar variances. If they differ, use Welch’s ANOVA.',
      'F, degrees of freedom, p-value, eta squared and pairwise comparisons (Tukey).',
    ],
    kruskal: [
      'Kruskal-Wallis',
      'That groups are independent. It tells you that some group differs, not which one.',
      'Median per group, H, p-value and Dunn’s comparisons with a correction.',
    ],
    chi2: [
      'Chi-squared test of independence',
      'That each person counts once and expected counts reach 5 in almost every cell. Otherwise use Fisher’s exact test.',
      'The table with percentages, chi-squared, degrees of freedom, p-value and Cramér’s V.',
    ],
    pairedt: [
      'Paired t-test',
      'That the differences between both moments have no strong outliers.',
      'Mean difference with its confidence interval, t, degrees of freedom and p-value.',
    ],
    wilcoxon: [
      'Wilcoxon signed-rank',
      'That they are the same people in both moments and the differences are roughly symmetric.',
      'Median at each moment, the statistic, p-value and an effect size.',
    ],
    rmanova: [
      'Repeated measures ANOVA',
      'Sphericity (Mauchly’s test). If it fails, use the Greenhouse-Geisser correction.',
      'F, corrected degrees of freedom, p-value, partial eta squared and comparisons between moments.',
    ],
    friedman: [
      'Friedman',
      'That they are the same people at every moment. It tells you that some moment differs, not which one.',
      'Median at each moment, chi-squared, p-value and corrected comparisons between moments.',
    ],
    mcnemar: [
      'McNemar',
      'That the answer has only two options. With few changes, use the exact version.',
      'How many people changed in each direction, the statistic and the p-value.',
    ],
    cochran: [
      'Cochran’s Q',
      'That the answer has only two options and they are the same people at every moment.',
      'Percentage at each moment, Q, p-value and corrected McNemar comparisons.',
    ],
    pearson: [
      'Pearson correlation',
      'The scatter plot: the relationship should look like a line, with no extreme points creating it.',
      'r with its confidence interval, p-value and the plot. Correlation is not causation.',
    ],
    spearman: [
      'Spearman correlation',
      'The scatter plot: the relationship should always go in the same direction, even if it is not a line.',
      'rho, p-value and number of cases. Correlation is not causation.',
    ],
    linear: [
      'Multiple linear regression',
      'The residuals (shape and spread) and that explanatory variables do not repeat each other (VIF).',
      'Coefficients with confidence intervals, p-values and adjusted R squared.',
    ],
    ordinal: [
      'Ordinal logistic regression',
      'The proportional odds assumption and that every answer has cases.',
      'Odds ratios with confidence intervals and p-values.',
    ],
    logistic: [
      'Logistic regression',
      'Enough cases in the least frequent category. With more than two categories, use the multinomial version.',
      'Odds ratios with confidence intervals and how well the model classifies.',
    ],
  },
};

export interface Result {
  insight: string;
  kpis: string;
  plot: string;
  details: string;
}
const kpi = (k: string, v: string, sub: string) =>
  `<div><dt>${k}</dt><dd>${v}</dd><dd class="sub">${sub}</dd></div>`;
const card = (title: string, text: string) =>
  `<div class="card"><h2>${title}</h2><p>${text}</p></div>`;

/** Devuelve el resultado, o un mensaje si falta o sobra algo en el formulario. */
export function solve(id: QuickId, lang: Lang, v: Values): Result | string {
  if (id === 'pronostico') return arena(lang, v);
  if (id === 'inventario') return stock(lang, v);
  if (id === 'promocion') return promo(lang, v);
  return thesis(lang, v);
}

function stock(lang: Lang, v: Values): Result | string {
  const es = lang === 'es';
  const sales = parseList(v.sales ?? '').slice(-730);
  const have = Number(v.stock);
  const lead = Math.round(Number(v.lead));
  const review = Math.round(Number(v.review));
  if (sales.length < 7)
    return es ? 'Pega al menos 7 días de ventas.' : 'Paste at least 7 days of sales.';
  if (!sales.some((x) => x > 0))
    return es ? 'Todas las ventas están en cero.' : 'All sales are zero.';
  if (!v.stock || !(have >= 0) || !(lead >= 1 && lead <= 90) || !(review >= 1 && review <= 90))
    return es
      ? 'Completa el inventario y los días (entre 1 y 90).'
      : 'Fill in the stock and the days (between 1 and 90).';
  const service = Number(v.service);
  const p = stockPlan({ sales, stock: have, lead, review, service });
  const n = (x: number, d = 0) => fmt(lang, x, d);
  const pct = (x: number) =>
    x > 0 && x < 0.01 ? (es ? 'menos de 1 %' : 'under 1%') : pctAbs(lang, x, 0);
  const risk = pct(p.risk);
  const order = Math.ceil(p.order);
  const insight =
    (order > 0
      ? es
        ? `Pide ${n(order)} unidades hoy.`
        : `Order ${n(order)} units today.`
      : es
        ? 'Hoy no necesitas pedir.'
        : 'You do not need to order today.') +
    (p.risk >= 0.01
      ? es
        ? ` Aun así, hay ${risk} de probabilidad de que se te acabe antes de que llegue un pedido.`
        : ` Even so, there is a ${risk} chance of running out before an order arrives.`
      : es
        ? ' Lo que tienes alcanza hasta que llegue un pedido.'
        : ' What you have should last until an order arrives.');
  const days = Math.floor(p.daysLeft);
  const kpis = [
    kpi(
      es ? 'Vendes al día' : 'You sell per day',
      n(p.mean, 1),
      es ? `promedio de ${n(sales.length)} días` : `average of ${n(sales.length)} days`,
    ),
    kpi(
      es ? 'Tu inventario dura' : 'Your stock lasts',
      es
        ? `${n(days)} ${days === 1 ? 'día' : 'días'}`
        : `${n(days)} ${days === 1 ? 'day' : 'days'}`,
      es ? `el pedido tarda ${n(lead)}` : `the order takes ${n(lead)}`,
    ),
    kpi(
      es ? 'Pide cuando te queden' : 'Order when you have',
      n(p.reorder),
      es ? 'unidades o menos' : 'units or fewer',
    ),
    kpi(
      es ? 'Riesgo de agotarte' : 'Risk of running out',
      risk,
      es ? 'antes de que llegue el pedido' : 'before the order arrives',
    ),
  ].join('');

  // Histograma de la demanda simulada; la línea marca el inventario de hoy.
  const W = 720;
  const H = 260;
  const base = H - 30;
  const top = 34;
  // Las barras empiezan justo en el inventario de hoy, para que ninguna cruce la línea.
  const most = Math.max(p.during.at(-1)!, 1);
  const far = have > most * 2;
  const reach = far ? most * 1.3 : Math.max(most, have) * 1.02;
  const size = reach >= 12 ? Math.ceil(reach / 24) : reach / 12;
  const start = far || have % size === 0 ? 0 : (have % size) - size;
  const count = Math.ceil((reach - start) / size);
  const hi = start + count * size;
  const bins = new Array<number>(count).fill(0);
  for (const d of p.during) bins[Math.max(0, Math.ceil((d - start) / size - 1e-9) - 1)]!++;
  const max = Math.max(...bins);
  const w = W / count;
  const digits = size % 1 ? 1 : 0;
  const x = (u: number) => ((u - start) / (hi - start)) * W;
  const bars = bins
    .map((b, i) => {
      const from = Math.max(0, start + i * size);
      const to = start + (i + 1) * size;
      const h = (b / max) * (base - top);
      const over = to > have + 1e-9;
      const share = pct(b / p.during.length);
      const tip = es
        ? `Entre ${n(from, digits)} y ${n(to, digits)} unidades: ${share}`
        : `Between ${n(from, digits)} and ${n(to, digits)} units: ${share}`;
      return `<g data-tip="${tip}"><rect class="hit" x="${(i * w).toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${base}"/><rect class="bar${over ? ' over' : ''}" x="${(i * w + 2).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${(w - 4).toFixed(1)}" height="${h.toFixed(1)}" rx="3"/></g>`;
    })
    .join('');
  const at = far ? W : x(have);
  const right = at > W * 0.62;
  const label = `${es ? 'Tienes' : 'You have'} ${n(have)}${far ? ' →' : ''}`;
  const line = far
    ? ''
    : `<line class="limit" x1="${at.toFixed(1)}" x2="${at.toFixed(1)}" y1="8" y2="${base}"/>`;
  const alt = es
    ? `Demanda posible durante ${n(lead)} días. En ${risk} de los casos supera tus ${n(have)} unidades.`
    : `Possible demand over ${n(lead)} days. In ${risk} of cases it exceeds your ${n(have)} units.`;
  const plot = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${alt}">${bars}<line class="axis" x1="0" x2="${W}" y1="${base}" y2="${base}"/>${line}<text class="strong" x="${(at + (right ? -8 : 8)).toFixed(1)}" y="20" text-anchor="${right ? 'end' : 'start'}">${label}</text><text x="${x(0).toFixed(1)}" y="${H - 8}">0</text><text x="${W}" y="${H - 8}" text-anchor="end">${n(hi, digits)} ${es ? 'unidades' : 'units'}</text></svg>`;
  const details =
    card(
      es ? 'Cómo leerlo' : 'How to read it',
      es
        ? 'Las barras a la derecha de la línea son los casos en que te quedas sin producto. Mientras más barras haya ahí, más urgente es pedir.'
        : 'The bars to the right of the line are the cases where you run out. The more bars there, the more urgent it is to order.',
    ) +
    card(
      es ? 'Cómo se calcula' : 'How it is worked out',
      es
        ? `Sorteo tus propios días de venta 10.000 veces, sin suponer una curva. El pedido cubre los ${n(lead)} días de espera y los ${n(review)} hasta el siguiente. No sabe de temporadas ni promociones. Si ya tienes un pedido en camino, réstalo.`
        : `I redraw your own sales days 10,000 times, without assuming a curve. The order covers the ${n(lead)} days of waiting and the ${n(review)} until the next one. It does not know about seasons or promotions. If an order is already on its way, subtract it.`,
    );
  return { insight, kpis, plot, details };
}

function promo(lang: Lang, v: Values): Result | string {
  const es = lang === 'es';
  const [an, ax, ag, bn, bx, bg] = ['an', 'ax', 'ag', 'bn', 'bx', 'bg'].map((k) =>
    v[k]?.trim() ? Number(v[k]) : NaN,
  ) as [number, number, number, number, number, number];
  if ([an, ax, ag, bn, bx, bg].some((x) => !(x >= 0)) || an < 1 || bn < 1)
    return es ? 'Completa los seis números.' : 'Fill in all six numbers.';
  if (![an, ax, bn, bx].every(Number.isInteger))
    return es ? 'Las personas van en números enteros.' : 'People must be whole numbers.';
  if (ax > an || bx > bn)
    return es
      ? 'No pueden comprar más personas de las que recibieron la promoción.'
      : 'More people bought than received the promotion. Check the numbers.';
  const r = compareRates(ax, an, bx, bn, ag, bg);
  const n = (x: number, d = 0) => fmt(lang, x, d);
  const pct = (x: number) => pctAbs(lang, x, 1);
  const money = (x: number) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), 2)}`;
  const sure = (low: number, high: number) => (low > 0 ? 1 : high < 0 ? -1 : 0);
  const sells = sure(r.low, r.high);
  const earns = sure(r.profitLow, r.profitHigh);
  const name = (s: number) => (s > 0 ? 'B' : 'A');
  let insight: string;
  if (!sells && !earns)
    insight = es
      ? 'Todavía no se puede decir cuál es mejor: la diferencia puede ser casualidad.'
      : 'You cannot tell which one is better yet: the difference may be chance.';
  else if (sells && sells === earns)
    insight = es
      ? `La opción ${name(sells)} vende más y también deja más dinero.`
      : `Option ${name(sells)} sells more and also earns more.`;
  else if (sells && earns)
    insight = es
      ? `La opción ${name(sells)} vende más, pero la ${name(earns)} deja más dinero.`
      : `Option ${name(sells)} sells more, but ${name(earns)} earns more.`;
  else if (sells)
    insight = es
      ? `La opción ${name(sells)} vende más, pero no está claro que deje más dinero.`
      : `Option ${name(sells)} sells more, but it is not clear that it earns more.`;
  else
    insight = es
      ? `No está claro cuál vende más, pero la opción ${name(earns)} deja más dinero.`
      : `It is not clear which sells more, but option ${name(earns)} earns more.`;

  const points = (x: number) => `${x < 0 ? '−' : '+'}${n(Math.abs(x) * 100, 1)}`;
  const kpis = [
    kpi(
      es ? 'Compran con A' : 'Buy with A',
      pct(r.a),
      es ? `${n(ax)} de ${n(an)}` : `${n(ax)} of ${n(an)}`,
    ),
    kpi(
      es ? 'Compran con B' : 'Buy with B',
      pct(r.b),
      es ? `${n(bx)} de ${n(bn)}` : `${n(bx)} of ${n(bn)}`,
    ),
    kpi(
      es ? 'A deja por cada 100' : 'A earns per 100',
      money(r.a * ag * 100),
      es ? 'personas contactadas' : 'people contacted',
    ),
    kpi(
      es ? 'B deja por cada 100' : 'B earns per 100',
      money(r.b * bg * 100),
      es ? 'personas contactadas' : 'people contacted',
    ),
  ].join('');

  const W = 720;
  const H = 170;
  const left = 34;
  const hi = Math.min(1, Math.max(r.ciA[1], r.ciB[1]) * 1.12) || 1;
  const x = (q: number) => left + (q / hi) * (W - left - 12);
  const line = (label: string, p: number, ci: [number, number], y: number) => {
    const tip = es
      ? `Opción ${label}: ${pct(p)}, entre ${pct(ci[0])} y ${pct(ci[1])}`
      : `Option ${label}: ${pct(p)}, between ${pct(ci[0])} and ${pct(ci[1])}`;
    return `<g data-tip="${tip}"><rect class="hit" x="0" y="${y - 30}" width="${W}" height="60"/><text class="strong" x="0" y="${y + 5}">${label}</text><line class="range" x1="${x(ci[0]).toFixed(1)}" x2="${x(ci[1]).toFixed(1)}" y1="${y}" y2="${y}"/><circle class="dot" cx="${x(p).toFixed(1)}" cy="${y}" r="9"/><text class="strong" x="${Math.min(W - 30, Math.max(left + 20, x(p))).toFixed(1)}" y="${y - 16}" text-anchor="middle">${pct(p)}</text></g>`;
  };
  const alt = es
    ? `A: ${pct(r.a)}. B: ${pct(r.b)}. Las líneas muestran el margen de error.`
    : `A: ${pct(r.a)}. B: ${pct(r.b)}. Lines show the margin of error.`;
  const plot = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${alt}">${line('A', r.a, r.ciA, 44)}${line('B', r.b, r.ciB, 106)}<line class="axis" x1="${left}" x2="${W}" y1="${H - 26}" y2="${H - 26}"/><text x="${left}" y="${H - 6}">0</text><text x="${W}" y="${H - 6}" text-anchor="end">${pct(hi)}</text></svg>`;
  const range = es
    ? `Con 95 % de confianza, la diferencia de B frente a A está entre ${points(r.low)} y ${points(r.high)} compradores por cada 100 personas. En dinero, entre ${money(r.profitLow * 100)} y ${money(r.profitHigh * 100)}.`
    : `With 95% confidence, the difference of B versus A is between ${points(r.low)} and ${points(r.high)} buyers per 100 people. In money, between ${money(r.profitLow * 100)} and ${money(r.profitHigh * 100)}.`;
  const more =
    !sells && isFinite(r.needed)
      ? es
        ? ` Para confirmar una diferencia de compras como esta harían falta cerca de ${n(r.needed)} personas por grupo.`
        : ` Confirming a purchase difference like this would take about ${n(r.needed)} people per group.`
      : '';
  const details =
    card(es ? 'Qué tan seguro es' : 'How certain it is', range + more) +
    card(
      es ? 'Para que la comparación sea justa' : 'For a fair comparison',
      es
        ? 'Reparte a las personas al azar, lanza las dos opciones a la vez y decide antes cuándo terminar. Si envías B solo a tus mejores clientes, B ganará aunque no sirva.'
        : 'Split people at random, launch both options at once and decide beforehand when to stop. If B only goes to your best customers, B will win even if it does not work.',
    );
  return { insight, kpis, plot, details };
}

function thesis(lang: Lang, v: Values): Result | string {
  const es = lang === 'es';
  const population = v.population?.trim() ? Number(v.population) : null;
  if (population !== null && !(population >= 1 && Number.isInteger(population)))
    return es
      ? 'La población debe ser un número entero, o déjala vacía.'
      : 'The population must be a whole number, or leave it blank.';
  const error = Number(v.error);
  const confidence = Number(v.confidence);
  const size = surveySize(population, error, confidence);
  const pick = chooseTest(v.goal as Goal, v.scale as Scale, v.groups as Groups);
  const [name, check, report] = tests[lang][pick.main];
  const alt = pick.alt && tests[lang][pick.alt];
  const n = (x: number) => fmt(lang, x, 0);
  const pct = (x: number) => pctAbs(lang, x, 0);
  const insight = es ? `Te corresponde: ${name}.` : `Your test: ${name}.`;
  const kpis = [
    alt
      ? kpi(
          es ? 'Si no se cumplen los supuestos' : 'If the assumptions fail',
          `<span class="word">${alt[0]}</span>`,
          es ? 'alternativa' : 'alternative',
        )
      : '',
    kpi(
      es ? 'Encuestas que necesitas' : 'Responses you need',
      n(size),
      es
        ? `${pct(error)} de error, ${pct(confidence)} de confianza`
        : `${pct(error)} error, ${pct(confidence)} confidence`,
    ),
  ].join('');
  const details =
    card(es ? 'Qué revisar antes' : 'What to check first', check) +
    card(es ? 'Qué reportar' : 'What to report', report) +
    card(
      es ? 'Sobre el tamaño de la muestra' : 'About the sample size',
      es
        ? 'Sirve para estimar un porcentaje con una muestra al azar. Si encuestas a quien quiso responder, dilo como límite. Para comparar grupos se calcula distinto, según el efecto que esperas.'
        : 'It works for estimating a percentage with a random sample. If you survey whoever wanted to answer, state it as a limitation. Comparing groups needs a different calculation, based on the effect you expect.',
    ) +
    card(
      es ? 'Ojo con las escalas' : 'Watch out for scales',
      es
        ? 'Si sumas o promedias varias preguntas del 1 al 5, el puntaje suele tratarse como número. Revisa antes su confiabilidad, por ejemplo con el alfa de Cronbach. La guía es un punto de partida: tu tutor y tu diseño mandan.'
        : 'If you add or average several 1 to 5 questions, the score is usually treated as a number. Check its reliability first, for example with Cronbach’s alpha. This guide is a starting point: your advisor and your design come first.',
    );
  return { insight, kpis, plot: '', details };
}
