/** Pronóstico diario en vivo. Los datos los escribe pronostico-diario/diario.py en la rama pronostico-datos. */
import { escapeHtml, kpi, num } from './format';
import { table, type View } from './paste';
import type { Lang } from '../i18n/ui';

export const DATA =
  'https://raw.githubusercontent.com/Kevinsiq/Kevinsiq.github.io/pronostico-datos/pronosticos.json';
export const SOURCE = 'https://github.com/Kevinsiq/Kevinsiq.github.io/tree/pronostico-datos';
const SHOWN = 30;
const GOAL = 30;

interface Done {
  fecha: string;
  pronostico: number;
  bajo: number;
  alto: number;
  igual_que_hoy: number;
  lo_normal: number;
  real: number | null;
}
interface Missed {
  fecha: string;
  pronostico: null;
  real: number | null;
  motivo: string;
}
export type Day = Done | Missed;
const made = (d: Day): d is Done => d.pronostico !== null;

/** Solo acepta el formato esperado: lo que llega de fuera no se dibuja sin revisar. */
export function read(raw: unknown): Day[] {
  const days = (raw as { dias?: unknown })?.dias;
  if (!Array.isArray(days)) throw new Error('formato');
  const ok = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  for (const d of days) {
    const fine =
      /^\d{4}-\d\d-\d\d$/.test(d?.fecha) &&
      (d.real === null || ok(d.real)) &&
      (d.pronostico === null
        ? typeof d.motivo === 'string'
        : ['pronostico', 'bajo', 'alto', 'igual_que_hoy', 'lo_normal'].every((k) => ok(d[k])));
    if (!fine) throw new Error('formato');
  }
  return days as Day[];
}

/** La fecha de hoy en Ecuador, aunque quien mira esté en otro país. */
export const today = (now: number) => new Date(now - 5 * 3600e3).toISOString().slice(0, 10);

const reasons: Record<string, string> = {
  'NOAA no respondió': 'NOAA did not respond',
  'Faltan reportes de hoy': 'Reports were missing that day',
  'El programa no corrió': 'The program did not run',
  'El pronóstico salió fuera de lo posible': 'The forecast was not plausible',
};

/** `narrow`: en el teléfono el gráfico muestra menos días, para que se lea. */
export function view(lang: Lang, days: Day[], now: number, narrow = false): View {
  const es = lang === 'es';
  const deg = (v: number, d = 1) => `${num(v, lang, d)}\u00a0°C`;
  const date = (f: string, month: 'long' | 'short' = 'long') =>
    new Date(`${f}T00:00:00Z`).toLocaleDateString(es ? 'es-EC' : 'en-US', {
      day: 'numeric',
      month,
      timeZone: 'UTC',
    });
  const short = (f: string) => date(f, 'short').replace(' ', '\u00a0');
  const why = (d: Missed) => escapeHtml(es ? d.motivo : (reasons[d.motivo] ?? 'No forecast'));
  const scored = days.filter((d): d is Done & { real: number } => made(d) && d.real !== null);
  const n = scored.length;
  const mean = (k: 'pronostico' | 'igual_que_hoy' | 'lo_normal') =>
    scored.reduce((s, d) => s + Math.abs(d[k] - d.real), 0) / n;
  const inside = scored.filter((d) => d.real >= d.bajo && d.real <= d.alto).length;
  const last = days.at(-1);
  const t = today(now);

  let insight: string;
  if (!last)
    insight = es ? 'El primer pronóstico está por llegar.' : 'The first forecast is coming.';
  else if (last.fecha < t)
    insight = es
      ? `No hay un pronóstico nuevo desde el ${date(last.fecha)}.`
      : `There has been no new forecast since ${date(last.fecha)}.`;
  else {
    const when =
      last.fecha === t
        ? es
          ? `Hoy, ${date(last.fecha)}`
          : `Today, ${date(last.fecha)}`
        : es
          ? `Mañana, ${date(last.fecha)}`
          : `Tomorrow, ${date(last.fecha)}`;
    insight = made(last)
      ? es
        ? `${when}: máxima de ${deg(last.pronostico)}. Lo probable es entre ${num(last.bajo, lang, 1)} y ${num(last.alto, lang, 1)}.`
        : `${when}: a high of ${deg(last.pronostico)}. Most likely between ${num(last.bajo, lang, 1)} and ${num(last.alto, lang, 1)}.`
      : es
        ? `${when}: no hay pronóstico. ${last.motivo}.`
        : `${when}: no forecast. ${why(last)}.`;
  }

  let about: string;
  if (!n)
    about = es
      ? 'Todavía no hay ningún día terminado para saber cuánto falla. Cada pronóstico se califica cuando acaba su día.'
      : 'No day has finished yet, so there is no error to show. Each forecast is scored once its day is over.';
  else {
    const gap = mean('pronostico') - mean('igual_que_hoy');
    const word =
      Math.abs(gap) < 0.005
        ? es
          ? 'lo mismo que'
          : 'as much as'
        : gap < 0
          ? es
            ? 'menos que'
            : 'less than'
          : es
            ? 'más que'
            : 'more than';
    about = es
      ? `Hasta ahora falla ${word} decir «mañana será igual que hoy».`
      : `So far it misses ${word} saying “tomorrow will be like today”.`;
    if (n < GOAL)
      about += es
        ? ` Lleva ${n} ${n === 1 ? 'día calificado' : 'días calificados'}: es muy poco para sacar conclusiones.`
        : ` It has ${n} scored ${n === 1 ? 'day' : 'days'}: far too few to draw conclusions.`;
  }

  const none = '–';
  const sub = es ? 'en promedio, por día' : 'on average, per day';
  const kpis = [
    kpi(es ? 'Falla el modelo' : 'The model misses by', n ? deg(mean('pronostico'), 2) : none, sub),
    kpi(
      es ? 'Falla «igual que hoy»' : '“Like today” misses by',
      n ? deg(mean('igual_que_hoy'), 2) : none,
      es ? 'en los mismos días' : 'on the same days',
    ),
    kpi(
      es ? 'Falla «lo normal»' : '“The usual” misses by',
      n ? deg(mean('lo_normal'), 2) : none,
      es ? 'la media de esa fecha en otros años' : 'the average for that date in other years',
    ),
    kpi(
      es ? 'El rango acertó' : 'The range was right',
      n ? (es ? `${inside} de ${n}` : `${inside} of ${n}`) : none,
      es ? 'promete 8 de cada 10' : 'it promises 8 in 10',
    ),
  ].join('');

  const recent = days.slice(-SHOWN);
  const rows = [...recent].reverse().map((d) => {
    const real = d.real === null ? none : num(d.real, lang);
    if (!made(d))
      return {
        cells: [short(d.fecha), es ? 'Sin pronóstico' : 'No forecast', real, why(d)],
        mark: true,
      };
    const miss = d.real === null ? null : Math.abs(d.pronostico - d.real);
    const out = d.real !== null && (d.real < d.bajo || d.real > d.alto);
    return {
      cells: [
        short(d.fecha),
        `${num(d.pronostico, lang, 1)} (${num(d.bajo, lang, 1)}\u2060–\u2060${num(d.alto, lang, 1)})`,
        real,
        miss === null
          ? es
            ? 'Se sabrá al terminar el día'
            : 'Known once the day ends'
          : `${num(miss, lang, 1)}${out ? (es ? ', fuera del rango' : ', outside the range') : ''}`,
      ],
      mark: out,
    };
  });

  return {
    insight,
    about,
    kpis,
    cards: [
      {
        title: es ? 'Lo que dijo y lo que pasó' : 'What it said and what happened',
        html: days.length ? chart(lang, narrow ? recent.slice(-10) : recent, date, narrow) : '',
        wide: true,
      },
      {
        title: es ? `Los últimos ${SHOWN} días` : `The last ${SHOWN} days`,
        html: days.length
          ? table(
              es
                ? ['Día', 'Pronóstico, °C', 'Máxima real', 'Falló por']
                : ['Day', 'Forecast, °C', 'Actual high', 'Missed by'],
              rows,
            )
          : '',
        wide: true,
      },
    ],
  };
}

