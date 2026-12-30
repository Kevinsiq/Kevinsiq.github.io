/** ¿La máquina avisa antes de fallar? Las mismas reglas que maquina-avisa/compresor.py. */
import raw from '../data/maquina-demo.json';
import type { Field, Values } from './form-demos';
import { kpi, num } from './format';
import { table, type View } from './paste';
import type { Lang } from '../i18n/ui';

const HOUR = 3600e3;
const BEFORE = 24;
const utc = (s: string) => Date.parse(`${s.replace(' ', 'T')}Z`);
const start = utc(raw.inicio);
const hours = raw.horas;
const at = (s: string) => Math.floor((utc(s) - start) / HOUR);
const faults = raw.fallas.map(([a, b]) => ({
  from: at(a!),
  to: at(b!),
  date: utc(a!),
  length: (utc(b!) - utc(a!)) / HOUR,
}));
/** Promedio de las tres últimas horas; sin dato si falta alguna. */
export const signal = hours.map((_, i) => {
  const w = hours.slice(Math.max(0, i - 2), i + 1);
  return w.length < 3 || w.includes(-1) ? NaN : (w[0]! + w[1]! + w[2]!) / 3;
});
const march = at('2020-03-01 00:00:00');

export function measure(limit: number) {
  const lead = faults.map((f) => {
    for (let i = f.from - BEFORE; i <= f.to; i++) if (signal[i]! > limit) return f.from - i;
    return null;
  });
  const days = new Set<number>();
  signal.forEach((v, i) => {
    if (i < march || !(v > limit)) return;
    if (!faults.some((f) => i >= f.from - BEFORE && i <= f.to + BEFORE))
      days.add(Math.floor(i / 24));
  });
  return { lead, others: days.size };
}

export const fields = (lang: Lang): Field[] => {
  const es = lang === 'es';
  const day = (d: number) =>
    new Date(d).toLocaleDateString(es ? 'es-EC' : 'en-US', {
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    });
  return [
    {
      name: 'limit',
      kind: 'range',
      label: es
        ? 'Avisar cuando trabaje más de este porcentaje del tiempo:'
        : 'Warn when it works more than this percentage of the time:',
      value: '30',
      min: 15,
      max: 90,
      step: 5,
    },
    {
      name: 'fault',
      kind: 'choice',
      label: es ? 'Avería para mirar de cerca' : 'Fault to look at closely',
      value: '3',
      options: faults.map((f, i) => [String(i), day(f.date)]),
    },
  ];
};

