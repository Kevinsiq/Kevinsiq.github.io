/** Textos y dibujo del demo de crédito. Los usan el build y el navegador. */
import {
  calibration,
  cutoff,
  groupIds,
  outcome,
  reasons,
  risk,
  simpleGain,
  tested,
  type Client,
  type Factor,
  type Group,
} from './credit';
import type { Lang } from '../i18n/ui';

export const sample: Client = {
  atraso: 'un_mes',
  historial: 'uno',
  pago: 'minimo',
  uso: '70_100',
  limite: '50_150',
};

export const factorText: Record<Lang, Record<Factor, [string, Record<string, string>]>> = {
  es: {
    atraso: [
      'Hoy',
      { al_dia: 'Está al día', un_mes: 'Debe un mes', dos_o_mas: 'Debe dos meses o más' },
    ],
    historial: [
      'Los 5 meses anteriores',
      {
        ninguno: 'Sin atrasos',
        uno: 'Un mes con atraso',
        dos_tres: 'Dos o tres con atraso',
        cuatro_cinco: 'Cuatro o cinco con atraso',
      },
    ],
    pago: [
      'Su último pago',
      {
        mitad_o_mas: 'La mitad de la deuda o más',
        parte: 'Entre 10 y 50 % de la deuda',
        minimo: 'Menos de 10 % de la deuda',
        nada: 'No pagó nada',
        sin_deuda: 'No tenía deuda',
      },
    ],
    uso: [
      'Cuánto usa de su límite',
      {
        sin_saldo: 'Nada',
        hasta_30: 'Hasta 30 %',
        '30_70': 'De 30 a 70 %',
        '70_100': 'De 70 a 100 %',
        mas_de_100: 'Más de 100 %',
      },
    ],
    limite: [
      'Límite (dólares de Taiwán)',
      {
        hasta_50: 'Bajo (hasta 50 mil)',
        '50_150': 'Medio (50 a 150 mil)',
        '150_300': 'Alto (150 a 300 mil)',
        mas_de_300: 'Muy alto (más de 300 mil)',
      },
    ],
  },
  en: {
    atraso: [
      'Today',
      { al_dia: 'Up to date', un_mes: 'One month behind', dos_o_mas: 'Two or more months behind' },
    ],
    historial: [
      'The 5 months before',
      {
        ninguno: 'Never late',
        uno: 'Late one month',
        dos_tres: 'Late two or three months',
        cuatro_cinco: 'Late four or five months',
      },
    ],
    pago: [
      'Last payment',
      {
        mitad_o_mas: 'Half of the debt or more',
        parte: '10 to 50% of the debt',
        minimo: 'Less than 10% of the debt',
        nada: 'Paid nothing',
        sin_deuda: 'Had no debt',
      },
    ],
    uso: [
      'Share of the limit used',
      {
        sin_saldo: 'None',
        hasta_30: 'Up to 30%',
        '30_70': '30 to 70%',
        '70_100': '70 to 100%',
        mas_de_100: 'Over 100%',
      },
    ],
    limite: [
      'Limit (Taiwan dollars)',
      {
        hasta_50: 'Low (up to 50k)',
        '50_150': 'Medium (50k to 150k)',
        '150_300': 'High (150k to 300k)',
        mas_de_300: 'Very high (over 300k)',
      },
    ],
  },
};

const groupText: Record<Lang, Record<Group, string>> = {
  es: {
    todos: 'Todos',
    hombres: 'Hombres',
    mujeres: 'Mujeres',
    menores_30: 'Menores de 30',
    '30_a_49': 'De 30 a 49',
    '50_o_mas': 'De 50 o más',
  },
  en: {
    todos: 'Everyone',
    hombres: 'Men',
    mujeres: 'Women',
    menores_30: 'Under 30',
    '30_a_49': '30 to 49',
    '50_o_mas': '50 or over',
  },
};

const pct = (n: number, lang: Lang) => `${Math.round(n * 100)}${lang === 'es' ? ' ' : ''}%`;
const int = (n: number, lang: Lang) =>
  n.toLocaleString(lang === 'es' ? 'es-EC' : 'en-US', {
    useGrouping: 'always',
  } as Intl.NumberFormatOptions);

export function clientView(lang: Lang, c: Client, cost: number) {
  const es = lang === 'es';
  const p = risk(c);
  const yes = p < cutoff(cost);
  const list = reasons(c);
  const max = Math.max(...list.map((r) => Math.abs(r.effect)), 0.5);
  const text = factorText[lang];
  const why = list
    .map(({ factor, effect }) => {
      const side = Math.abs(effect) < 0.05 ? '' : effect > 0 ? 'up' : 'down';
      const word = {
        up: es ? 'sube el riesgo' : 'raises the risk',
        down: es ? 'baja el riesgo' : 'lowers the risk',
        '': es ? 'casi no cambia' : 'barely matters',
      }[side];
      return `<li><span>${text[factor][1][c[factor]]}<small>${text[factor][0]}</small></span><span class="push ${side}"><i style="width:${((Math.abs(effect) / max) * 50).toFixed(1)}%"></i></span><small>${word}</small></li>`;
    })
    .join('');
  const better = risk({ ...c, atraso: 'al_dia' });
  const hint =
    c.atraso === 'al_dia'
      ? es
        ? 'Ya está al día: es lo que más pesa en esta decisión.'
        : 'Already up to date: that is what matters most in this decision.'
      : es
        ? `Si estuviera al día, su riesgo calculado sería ${pct(better, lang)}${better < cutoff(cost) && !yes ? ', y la respuesta sería sí' : ''}.`
        : `If up to date, the estimated risk would be ${pct(better, lang)}${better < cutoff(cost) && !yes ? ', and the answer would be yes' : ''}.`;
  return {
    verdict: es
      ? `${yes ? 'Sí' : 'No'}. De cada 100 clientes así, ${Math.round(p * 100)} no pagarían el próximo mes.`
      : `${yes ? 'Yes' : 'No'}. Out of 100 clients like this, ${Math.round(p * 100)} would miss next month’s payment.`,
    limit: es
      ? `Con tu regla, se aprueba si son menos de ${pct(cutoff(cost), lang)}.`
      : `Under your rule, approval needs fewer than ${pct(cutoff(cost), lang)}.`,
    why,
    hint,
  };
}

