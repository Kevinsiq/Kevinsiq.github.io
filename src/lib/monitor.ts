/** ¿Mi modelo sigue sirviendo? Las mismas reglas que modelo-vigilado/vigilar.py. */
import raw from '../data/vigilar-demo.json';
import type { Field, Values } from './form-demos';
import { kpi, num, percent } from './format';
import { table, type View } from './paste';
import { normals } from './stats';
import type { Lang } from '../i18n/ui';

export const cases = ['clientes', 'clima', 'sensor', 'nada'] as const;
export type Case = (typeof cases)[number];
type Level = keyof typeof raw.limites;
const [DAYS, CHANGE, WINDOW] = [180, 60, 14];

/** Señales de un ejemplo: error frente a lo normal y cuánto se movieron los datos. */
export function run(kind: Case, seed: number) {
  const next = normals(seed);
  const [b0, b1, b2] = raw.modelo as [number, number, number];
  const err: number[] = [];
  const temp: number[] = [];
  const price: number[] = [];
  for (let t = 0; t < DAYS; t++) {
    const f = Math.min(1, Math.max(0, (t - CHANGE) / 30));
    const real = 24 + 3 * next() + (kind === 'clima' ? 4 * f : 0);
    const p = 1.5 + 0.1 * next();
    const sold = (20 + 6 * real - 40 * p) * (kind === 'clientes' ? 1 - 0.18 * f : 1) + 10 * next();
    const seen = real - (kind === 'sensor' && t >= CHANGE ? 5 : 0);
    err.push(Math.abs(sold - (b0 + b1 * seen + b2 * p)) / raw.ref.error[0]!);
    temp.push((seen - raw.ref.temp[0]!) / raw.ref.temp[1]!);
    price.push((p - raw.ref.precio[0]!) / raw.ref.precio[1]!);
  }
  const roll = (v: number[]) =>
    v.map((_, i) =>
      i < WINDOW - 1 ? NaN : v.slice(i - WINDOW + 1, i + 1).reduce((a, b) => a + b, 0) / WINDOW,
    );
  const [a, b] = [roll(temp), roll(price)];
  return {
    error: roll(err),
    data: a.map((v, i) => Math.max(Math.abs(v), Math.abs(b[i]!)) * Math.sqrt(WINDOW)),
  };
}
export const firstOver = (v: number[], limit: number) => v.findIndex((x) => x > limit);

export const fields = (lang: Lang): Field[] => {
  const es = lang === 'es';
  return [
    {
      name: 'kind',
      kind: 'choice',
      label: es ? '¿Qué pasa en el día 60?' : 'What happens on day 60?',
      value: 'clientes',
      options: es
        ? [
            ['clientes', 'Los clientes compran menos'],
            ['clima', 'Hace más calor'],
            ['sensor', 'El termómetro mide mal'],
            ['nada', 'Nada'],
          ]
        : [
            ['clientes', 'Customers buy less'],
            ['clima', 'It gets hotter'],
            ['sensor', 'The thermometer is off'],
            ['nada', 'Nothing'],
          ],
    },
    {
      name: 'level',
      kind: 'choice',
      label: es ? '¿Qué tan sensible es la alarma?' : 'How sensitive is the alarm?',
      value: 'media',
      options: es
        ? [
            ['poca', 'Poco'],
            ['media', 'Normal'],
            ['mucha', 'Mucho'],
          ]
        : [
            ['poca', 'Low'],
            ['media', 'Normal'],
            ['mucha', 'High'],
          ],
    },
    {
      name: 'delay',
      kind: 'range',
      label: es ? 'Días que tardas en saber la venta real:' : 'Days until you know the real sales:',
      value: '7',
      min: 0,
      max: 60,
      step: 1,
    },
  ];
};

function chart(lang: Lang, v: number[], limit: number, label: string, delay: number) {
  const es = lang === 'es';
  const [W, H, L, R, T, B] = [760, 330, 20, 16, 40, 56];
  const top = Math.max(limit * 1.25, ...v.filter((q) => q === q));
  const x = (d: number) => L + (d / DAYS) * (W - L - R);
  const y = (q: number) => H - B - (q / top) * (H - T - B);
  const path = v
    .map((q, d) =>
      q === q && d + delay < DAYS ? `${x(d + delay).toFixed(1)} ${y(q).toFixed(1)}` : '',
    )
    .filter(Boolean);
  const hit = firstOver(v, limit);
  const day = hit < 0 || hit + delay >= DAYS ? null : hit + delay;
  return {
    day,
    html: `<div class="plot large"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><line class="axis" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/><line class="now" x1="${x(CHANGE)}" x2="${x(CHANGE)}" y1="${T}" y2="${H - B}"/><line class="limit" x1="${L}" x2="${W - R}" y1="${y(limit)}" y2="${y(limit)}"/><text x="${L}" y="${y(limit) - 9}">${es ? 'límite' : 'limit'}</text><path class="line" d="M${path.join('L')}"/>${day === null ? '' : `<circle class="dot said" cx="${x(day)}" cy="${y(v[hit]!)}" r="9" data-tip="${es ? 'La alarma suena el día' : 'The alarm goes off on day'} ${day}"/>`}<text x="${x(CHANGE)}" y="${H - B + 28}" text-anchor="middle">${es ? 'día' : 'day'} 60</text><text x="${W - R}" y="${H - B + 28}" text-anchor="end">${es ? 'día' : 'day'} ${DAYS}</text></svg></div>`,
  };
}

/** Un ejemplo por situación, elegido para que se parezca al resultado más común de la simulación. */
const seeds: Record<Case, number> = { clientes: 3, clima: 13, sensor: 3, nada: 3 };

