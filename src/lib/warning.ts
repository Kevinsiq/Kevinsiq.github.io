/** Aviso temprano de abandono (aviso-temprano/modelo.py). */
import raw from '../data/aviso-demo.json';
import { kpi, num, percent } from './format';
import type { Lang } from '../i18n/ui';

export const slots = raw.cupos;
export const START = 30;
const stages = ['matricula', 'semestre'] as const;

export function warningView(lang: Lang, slot: number) {
  const es = lang === 'es';
  const i = slots.indexOf(slot);
  // En un grupo de 100 estudiantes con la misma proporción de abandono.
  const leave = Math.round(raw.abandona * 100);
  const [first, second] = stages.map((s) => {
    const v = raw.versiones[s];
    return { reach: v.alcanza[i]!, right: v.acierta[i]! };
  }) as [{ reach: number; right: number }, { reach: number; right: number }];
  const n = (v: number) => num(v * leave, lang);
  const bar = (name: string, v: number, main: boolean) =>
    `<li${main ? ' class="first"' : ''}><span>${name}</span><span class="track"><i style="width:${(v * 100).toFixed(1)}%"></i></span><strong>${percent(v, lang)}</strong></li>`;
  const names = es
    ? ['Al azar', 'El día de la matrícula', 'Después del primer semestre']
    : ['At random', 'On enrolment day', 'After the first semester'];
  return {
    insight: es
      ? `Con ${slot} cupos de tutoría por cada 100 estudiantes, llegas a ${n(second.reach)} de los ${leave} que abandonarían.`
      : `With ${slot} tutoring places per 100 students, you reach ${n(second.reach)} of the ${leave} who would drop out.`,
    kpis: [
      kpi(
        es ? 'Avisos correctos' : 'Correct warnings',
        percent(second.right, lang),
        es ? 'de los llamados después del semestre' : 'of those called after the semester',
      ),
      kpi(
        es ? 'Si llamas el día de la matrícula' : 'If you call on enrolment day',
        es ? `${n(first.reach)} de ${leave}` : `${n(first.reach)} of ${leave}`,
        es ? 'llegas a menos, pero antes' : 'you reach fewer, but sooner',
      ),
      kpi(
        es ? 'Se quedan sin aviso' : 'Left without a warning',
        num(leave - Math.round(second.reach * leave), lang),
        es ? `de los ${leave} que abandonarían` : `of the ${leave} who would drop out`,
      ),
    ].join(''),
    reach:
      bar(names[0]!, slot / 100, false) +
      bar(names[1]!, first.reach, false) +
      bar(names[2]!, second.reach, true),
  };
}

export function trapBars(lang: Lang): [string, number, boolean][] {
  const es = lang === 'es';
  return [
    [es ? 'Con pagos al día' : 'Fees up to date', raw.pagos.al_dia, false],
    [es ? 'Con pagos atrasados' : 'Fees overdue', raw.pagos.atrasado, true],
  ];
}
export function groupRows(lang: Lang) {
  const names = {
    es: { mujeres: 'Mujeres', hombres: 'Hombres', becados: 'Con beca', sin_beca: 'Sin beca' },
    en: {
      mujeres: 'Women',
      hombres: 'Men',
      becados: 'With a scholarship',
      sin_beca: 'Without a scholarship',
    },
  }[lang];
  return (['mujeres', 'hombres', 'becados', 'sin_beca'] as const).map((k) => ({
    name: names[k],
    reach: percent(raw.grupos[k][1]!, lang),
    noise: percent(raw.grupos[k][2]!, lang),
  }));
}
