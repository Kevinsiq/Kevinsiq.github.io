/** Textos y dibujo de «¿Le ganas al modelo?». */
import {
  atRisk,
  auc,
  byModel,
  customers,
  mainReason,
  modelCurve,
  reasons,
  ruleCurve,
  type Customer,
} from './churn';
import { fmt, pctAbs } from './lab-demo';
import type { Lang } from '../i18n/ui';

export const rounds = 10;

export const churnText = {
  es: {
    title: 'Juega contra el modelo',
    badge: 'Datos reales, anónimos',
    question: '¿Cuál de estos dos clientes dejó de comprar?',
    help: 'Uno no volvió en los 90 días siguientes. El otro sí.',
    choose: 'Elegir a este cliente',
    names: ['Cliente A', 'Cliente B'],
    next: 'Siguiente par',
    finish: 'Ver el resultado',
    again: 'Jugar otra vez',
    listTitle: 'Ahora con presupuesto',
    listHelp: 'No puedes llamar a todos. Mueve la barra y mira cuánto gasto en riesgo alcanzas.',
    slider: '¿A cuántos clientes puedes llamar?',
    chart: 'Gasto en riesgo que alcanzas',
    first: 'Los cinco primeros de tu lista',
  },
  en: {
    title: 'Play against the model',
    badge: 'Real, anonymous data',
    question: 'Which of these two customers stopped buying?',
    help: 'One did not return in the following 90 days. The other did.',
    choose: 'Choose this customer',
    names: ['Customer A', 'Customer B'],
    next: 'Next pair',
    finish: 'See the result',
    again: 'Play again',
    listTitle: 'Now with a budget',
    listHelp: 'You cannot call everyone. Move the slider and see how much at-risk spend you reach.',
    slider: 'How many customers can you call?',
    chart: 'At-risk spend you reach',
    first: 'The first five on your list',
  },
};

const reasonText: Record<Lang, Record<(typeof reasons)[number], string>> = {
  es: {
    a_tiempo: 'el tiempo sin comprar',
    a_frecuencia: 'las pocas compras',
    a_gasto: 'su gasto',
    a_resto: 'los productos y la antigüedad',
  },
  en: {
    a_tiempo: 'the time since the last purchase',
    a_frecuencia: 'the few purchases',
    a_gasto: 'the spend',
    a_resto: 'products and time as a customer',
  },
};

export function facts(lang: Lang, c: Customer) {
  const es = lang === 'es';
  const n = (x: number) => fmt(lang, x, 0);
  const s = (x: number, one: string, many: string) => `${n(x)} ${x === 1 ? one : many}`;
  const row = (k: string, v: string) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  return (
    row(
      es ? 'Última compra' : 'Last purchase',
      es ? `hace ${s(c.dias, 'día', 'días')}` : `${s(c.dias, 'day', 'days')} ago`,
    ) +
    row(
      es ? 'Compró en el último año' : 'Bought in the last year',
      es ? s(c.compras, 'día', 'días') : `on ${s(c.compras, 'day', 'days')}`,
    ) +
    row(
      es ? 'Suele volver' : 'Usually returns',
      c.unica
        ? es
          ? 'compró una sola vez'
          : 'bought only once'
        : es
          ? `cada ${s(c.ritmo, 'día', 'días')}`
          : `every ${s(c.ritmo, 'day', 'days')}`,
    ) +
    row(es ? 'Gastó en el año' : 'Spent in the year', `£${n(Math.max(0, c.gasto))}`)
  );
}

/** Qué pasó en la ronda: tu elección (0 o 1), la del modelo y por qué. */
export function verdict(lang: Lang, two: [Customer, Customer], choice: number) {
  const es = lang === 'es';
  const truth = two[0].se_fue ? 0 : 1;
  const model = two[0].p > two[1].p ? 0 : 1;
  const why = reasonText[lang][mainReason(two[model]!, two[1 - model]!)];
  const name = churnText[lang].names;
  const you = choice === truth;
  const it = model === truth;
  const text = es
    ? `${you ? 'Acertaste' : 'No era'}: se fue el ${name[truth]}. El modelo eligió al ${name[model]}${it ? ' y acertó' : ' y falló'}. Lo que más miró: ${why}.`
    : `${you ? 'Correct' : 'Not that one'}: ${name[truth]} left. The model chose ${name[model]}${it ? ' and was right' : ' and was wrong'}. What it looked at most: ${why}.`;
  return { truth, you, it, text };
}

export function score(lang: Lang, you: number, model: number, played: number) {
  return lang === 'es'
    ? `Tú: ${you} · Modelo: ${model} · Par ${played} de ${rounds}`
    : `You: ${you} · Model: ${model} · Pair ${played} of ${rounds}`;
}

