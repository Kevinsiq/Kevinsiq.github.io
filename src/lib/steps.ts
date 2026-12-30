/** Qué pasa si un paso del pipeline falla. Los mismos casos que pipeline-ventas/fallas.py. */
import type { Field, Values } from './form-demos';
import { kpi, num } from './format';
import type { View } from './paste';
import { bronze, cleanRow, rules, run, type Rule } from './pipeline';
import type { Lang } from '../i18n/ui';

const on = new Set<Rule>(rules);
const right = run(on).total;
const sales = run(on).sales.map((s) => s.qty * s.price);
const web = bronze.filter((r) => r.file === 'web.csv');
const add = (v: number[]) => v.reduce((a, b) => a + b, 0);

/** El total que saldría en el reporte sin protección. */
export const wrong = {
  falta: (() => {
    const lost = web
      .map((r) => cleanRow(r, on))
      .reduce((s, c) => s + (typeof c === 'string' ? 0 : c.qty * c.price), 0);
    return right - lost;
  })(),
  corte: right + add(sales.slice(0, Math.floor(sales.length / 2))),
  formato: (() => {
    const part = web
      .map((r) => cleanRow(r, on))
      .reduce((s, c) => s + (typeof c === 'string' ? 0 : c.qty * c.price), 0);
    return right + 99 * part;
  })(),
};
type Case = keyof typeof wrong;

export const fields = (lang: Lang): Field[] => {
  const es = lang === 'es';
  return [
    {
      name: 'case',
      kind: 'choice',
      label: es ? '¿Qué sale mal esta noche?' : 'What goes wrong tonight?',
      value: 'falta',
      options: es
        ? [
            ['falta', 'No llega un archivo'],
            ['corte', 'Se corta la luz a la mitad'],
            ['formato', 'La web cambia el precio a centavos'],
          ]
        : [
            ['falta', 'A file never arrives'],
            ['corte', 'Power goes out halfway'],
            ['formato', 'The website switches to cents'],
          ],
    },
    {
      name: 'safe',
      kind: 'choice',
      label: es ? '¿El pipeline tiene protección?' : 'Is the pipeline protected?',
      value: 'no',
      options: es
        ? [
            ['no', 'No'],
            ['si', 'Sí'],
          ]
        : [
            ['no', 'No'],
            ['si', 'Yes'],
          ],
    },
  ];
};

