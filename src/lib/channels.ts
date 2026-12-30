/** ¿Qué canal trae ventas de verdad? (canales-de-venta/canales.py) */
import raw from '../data/canales-demo.json';
import type { Field, Values } from './form-demos';
import { kpi, num } from './format';
import { table, type View } from './paste';
import type { Lang } from '../i18n/ui';

const ids = ['redes', 'correo', 'marca'] as const;
const names: Record<Lang, Record<(typeof ids)[number], string>> = {
  es: { redes: 'Redes sociales', correo: 'Correo a clientes', marca: 'Anuncio con tu nombre' },
  en: { redes: 'Social media', correo: 'Email to customers', marca: 'Ad on your own name' },
};
type Rule = keyof typeof raw.reglas;

/** Diferencia esperada y margen (95 %) si la mitad de `n` personas deja de ver el canal. */
export function trial(id: (typeof ids)[number], n: number) {
  const [a, b] = raw.tasas[id] as [number, number];
  const margin = 1.96 * Math.sqrt((a * (1 - a) + b * (1 - b)) / (n / 2));
  return { diff: a - b, margin };
}

export const fields = (lang: Lang): Field[] => {
  const es = lang === 'es';
  return [
    {
      name: 'rule',
      kind: 'choice',
      label: es ? '¿A quién le das el mérito de la venta?' : 'Who gets the credit for the sale?',
      value: 'ultimo',
      options: es
        ? [
            ['ultimo', 'Al último contacto'],
            ['primero', 'Al primero'],
            ['partes', 'A todos por igual'],
          ]
        : [
            ['ultimo', 'The last contact'],
            ['primero', 'The first'],
            ['partes', 'Everyone equally'],
          ],
    },
    {
      name: 'people',
      kind: 'range',
      label: es
        ? 'Personas en el experimento, por canal:'
        : 'People in the experiment, per channel:',
      value: '20000',
      min: 2000,
      max: 50000,
      step: 2000,
    },
  ];
};

export function view(lang: Lang, v: Values): View {
  const es = lang === 'es';
  const rule = (v.rule! in raw.reglas ? v.rule : 'ultimo') as Rule;
  const people = Math.min(50000, Math.max(2000, Number(v.people) || 20000));
  const credit = raw.reglas[rule];
  const real = ids.map((c) => raw.real[c]);
  const sum = (x: number[]) => x.reduce((a, b) => a + b, 0);
  const top = credit.indexOf(Math.max(...credit));
  const best = real.indexOf(Math.max(...real));
  const max = Math.max(...credit);
  const money = (x: number) => `$${num(x, lang, 2)}`;
  const bar = (x: number) =>
    `<span class="track"><i style="width:${((100 * x) / max).toFixed(1)}%"></i></span><strong>${num(x, lang)}</strong></li>`;
  const list = (values: number[], main: number) =>
    `<ul class="race">${ids.map((c, i) => `<li${i === main ? ' class="first"' : ''}><span>${names[lang][c]}</span>${bar(values[i]!)}`).join('')}</ul>`;
  const trials = ids.map((c) => ({ c, ...trial(c, people) }));
  const pts = (x: number) => num(x * 100, lang, 1).replace('-', '−');
  return {
    insight:
      top === best
        ? es
          ? `Este reparto acierta el primer lugar, pero reparte ${num(sum(credit) / sum(real), lang, 1)} veces más ventas de las que los canales crearon.`
          : `This split gets first place right, but it hands out ${num(sum(credit) / sum(real), lang, 1)} times more sales than the channels created.`
        : es
          ? `«${names.es[ids[top]!]}» parece el mejor. En realidad creó ${num(real[top]!, lang)} ventas, y «${names.es[ids[best]!]}», ${num(real[best]!, lang)}.`
          : `“${names.en[ids[top]!]}” looks best. It really created ${num(real[top]!, lang)} sales, and “${names.en[ids[best]!]}” ${num(real[best]!, lang)}.`,
    about: es
      ? 'Quien busca tu nombre ya iba a comprar. El anuncio aparece justo antes de la venta y se lleva el mérito.'
      : 'Whoever searches for your name was already going to buy. The ad shows up just before the sale and takes the credit.',
    kpis: [
      kpi(
        es ? 'Ventas totales' : 'Total sales',
        num(raw.ventas, lang),
        es
          ? `entre ${num(raw.personas, lang)} personas`
          : `among ${num(raw.personas, lang)} people`,
      ),
      kpi(
        es ? 'Ventas repartidas' : 'Sales credited',
        num(sum(credit), lang),
        es ? 'por esta regla, entre los tres canales' : 'by this rule, across the three channels',
      ),
      kpi(
        es ? 'Ventas creadas' : 'Sales created',
        num(sum(real), lang),
        es ? 'no habrían ocurrido sin los canales' : 'would not have happened without the channels',
      ),
    ].join(''),
    cards: [
      {
        title: es ? 'Lo que dice el reporte' : 'What the report says',
        html: `${list(credit, top)}<p class="small">${es ? 'Ventas que la regla le atribuye a cada canal.' : 'Sales the rule credits to each channel.'}</p>`,
      },
      {
        title: es ? 'Lo que pasó de verdad' : 'What really happened',
        html: `${list(real, best)}<p class="small">${es ? 'Ventas que se habrían perdido sin ese canal.' : 'Sales that would have been lost without that channel.'}</p>`,
      },
      {
        title: es ? 'Cuánto cuesta cada venta' : 'What each sale costs',
        wide: true,
        html: table(
          es
            ? ['Canal', 'Gasto', 'Según el reporte', 'De verdad']
            : ['Channel', 'Spend', 'By the report', 'In reality'],
          ids.map((c, i) => ({
            mark: i === top && top !== best,
            cells: [
              names[lang][c],
              `$${num(raw.costo[c], lang)}`,
              money(raw.costo[c] / credit[i]!),
              money(raw.costo[c] / real[i]!),
            ],
          })),
        ),
      },
      {
        title: es
          ? 'Cómo saberlo con tus datos: apaga el canal para la mitad'
          : 'How to find out with your data: switch the channel off for half',
        wide: true,
        html: `${table(
          es
            ? ['Canal', 'Compradores de más, por cada 100', '¿Se nota?']
            : ['Channel', 'Extra buyers, per 100', 'Can you tell?'],
          trials.map((t) => ({
            mark: false,
            cells: [
              names[lang][t.c],
              `${pts(t.diff)} (${es ? 'entre' : 'between'} ${pts(t.diff - t.margin)} ${es ? 'y' : 'and'} ${pts(t.diff + t.margin)})`,
              t.diff > t.margin ? (es ? 'Sí' : 'Yes') : es ? 'No alcanza' : 'Not enough',
            ],
          })),
        )}<p class="small">${es ? `Resultado esperado con ${num(people, lang)} personas por canal, elegidas al azar. Si el margen incluye el cero, hacen falta más personas.` : `Expected result with ${num(people, lang)} people per channel, chosen at random. If the range includes zero, you need more people.`}</p>`,
      },
    ],
  };
}