export function ending(lang: Lang, you: number, model: number) {
  const es = lang === 'es';
  const many = fmt(lang, auc * 100, 0);
  const head =
    you === model
      ? es
        ? `Empate: ${you} de ${rounds}.`
        : `A tie: ${you} of ${rounds}.`
      : you > model
        ? es
          ? `¡Le ganaste! ${you} contra ${model}.`
          : `You won! ${you} to ${model}.`
        : es
          ? `Ganó el modelo: ${model} contra ${you}.`
          : `The model won: ${model} to ${you}.`;
  return `${head} ${
    es
      ? `Diez pares son pocos: la suerte pesa mucho. Con todos los pares posibles, el modelo acierta ${many} de cada 100. Eso es lo que mide la AUC.`
      : `Ten pairs are few: luck weighs a lot. Over every possible pair, the model is right ${many} times out of 100. That is what AUC measures.`
  }`;
}

export function budget(lang: Lang, percent: number) {
  const es = lang === 'es';
  const total = customers.length;
  const n = Math.round((total * percent) / 100);
  const f = (x: number) => fmt(lang, x, 0);
  const pct = (x: number) => pctAbs(lang, x, 0);
  const m = modelCurve[n]!;
  const r = ruleCurve[n]!;
  const extra = (m - r) * atRisk;
  const money = `£${f(Math.abs(extra))}`;
  const gap = Math.round(m * 100) - Math.round(r * 100);
  const insight = es
    ? `Con ${f(n)} llamadas, el modelo alcanza ${pct(m)} del gasto en riesgo y la regla simple, ${pct(r)}.`
    : `With ${f(n)} calls, the model reaches ${pct(m)} of at-risk spend and the simple rule, ${pct(r)}.`;
  const kpi = (k: string, v: string, sub: string) =>
    `<div><dt>${k}</dt><dd>${v}</dd><dd class="sub">${sub}</dd></div>`;
  const kpis =
    kpi(
      es ? 'Llamadas' : 'Calls',
      f(n),
      es ? `de ${f(total)} clientes activos` : `of ${f(total)} active customers`,
    ) +
    kpi(
      es ? 'Con el modelo' : 'With the model',
      pct(m),
      es ? 'del gasto en riesgo' : 'of at-risk spend',
    ) +
    kpi(
      es ? 'Con la regla simple' : 'With the simple rule',
      pct(r),
      es ? 'días sin comprar × gasto' : 'days since purchase × spend',
    ) +
    kpi(
      es ? 'Diferencia' : 'Difference',
      gap === 0 ? '0' : `${extra < 0 ? '−' : '+'}${money}`,
      es ? 'de gasto anual alcanzado' : 'of annual spend reached',
    );

  const W = 720;
  const H = 300;
  const L = 80;
  const B = H - 34;
  const x = (q: number) => L + q * (W - L - 8);
  const y = (q: number) => 12 + (1 - q) * (B - 12);
  const path = (c: number[]) =>
    Array.from({ length: 101 }, (_, i) => {
      const v = c[Math.round((i / 100) * total)]!;
      return `${i ? 'L' : 'M'}${x(i / 100).toFixed(1)} ${y(v).toFixed(1)}`;
    }).join('');
  const q = percent / 100;
  const ticks = [0, 0.5, 1]
    .map(
      (v) =>
        `<line class="axis" x1="${L}" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${pct(v)}</text>`,
    )
    .join('');
  const plot = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${insight}">${ticks}<path class="line chance" d="M${x(0)} ${y(0)}L${x(1)} ${y(1)}"/><path class="line rule" d="${path(ruleCurve)}"/><path class="line" d="${path(modelCurve)}"/><line class="limit" x1="${x(q).toFixed(1)}" x2="${x(q).toFixed(1)}" y1="6" y2="${B}"/><circle class="dot" cx="${x(q).toFixed(1)}" cy="${y(m).toFixed(1)}" r="8"/><circle class="dot second" cx="${x(q).toFixed(1)}" cy="${y(r).toFixed(1)}" r="8"/><text x="${L}" y="${H - 8}">${es ? 'nadie' : 'no one'}</text><text x="${W - 8}" y="${H - 8}" text-anchor="end">${es ? 'llamar a todos' : 'call everyone'}</text></svg>`;
  return { insight, kpis, plot };
}

export function firstFive(lang: Lang) {
  const es = lang === 'es';
  const n = (x: number) => fmt(lang, x, 0);
  return byModel
    .slice(0, 5)
    .map((c, i) => {
      const habit = c.unica
        ? es
          ? 'Compró una sola vez'
          : 'Bought only once'
        : es
          ? `Solía volver cada ${n(c.ritmo)} días`
          : `Used to return every ${n(c.ritmo)} days`;
      return `<li><span>${i + 1}. ${es ? `Última compra hace ${n(c.dias)} días` : `Last purchase ${n(c.dias)} days ago`}<small>${habit}</small></span><strong>£${n(c.gasto)}</strong></li>`;
    })
    .join('');
}
