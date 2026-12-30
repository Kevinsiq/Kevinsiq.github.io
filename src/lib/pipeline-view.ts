/** Textos, tablas y gráfica del demo del pipeline. Los usan el build y el navegador. */
import { bronze, cleanRow, files, rules, run, type Row, type Rule } from './pipeline';
import type { Lang } from '../i18n/ui';

export const stages = ['origen', 'bronze', 'silver', 'gold'] as const;
export type Stage = (typeof stages)[number];

const all = new Set<Rule>(rules);
const right = run(all);
const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const money = (n: number, lang: Lang, digits = 0) =>
  `$${n.toLocaleString(lang === 'es' ? 'es-EC' : 'en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: 'always' } as Intl.NumberFormatOptions)}`;
const int = (n: number, lang: Lang) =>
  n.toLocaleString(lang === 'es' ? 'es-EC' : 'en-US', {
    useGrouping: 'always',
  } as Intl.NumberFormatOptions);

export const ruleText: Record<Lang, Record<Rule, [string, string]>> = {
  es: {
    repetidas: ['Quitar ventas repetidas', 'La tienda reenvió abril completo.'],
    fechas: ['Leer bien las fechas', '05/03 es 5 de marzo, no 3 de mayo.'],
    decimales: ['Leer la coma decimal', '8,50 es ocho con cincuenta, no 850.'],
    nombres: ['Unificar nombres', '«CAFE 500G» y «Café 500 g» son lo mismo.'],
    anuladas: ['Excluir ventas anuladas', 'Se registraron, pero no se cobraron.'],
    incompletas: ['Apartar lo incompleto', 'Sin cantidad, alguien debe revisarla.'],
  },
  en: {
    repetidas: ['Remove repeated sales', 'The store sent all of April twice.'],
    fechas: ['Read dates correctly', '05/03 is 5 March, not 3 May.'],
    decimales: ['Read the decimal comma', '8,50 is eight fifty, not 850.'],
    nombres: ['Unify names', '“CAFE 500G” and “Café 500 g” are the same.'],
    anuladas: ['Exclude voided sales', 'They were recorded but never charged.'],
    incompletas: ['Set incomplete rows aside', 'With no quantity, someone must check.'],
  },
};

export const stageText: Record<Lang, Record<Stage, [string, string]>> = {
  es: {
    origen: ['Origen', 'Tres archivos, dos formatos. La tienda usa coma y día/mes; la web, punto.'],
    bronze: [
      'Bronze',
      'Se copia todo tal como llegó, con el archivo de origen. Aquí no se corrige.',
    ],
    silver: ['Silver', 'Se limpia. Lo tachado es lo que llegó; al lado, cómo queda.'],
    gold: ['Gold', 'Listo para el reporte: una fila por producto.'],
  },
  en: {
    origen: [
      'Source',
      'Three files, two formats. The store uses commas and day/month; the web, points.',
    ],
    bronze: [
      'Bronze',
      'Everything is copied as it arrived, with its source file. Nothing is fixed here.',
    ],
    silver: ['Silver', 'Cleaning. What is crossed out is what arrived; next to it, the result.'],
    gold: ['Gold', 'Ready for the report: one row per product.'],
  },
};

/** Ocho filas que muestran cada problema; las mismas en bronze y silver para poder compararlas. */
const sample: Row[] = (() => {
  const store = (r: Row) => r.file === 'tienda.csv';
  const ok = (r: Row) => r.status.toLowerCase() !== 'anulada' && r.qty !== '';
  const day = (r: Row) => Number(r.date.slice(0, 2));
  const april = bronze.find((r) => r.file.includes('reenvio') && ok(r) && day(r) > 12)!;
  const picks = [
    bronze.find((r) => store(r) && ok(r) && /CAFE/.test(r.product) && day(r) < 13 && day(r) !== 1),
    bronze.find((r) => store(r) && ok(r) && /^te /.test(r.product) && day(r) > 12),
    bronze.find((r) => store(r) && ok(r) && /miel {2}/.test(r.product) && day(r) > 12),
    bronze.find((r) => store(r) && r.status === 'ANULADA'),
    bronze.find((r) => store(r) && r.qty === '' && r.status !== 'ANULADA'),
    bronze.find((r) => store(r) && r.id === april.id),
    april,
    bronze.find((r) => r.file === 'web.csv' && ok(r)),
  ];
  return picks.filter((r) => r !== undefined);
})();