export function view(lang: Lang, v: Values): View {
  const es = lang === 'es';
  const kind = (cases as readonly string[]).includes(v.kind!) ? (v.kind as Case) : 'clientes';
  const level = (v.level! in raw.limites ? v.level : 'media') as Level;
  const delay = Math.min(60, Math.max(0, Number(v.delay) || 0));
  const t = raw.tabla[kind][level];
  const [le, ld] = raw.limites[level] as [number, number];
  const s = run(kind, seeds[kind]);
  const quiet = kind === 'nada';
  const worse = raw.subida[kind];
  const days = (k: 'error' | 'datos') => t[k].dias! + (k === 'error' ? delay : 0);
  const insights: Record<Case, string> = es
    ? {
        clientes: `El modelo falla el doble y los datos se ven normales. Solo lo notas comparando con la venta real, unos ${days('error')} días después.`,
        clima:
          'Los datos cambiaron, pero el modelo sigue acertando. Revisa antes de volver a entrenar.',
        sensor: `Falla la medida, no el modelo. La alarma de datos ${days('datos') < days('error') ? 'llega primero' : 'también suena'} y dice dónde mirar.`,
        nada: `No pasó nada, y aun así una alarma puede sonar. Con esta sensibilidad ocurre en ${percent(t.error.suena, lang)} de los semestres.`,
      }
    : {
        clientes: `The model is wrong twice as much and the data looks normal. You only notice by comparing with real sales, about ${days('error')} days later.`,
        clima: 'The data changed, but the model is still right. Check before retraining.',
        sensor: `The measurement fails, not the model. The data alarm ${days('datos') < days('error') ? 'comes first' : 'also goes off'} and tells you where to look.`,
        nada: `Nothing happened, and an alarm can still go off. At this sensitivity it does in ${percent(t.error.suena, lang)} of half-years.`,
      };
  const a = chart(
    lang,
    s.error,
    le,
    es ? 'Error del modelo, promedio de 14 días' : 'Model error, 14-day average',
    delay,
  );
  const b = chart(
    lang,
    s.data,
    ld,
    es ? 'Cambio en los datos, promedio de 14 días' : 'Change in the data, 14-day average',
    0,
  );
  const when = (d: number | null) =>
    d === null
      ? es
        ? 'En este ejemplo no suena.'
        : 'It stays silent in this example.'
      : es
        ? `En este ejemplo suena el día ${d}.`
        : `In this example it goes off on day ${d}.`;
  const names: Record<Case, string> = es
    ? {
        clientes: 'Los clientes compran menos',
        clima: 'Hace más calor',
        sensor: 'El termómetro mide mal',
        nada: 'Nada cambia (falsa alarma)',
      }
    : {
        clientes: 'Customers buy less',
        clima: 'It gets hotter',
        sensor: 'The thermometer is off',
        nada: 'Nothing changes (false alarm)',
      };
  const label = (k: 'error' | 'datos') =>
    es
      ? k === 'error'
        ? 'Alarma de error'
        : 'Alarma de datos'
      : k === 'error'
        ? 'Error alarm'
        : 'Data alarm';
  const sub = (k: 'error' | 'datos') =>
    quiet
      ? es
        ? 'de los semestres suena sin motivo'
        : 'of half-years it goes off for no reason'
      : t[k].suena < 0.5
        ? es
          ? 'de las veces suena: casi no lo ve'
          : 'of the time it goes off: it hardly sees it'
        : es
          ? `de las veces suena, unos ${days(k)} días después`
          : `of the time it goes off, about ${days(k)} days later`;
  return {
    insight: insights[kind],
    about: es
      ? 'El modelo pronostica cuántos helados se venden según la temperatura y el precio. Una alarma compara el pronóstico con la venta real; la otra mira si los datos de entrada cambiaron.'
      : 'The model forecasts ice cream sales from temperature and price. One alarm compares the forecast with real sales; the other checks whether the input data changed.',
    kpis: [
      kpi(
        es ? 'Error del modelo después' : 'Model error afterwards',
        `${num(worse, lang, 1)}×`,
        es ? 'frente a lo normal' : 'compared with normal',
      ),
      kpi(label('error'), percent(t.error.suena, lang), sub('error')),
      kpi(label('datos'), percent(t.datos.suena, lang), sub('datos')),
    ].join(''),
    cards: [
      {
        title: `${label('error')}: ${es ? '¿se equivoca más?' : 'is it wrong more often?'}`,
        html: `${a.html}<p class="small">${when(a.day)}</p>`,
      },
      {
        title: `${label('datos')}: ${es ? '¿entra algo distinto?' : 'is something different coming in?'}`,
        html: `${b.html}<p class="small">${when(b.day)}</p>`,
      },
      {
        title: es ? 'Lo que ve cada alarma' : 'What each alarm sees',
        wide: true,
        html: `${table(
          [
            es ? 'Qué pasa' : 'What happens',
            label('error'),
            label('datos'),
            es ? 'Error del modelo' : 'Model error',
          ],
          cases.map((c) => ({
            mark: c === kind,
            cells: [
              names[c],
              percent(raw.tabla[c][level].error.suena, lang),
              percent(raw.tabla[c][level].datos.suena, lang),
              `${num(raw.subida[c], lang, 1)}×`,
            ],
          })),
        )}<p class="small">${es ? 'Porcentaje de 4.000 simulaciones de 180 días en las que suena cada alarma.' : 'Share of 4,000 simulations of 180 days in which each alarm goes off.'}</p>`,
      },
    ],
  };
}