export function view(lang: Lang, v: Values): View {
  const es = lang === 'es';
  const limit = Math.min(90, Math.max(15, Number(v.limit) || 30));
  const k = Math.min(3, Math.max(0, Number(v.fault) || 0));
  const { lead, others } = measure(limit);
  const early = lead.filter((l) => l !== null && l > 0).length;
  const names = fields(lang)[1]!.options!.map((o) => o[1]);
  const say = (l: number | null) =>
    l === null
      ? es
        ? 'No avisa'
        : 'No warning'
      : l > 0
        ? es
          ? `${l} h antes`
          : `${l} h before`
        : l === 0
          ? es
            ? 'En la primera hora'
            : 'Within the first hour'
          : es
            ? `${-l} h después de empezar`
            : `${-l} h after it started`;
  // Gráfico de la avería elegida: desde dos días antes hasta medio día después.
  const f = faults[k]!;
  const [from, to] = [f.from - 48, f.to + 12];
  const [W, H, L, R, T, B] = [760, 340, 84, 16, 40, 56];
  const x = (i: number) => L + ((i - from) / (to - from)) * (W - L - R);
  const y = (p: number) => T + (1 - p / 100) * (H - T - B);
  let path = '';
  let pen = false;
  for (let i = from; i <= to; i++) {
    const s = signal[i]!;
    if (s !== s) pen = false;
    else {
      path += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(s).toFixed(1)}`;
      pen = true;
    }
  }
  const mark = lead[k];
  const hit = mark === null || mark === undefined ? null : f.from - mark;
  const chart = `<div class="plot"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${es ? 'Parte del tiempo que trabaja el compresor, hora por hora' : 'Share of time the compressor works, hour by hour'}"><text x="${L}" y="20">${es ? 'Tiempo trabajando' : 'Time working'}</text><rect class="band" x="${x(f.from)}" y="${T}" width="${x(f.to + 1) - x(f.from)}" height="${H - T - B}"/>${[0, 50, 100].map((p) => `<line class="axis" x1="${L}" x2="${W - R}" y1="${y(p)}" y2="${y(p)}"/><text x="${L - 10}" y="${y(p) + 5}" text-anchor="end">${p}${es ? '\u00a0' : ''}%</text>`).join('')}<line class="limit" x1="${L}" x2="${W - R}" y1="${y(limit)}" y2="${y(limit)}"/><path class="line" d="${path}"/>${hit === null ? '' : `<circle class="dot said" cx="${x(hit)}" cy="${y(signal[hit]!)}" r="8" data-tip="${es ? 'Aquí suena la alarma' : 'The alarm goes off here'}: ${say(mark!).toLowerCase()}"/>`}<text x="${L}" y="${H - B + 28}">${es ? '48 h antes' : '48 h before'}</text><text x="${Math.min(x(f.from), W - 170)}" y="${H - B + 28}">${es ? 'empieza la avería' : 'fault starts'}</text></svg></div>`;
  return {
    insight:
      early === 0
        ? es
          ? 'Con este límite, la alarma no avisa antes de ninguna avería. Solo la detecta cuando ya empezó.'
          : 'At this limit, the alarm warns before none of the faults. It only detects them once they start.'
        : es
          ? `La alarma se adelanta en ${early} de las 4 averías${others > 60 ? ', pero suena casi todo el tiempo: nadie le haría caso' : ''}.`
          : `The alarm comes early for ${early} of the 4 faults${others > 60 ? ', but it goes off almost all the time: nobody would listen' : ''}.`,
    about: es
      ? 'Un compresor sano trabaja cerca del 6 % del tiempo y descansa el resto. Si hay una fuga de aire, trabaja cada vez más para reponerlo.'
      : 'A healthy compressor works about 6% of the time and rests the rest. With an air leak, it works more and more to make up for it.',
    kpis: [
      kpi(
        es ? 'Averías detectadas' : 'Faults detected',
        `${lead.filter((l) => l !== null).length} ${es ? 'de' : 'of'} 4`,
        es ? 'antes o mientras duraban' : 'before or while they lasted',
      ),
      kpi(
        es ? 'Con aviso previo' : 'Warned in advance',
        `${early} ${es ? 'de' : 'of'} 4`,
        es ? 'entre 1 y 24 horas antes' : 'between 1 and 24 hours before',
      ),
      kpi(
        es ? 'Días con otras alarmas' : 'Days with other alarms',
        num(others, lang),
        es ? 'de marzo a agosto, sin avería reportada' : 'March to August, with no reported fault',
      ),
    ].join(''),
    cards: [
      {
        title: es ? `Avería del ${names[k]}` : `Fault on ${names[k]}`,
        wide: true,
        html: `${chart}<p class="small">${es ? 'La zona de color es la avería reportada. La línea negra es tu límite y el punto, la primera alarma. Los huecos son horas sin lecturas suficientes.' : 'The coloured area is the reported fault. The black line is your limit and the dot is the first alarm. Gaps are hours without enough readings.'}</p>`,
      },
      {
        title: es ? 'Las cuatro averías' : 'The four faults',
        wide: true,
        html: table(
          es ? ['Empezó', 'Duró', 'La alarma suena'] : ['Started', 'Lasted', 'The alarm goes off'],
          faults.map((q, i) => ({
            mark: i === k,
            cells: [names[i]!, `${num(q.length, lang)} h`, say(lead[i]!)],
          })),
        ),
      },
    ],
  };
}