export function policyView(lang: Lang, cost: number) {
  const es = lang === 'es';
  const o = outcome(cost);
  const kpi = (k: string, v: string, sub: string) =>
    `<div><dt>${k}</dt><dd>${v}</dd><dd class="sub">${sub}</dd></div>`;
  const diff = o.gain - simpleGain(cost);
  const kpis = [
    kpi(
      es ? 'Aprobados' : 'Approved',
      pct(o.approved, lang),
      es ? `de ${int(tested, lang)} clientes` : `of ${int(tested, lang)} clients`,
    ),
    kpi(
      es ? 'No pagan' : 'Miss payments',
      pct(o.failed, lang),
      es ? 'de los aprobados; antes, 22 %' : 'of those approved; 22% before',
    ),
    kpi(
      es ? 'Buenos rechazados' : 'Good clients rejected',
      pct(o.wronged, lang),
      es ? 'de los que sí pagan' : 'of those who do pay',
    ),
    kpi(
      es ? 'Frente a la regla simple' : 'Versus the simple rule',
      `${diff > 0 ? '+' : diff < 0 ? '−' : ''}${int(Math.abs(diff), lang)}`,
      es ? 'ganancias de un buen cliente' : 'good clients’ worth of profit',
    ),
  ].join('');
  const rows = groupIds
    .map((g) => {
      const x = outcome(cost, g);
      return `<tr><th scope="row">${groupText[lang][g]}</th><td>${pct(x.approved, lang)}</td><td>${pct(x.wronged, lang)}</td></tr>`;
    })
    .join('');
  const [young, mid] = [outcome(cost, 'menores_30').wronged, outcome(cost, '30_a_49').wronged];
  const [men, women] = [outcome(cost, 'hombres').wronged, outcome(cost, 'mujeres').wronged];
  const gap = (a: number, b: number) => Math.round(Math.abs(a - b) * 100);
  const fair = es
    ? `Entre hombres y mujeres que sí pagan, la diferencia es de ${gap(men, women)} puntos. Entre menores de 30 y de 30 a 49, de ${gap(young, mid)}. El modelo no vio ni el sexo ni la edad.`
    : `Between men and women who do pay, the gap is ${gap(men, women)} points. Between under 30 and 30 to 49, it is ${gap(young, mid)}. The model saw neither sex nor age.`;
  return {
    kpis,
    fair,
    table: `<table><thead><tr><td></td><th scope="col">${es ? 'Aprobados' : 'Approved'}</th><th scope="col">${es ? 'Buenos rechazados' : 'Good clients rejected'}</th></tr></thead><tbody>${rows}</tbody></table>`,
  };
}

/** De cada 100 clientes en cada tramo, cuántos no pagaron, frente a lo que dijo el modelo. */
export function calibrationPlot(lang: Lang) {
  const es = lang === 'es';
  const W = 760;
  const H = 300;
  const B = 58;
  const L = 74;
  const max = 0.8;
  const step = (W - L) / calibration.length;
  const y = (v: number) => H - B - (v / max) * (H - B - 16);
  const grid = [0, 0.4, 0.8]
    .map(
      (v) =>
        `<line class="axis" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 10}" y="${y(v) + 5}" text-anchor="end">${pct(v, lang)}</text>`,
    )
    .join('');
  const f = (n: number) => String(Math.round(n * 1000) / 10).replace('.', es ? ',' : '.');
  const marks = calibration
    .map(([a, b, n, said, real], i) => {
      const x = L + i * step;
      const name = i === 0 ? `<${f(b)}` : b === 1 ? `>${f(a)}` : `${f(a)}–${f(b)}`;
      const tip = es
        ? `${int(n, lang)} clientes: el modelo dijo ${f(said)} %, no pagó ${f(real)} %`
        : `${int(n, lang)} clients: the model said ${f(said)}%, ${f(real)}% did not pay`;
      return `<rect class="bar" x="${x + 6}" y="${y(real)}" width="${step - 12}" height="${H - B - y(real)}" rx="3"/><circle class="dot said" cx="${x + step / 2}" cy="${y(said)}" r="7"/><text x="${x + step / 2}" y="${H - B + 24}" text-anchor="middle">${name.replace('<', '&lt;').replace('>', '&gt;')}</text><rect class="hit" data-tip="${tip}" x="${x}" y="0" width="${step}" height="${H}"/>`;
    })
    .join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${es ? 'Riesgo calculado y clientes que no pagaron, por tramo' : 'Estimated risk and clients who did not pay, by band'}">${grid}${marks}<text x="${(L + W) / 2}" y="${H - 6}" text-anchor="middle">${es ? 'Riesgo que calculó el modelo (%)' : 'Risk estimated by the model (%)'}</text></svg>`;
}