export function view(lang: Lang, v: Values): View {
  const es = lang === 'es';
  const c = (v.case! in wrong ? v.case : 'falta') as Case;
  const safe = v.safe === 'si';
  const money = (x: number) => `$${num(x, lang)}`;
  const bad = wrong[c];
  const healed = c === 'corte';
  const t = {
    es: {
      falta: [
        'El reporte sale sin las ventas de la web, y nadie recibe un aviso.',
        'El control espera tres archivos. Como falta uno, no publica nada y avisa.',
        [
          'Llegan 2 de 3 archivos',
          'Se copian 2 archivos',
          'Se limpia lo que hay',
          'Se publica incompleto',
        ],
        [
          'Llegan 2 de 3 archivos',
          'Falta web.csv: se detiene',
          'No corre',
          'Queda el reporte de ayer',
        ],
      ],
      corte: [
        'Al volver la luz se carga todo otra vez, y la primera mitad cuenta doble.',
        'Cada venta tiene un código. Al repetir la carga, lo que ya estaba se reconoce y no se suma de nuevo.',
        [
          'Llegan los 3 archivos',
          'Solo se copia la mitad',
          'Se repite desde el inicio',
          'La mitad se suma dos veces',
        ],
        [
          'Llegan los 3 archivos',
          'Solo se copia la mitad',
          'Se repite: lo cargado se reconoce',
          'Se publica correcto',
        ],
      ],
      formato: [
        'Una venta de $4,75 llega como 475. No da error: el total solo crece.',
        'El control sabe que nada cuesta más de $50. Un precio de 475 detiene el proceso y avisa.',
        [
          'Llegan los 3 archivos',
          'Se copian tal cual',
          'Los precios parecen números normales',
          'Se publica un disparate',
        ],
        [
          'Llegan los 3 archivos',
          'Se copian tal cual',
          'Precios fuera de rango: se detiene',
          'Queda el reporte de ayer',
        ],
      ],
    },
    en: {
      falta: [
        'The report goes out without the web sales, and nobody gets a warning.',
        'The check expects three files. As one is missing, it publishes nothing and raises a warning.',
        [
          '2 of 3 files arrive',
          '2 files are copied',
          'What is there gets cleaned',
          'An incomplete report is published',
        ],
        [
          '2 of 3 files arrive',
          'web.csv is missing: it stops',
          'Does not run',
          'Yesterday’s report stays',
        ],
      ],
      corte: [
        'When power returns everything loads again, and the first half counts twice.',
        'Every sale has a code. When the load is repeated, what was already there is recognised and not added again.',
        [
          'All 3 files arrive',
          'Only half is copied',
          'It restarts from the beginning',
          'Half is added twice',
        ],
        [
          'All 3 files arrive',
          'Only half is copied',
          'It repeats: loaded rows are recognised',
          'The right figure is published',
        ],
      ],
      formato: [
        'A $4.75 sale arrives as 475. There is no error: the total simply grows.',
        'The check knows nothing costs more than $50. A price of 475 stops the process and raises a warning.',
        [
          'All 3 files arrive',
          'They are copied as they come',
          'The prices look like normal numbers',
          'A wild figure is published',
        ],
        [
          'All 3 files arrive',
          'They are copied as they come',
          'Prices out of range: it stops',
          'Yesterday’s report stays',
        ],
      ],
    },
  }[lang][c] as [string, string, string[], string[]];
  const lines = safe ? t[3] : t[2];
  const stop = safe && !healed ? (c === 'falta' ? 1 : 2) : -1;
  const from = c === 'corte' ? 3 : c === 'falta' ? 1 : 2;
  const state = (i: number) => {
    if (healed && i === 1) return 'cut';
    if (stop >= 0) return i < stop ? 'ok' : i === stop ? 'stop' : 'off';
    return !safe && i >= from ? 'bad' : 'ok';
  };
  const signs = es
    ? { ok: 'Bien', cut: 'Se corta', stop: 'Se detiene', off: 'En espera', bad: 'Error callado' }
    : { ok: 'Fine', cut: 'Cut off', stop: 'Stops', off: 'Waiting', bad: 'Silent error' };
  const names = es
    ? ['Origen', 'Bronze', 'Silver', 'Reporte']
    : ['Source', 'Bronze', 'Silver', 'Report'];
  return {
    insight: safe
      ? healed
        ? es
          ? `El reporte dice ${money(right)}, lo correcto, aunque el proceso se cortó.`
          : `The report says ${money(right)}, the right figure, even though the process was cut.`
        : es
          ? 'Hoy no hay reporte nuevo, pero tampoco uno falso.'
          : 'There is no new report today, but no false one either.'
      : es
        ? `El reporte dice ${money(bad)}. Lo correcto es ${money(right)}.`
        : `The report says ${money(bad)}. The right figure is ${money(right)}.`,
    about: safe ? t[1] : t[0],
    kpis: [
      kpi(
        es ? 'El reporte dice' : 'The report says',
        safe ? (healed ? money(right) : es ? 'Sin publicar' : 'Not published') : money(bad),
        es ? `lo correcto: ${money(right)}` : `correct: ${money(right)}`,
      ),
      kpi(
        es ? 'Diferencia' : 'Difference',
        safe ? money(0) : `${bad < right ? '−' : '+'}${money(Math.abs(bad - right))}`,
        safe
          ? es
            ? 'ninguna cifra falsa'
            : 'no false figure'
          : es
            ? 'sin ningún aviso'
            : 'with no warning',
      ),
    ].join(''),
    cards: [
      {
        title: es ? 'Paso a paso' : 'Step by step',
        wide: true,
        html: `<ul class="said steps">${lines.map((l, i) => `<li class="${{ ok: 'good', cut: 'mixed', stop: 'mixed', off: 'mixed', bad: 'bad' }[state(i)]}"><b>${signs[state(i)]}</b><span><strong>${names[i]}.</strong> ${l}</span></li>`).join('')}</ul>`,
      },
    ],
  };
}