const table = (head: string[], rows: string[][], numeric: number[] = []) => {
  const cls = (i: number) => (numeric.includes(i) ? ' class="num"' : '');
  return `<table><thead><tr>${head.map((h, i) => `<th scope="col"${cls(i)}>${h}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c, i) => `<td${cls(i)}>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
};

function stageTable(stage: Stage, lang: Lang, on: Set<Rule>) {
  const es = lang === 'es';
  if (stage === 'origen') {
    const what = es
      ? ['Ventas en el local', 'Abril, enviado otra vez', 'Pedidos en línea']
      : ['In-store sales', 'April, sent again', 'Online orders'];
    return table(
      es ? ['Archivo', 'Qué trae', 'Filas'] : ['File', 'What it holds', 'Rows'],
      files.map((f, i) => [`<code>${f.name}</code>`, what[i]!, int(f.count, lang)]),
      [2],
    );
  }
  if (stage === 'gold') {
    const r = run(on);
    const shown = r.products.slice(0, 8);
    const rest = r.products.length - shown.length;
    return (
      table(
        es ? ['Producto', 'Ventas'] : ['Product', 'Sales'],
        shown.map(([p, v]) => [esc(p), money(v, lang)]),
        [1],
      ) +
      (rest > 0
        ? `<p class="small">${es ? `Y ${rest} nombres más para los mismos seis productos.` : `And ${rest} more names for the same six products.`}</p>`
        : '')
    );
  }
  const head = es
    ? [
        'Venta',
        'Fecha',
        'Producto',
        'Cantidad',
        'Precio',
        stage === 'bronze' ? 'Archivo' : 'Resultado',
      ]
    : ['Sale', 'Date', 'Product', 'Quantity', 'Price', stage === 'bronze' ? 'File' : 'Result'];
  if (stage === 'bronze')
    return table(
      head,
      sample.map((r) => [
        r.id,
        r.date,
        esc(r.product),
        r.qty || '—',
        r.price,
        `<code>${r.file}</code>`,
      ]),
      [3, 4],
    );
  const seen = new Set<string>();
  const change = (a: string, b: string) =>
    a === b ? esc(a) : `<del>${esc(a || '—')}</del> <ins>${esc(b)}</ins>`;
  return table(
    head,
    sample.map((r) => {
      const again = seen.has(r.id);
      seen.add(r.id);
      const c = again && on.has('repetidas') ? 'repetida' : cleanRow(r, on);
      if (typeof c === 'string') {
        const why = {
          repetida: es ? 'Fuera: repetida' : 'Out: repeated',
          anulada: es ? 'Fuera: anulada' : 'Out: voided',
          incompleta: es ? 'Por revisar' : 'To review',
        }[c];
        return [r.id, r.date, esc(r.product), r.qty || '—', r.price, `<em>${why}</em>`];
      }
      return [
        r.id,
        change(r.date, c.date),
        change(r.product, c.product),
        change(r.qty, String(c.qty)),
        change(r.price, c.price.toFixed(r.price.includes(',') && !on.has('decimales') ? 0 : 2)),
        money(c.qty * c.price, lang, 2),
      ];
    }),
    [3, 4, 5],
  );
}

function chart(lang: Lang, now: Map<string, number>, off: boolean) {
  const months = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`);
  const W = 760;
  const H = 260;
  const B = 34;
  const max = Math.max(...months.map((m) => Math.max(now.get(m) ?? 0, right.months.get(m) ?? 0)));
  const step = W / 12;
  const y = (v: number) => (v / max) * (H - B - 14);
  const name = (i: number) =>
    new Date(2026, i, 15).toLocaleDateString(lang === 'es' ? 'es-EC' : 'en-US', { month: 'short' });
  const label = { es: ['correcto', 'tu reporte'], en: ['correct', 'your report'] }[lang];
  const marks = months.map((m, i) => {
    const [a, b] = [right.months.get(m) ?? 0, now.get(m) ?? 0];
    const x = i * step + 5;
    const w = off ? step / 2 - 6 : step - 10;
    const bar = (v: number, at: number, cls: string) =>
      v > 0
        ? `<rect class="bar ${cls}" x="${at.toFixed(1)}" y="${(H - B - y(v)).toFixed(1)}" width="${w.toFixed(1)}" height="${y(v).toFixed(1)}" rx="3"/>`
        : '';
    const tip = `${name(i)}: ${label[0]} ${money(a, lang)}${off ? `, ${label[1]} ${money(b, lang)}` : ''}`;
    return `${bar(a, x, '')}${off ? bar(b, x + w + 2, 'over') : ''}<text x="${(i + 0.5) * step}" y="${H - 10}" text-anchor="middle">${name(i)}</text><rect class="hit" data-tip="${tip}" x="${i * step}" y="0" width="${step}" height="${H}"/>`;
  });
  const title =
    lang === 'es'
      ? 'Ventas por mes: correctas y de tu reporte'
      : 'Sales per month: correct and yours';
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}"><line class="axis" x1="0" x2="${W}" y1="${H - B}" y2="${H - B}"/>${marks.join('')}</svg>`;
}