function chart(lang: Lang, days: Day[], date: (f: string, m: 'short') => string, narrow: boolean) {
  const es = lang === 'es';
  const [W, H, L, R, T, B] = narrow ? [500, 340, 40, 16, 14, 36] : [900, 320, 44, 12, 14, 34];
  const all = days.flatMap((d) =>
    [d.real, ...(made(d) ? [d.bajo, d.alto] : [])].filter((v) => v !== null),
  );
  const low = Math.floor(Math.min(18, ...all) / 2) * 2;
  const high = Math.ceil(Math.max(28, ...all) / 2) * 2;
  // Pocos días no se estiran a todo el ancho.
  const step = (W - L - R) / Math.max(10, days.length);
  const x = (i: number) => L + step * (i + 0.5);
  const y = (v: number) => T + ((high - v) / (high - low)) * (H - T - B);
  const f = (v: number) => v.toFixed(1);
  let s = '';
  for (let v = low; v <= high; v += 2)
    s += `<line class="axis" x1="${L}" x2="${W - R}" y1="${f(y(v))}" y2="${f(y(v))}"/><text x="${L - 8}" y="${f(y(v) + 4)}" text-anchor="end">${v}</text>`;
  const every = Math.ceil(days.length / (narrow ? 4 : 8));
  days.forEach((d, i) => {
    const c = f(x(i));
    const name = date(d.fecha, 'short');
    if ((days.length - 1 - i) % every === 0)
      s += `<text x="${c}" y="${H - 10}" text-anchor="middle">${name}</text>`;
    if (made(d)) {
      s += `<line class="range" x1="${c}" x2="${c}" y1="${f(y(d.alto))}" y2="${f(y(d.bajo))}" opacity="0.35"/><circle class="dot" cx="${c}" cy="${f(y(d.pronostico))}" r="6"/>`;
    } else
      s += `<text class="strong" x="${c}" y="${f(y((low + high) / 2))}" text-anchor="middle" style="font-size:26px">×</text>`;
    if (d.real !== null)
      s += `<path class="said" d="M${c} ${f(y(d.real) - 7)}l7 7l-7 7l-7-7z" stroke="var(--bg)" stroke-width="2"/>`;
    const said = made(d)
      ? `${es ? 'pronóstico' : 'forecast'} ${num(d.pronostico, lang, 1)}`
      : es
        ? 'sin pronóstico'
        : 'no forecast';
    const real = d.real === null ? '' : `, ${es ? 'real' : 'actual'} ${num(d.real, lang)}`;
    s += `<rect class="hit" x="${f(x(i) - step / 2)}" y="${T}" width="${f(step)}" height="${H - T - B}" data-tip="${name}: ${said}${real}"/>`;
  });
  const label = es
    ? 'Pronóstico, rango y máxima real de cada día. Los números están en la tabla.'
    : 'Forecast, range and actual high for each day. The numbers are in the table.';
  return `<p class="small"><i class="key round"></i>${es ? 'Pronóstico y su rango' : 'Forecast and its range'} <i class="key two"></i>${es ? 'Lo que pasó' : 'What happened'} ${es ? '(× = sin pronóstico)' : '(× = no forecast)'}</p><div class="plot"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${s}</svg></div>`;
}