export function view(lang: Lang, stage: Stage, on: Set<Rule>) {
  const es = lang === 'es';
  const r = run(on);
  const off = rules.filter((x) => !on.has(x));
  const diff = r.total - right.total;
  const times = r.total / right.total;
  const extra = [...r.months.keys()].filter((m) => !right.months.has(m));
  const strayed = extra.reduce((s, m) => s + r.months.get(m)!, 0);
  const names = r.products.length;
  const n1 = (n: number) =>
    n.toLocaleString(es ? 'es-EC' : 'en-US', {
      maximumFractionDigits: 1,
      minimumFractionDigits: 1,
    });

  let insight: string;
  if (off.length === 0) {
    const none = run(new Set()).total / right.total;
    insight = es
      ? `Se vendió ${money(right.total, lang)}. Sin limpiar, el reporte diría ${n1(none)} veces esa cifra.`
      : `Sales were ${money(right.total, lang)}. Uncleaned, the report would say ${n1(none)} times that.`;
  } else if (times > 1.5)
    insight = es
      ? `Tu reporte dice ${money(r.total, lang)}: ${n1(times)} veces la venta correcta.`
      : `Your report says ${money(r.total, lang)}: ${n1(times)} times the correct sales.`;
  else if (off.length === 1 && off[0] === 'incompletas')
    insight = es
      ? `Tu reporte suma ${money(diff, lang)} que alguien rellenó sin comprobar.`
      : `Your report adds ${money(diff, lang)} that someone filled in without checking.`;
  else if (Math.abs(diff) >= 1)
    insight = es
      ? `Tu reporte dice ${money(r.total, lang)}: ${money(diff, lang)} que no existen.`
      : `Your report says ${money(r.total, lang)}: ${money(diff, lang)} that do not exist.`;
  else if (strayed > 0)
    insight = es
      ? `El total está bien, pero ${money(strayed, lang)} cayeron en meses que aún no llegan.`
      : `The total is right, but ${money(strayed, lang)} landed in months that have not happened yet.`;
  else
    insight = es
      ? `El total está bien, pero seis productos aparecen con ${names} nombres.`
      : `The total is right, but six products show up under ${names} names.`;

  const kpi = (k: string, v: string, sub: string) =>
    `<div><dt>${k}</dt><dd>${v}</dd><dd class="sub">${sub}</dd></div>`;
  const kpis = [
    kpi(
      es ? 'Ventas en el reporte' : 'Sales in the report',
      money(r.total, lang),
      off.length === 0
        ? es
          ? 'con las seis reglas'
          : 'with all six rules'
        : es
          ? `lo correcto: ${money(right.total, lang)}`
          : `correct: ${money(right.total, lang)}`,
    ),
    kpi(
      es ? 'Productos distintos' : 'Distinct products',
      String(names),
      es ? 'en la tienda hay 6' : 'the store has 6',
    ),
    kpi(
      es ? 'Filas descartadas' : 'Rows dropped',
      String(r.out.repetida + r.out.anulada),
      es
        ? `${r.out.repetida} repetidas y ${r.out.anulada} anuladas`
        : `${r.out.repetida} repeated and ${r.out.anulada} voided`,
    ),
    kpi(
      es ? 'Por revisar' : 'To review',
      String(r.out.incompleta),
      es ? 'apartadas, no borradas' : 'set aside, not deleted',
    ),
  ].join('');
  const counts: Record<Stage, string> = {
    origen: es ? '3 archivos' : '3 files',
    bronze: `${int(bronze.length, lang)} ${es ? 'filas' : 'rows'}`,
    silver: `${int(r.sales.length, lang)} ${es ? 'ventas' : 'sales'}`,
    gold: `${names} ${es ? 'productos' : 'products'}`,
  };
  return {
    insight,
    kpis,
    plot: chart(lang, r.months, off.length > 0),
    table: stageTable(stage, lang, on),
    about: stageText[lang][stage][1],
    counts,
    off: off.length > 0,
  };
}
