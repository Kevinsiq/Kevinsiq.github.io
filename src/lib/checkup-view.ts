/** Textos y dibujo del diagnóstico de ventas. Lo usan el build (ejemplo) y el navegador. */
import type { Checkup, Field } from './checkup';
import { fmt, pctAbs } from './lab-demo';
import type { Lang } from '../i18n/ui';

export const checkupText = {
  es: {
    title: 'Diagnóstico de ventas',
    sample: 'Datos de ejemplo',
    yours: 'Tu archivo',
    upload: 'Probar con mi Excel',
    template: 'Descargar plantilla',
    back: 'Volver al ejemplo',
    privacy: 'Tu archivo se lee en este navegador. No se sube ni se guarda en ningún lado.',
    needs:
      'Sirve un .xlsx o .csv con una fila por venta. Necesita fecha y total; con producto y cliente dice más.',
    columns: 'Reconocí estas columnas. Corrige las que no correspondan:',
    none: 'No tengo',
    fields: {
      date: 'Fecha',
      amount: 'Total de la venta',
      qty: 'Cantidad',
      price: 'Precio unitario',
      product: 'Producto',
      customer: 'Cliente',
    } as Record<Field, string>,
    chart: 'Ventas por mes',
    chartNote: 'La barra punteada es la estimación. Los meses incompletos salen más claros.',
    productsTitle: 'Productos que cambiaron',
    customersTitle: 'Clientes que no han vuelto',
    nextTitle: 'Próximo mes',
    file: 'plantilla-ventas.csv',
    reading: 'Leyendo tu archivo…',
    errors: {
      type: 'Solo puedo leer .xlsx y .csv. Si tu archivo es .xls, guárdalo como .xlsx desde Excel.',
      size: 'El archivo pesa más de 10 MB. Prueba con menos meses.',
      read: 'No pude leer el archivo. Revisa que se abra bien en Excel y que no tenga contraseña.',
      columns: 'Elige la columna de la fecha y la del total (o cantidad y precio).',
      empty: 'No encontré ventas con fecha y total en esas columnas. Revisa cuáles elegiste.',
    },
  },
  en: {
    title: 'Sales checkup',
    sample: 'Sample data',
    yours: 'Your file',
    upload: 'Try my Excel file',
    template: 'Download template',
    back: 'Back to the sample',
    privacy: 'Your file is read in this browser. It is not uploaded or stored anywhere.',
    needs:
      'Use an .xlsx or .csv with one row per sale. It needs a date and a total; product and customer add more.',
    columns: 'I recognized these columns. Fix any that are wrong:',
    none: 'Not available',
    fields: {
      date: 'Date',
      amount: 'Sale total',
      qty: 'Quantity',
      price: 'Unit price',
      product: 'Product',
      customer: 'Customer',
    } as Record<Field, string>,
    chart: 'Sales by month',
    chartNote: 'The dashed bar is the estimate. Incomplete months are lighter.',
    productsTitle: 'Products that changed',
    customersTitle: 'Customers who have not returned',
    nextTitle: 'Next month',
    file: 'sales-template.csv',
    reading: 'Reading your file…',
    errors: {
      type: 'I can only read .xlsx and .csv. If your file is .xls, save it as .xlsx from Excel.',
      size: 'The file is larger than 10 MB. Try fewer months.',
      read: 'I could not read the file. Check that it opens in Excel and has no password.',
      columns: 'Choose the date column and the total column (or quantity and price).',
      empty: 'I found no sales with a date and a total in those columns. Check your selection.',
    },
  },
};

/** Los nombres vienen del archivo de la persona: siempre se escapan. */
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const short = (s: string) => esc(s.length > 42 ? `${s.slice(0, 40)}…` : s);

export function render(lang: Lang, a: Checkup, ignored: number) {
  const es = lang === 'es';
  const locale = es ? 'es-EC' : 'en-US';
  const money = (v: number) =>
    `${v < 0 ? '−' : ''}$${fmt(lang, Math.abs(v), Math.abs(v) < 100 ? 2 : 0)}`;
  const pct = (v: number) => pctAbs(lang, Math.abs(v), 0);
  const month = (m: number, style: 'long' | 'short', year = false) =>
    new Intl.DateTimeFormat(locale, {
      month: style,
      ...(year ? { year: 'numeric' } : {}),
      timeZone: 'UTC',
    }).format(Date.UTC(Math.floor(m / 12), m % 12));
  const day = (t: number) =>
    new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(t);
  const lastMonth = a.first + a.to - 1;
  const nextMonth = lastMonth + 1;
  const { last, prev, yearAgo, next } = a;
  const change = last !== undefined && prev ? last / prev - 1 : undefined;
  const yearly = last !== undefined && yearAgo ? last / yearAgo - 1 : undefined;
  const verb = (v: number) =>
    Math.abs(v) < 0.005
      ? es
        ? 'quedaron igual que'
        : 'were level with'
      : es
        ? `${v > 0 ? 'subieron' : 'bajaron'} ${pct(v)} frente a`
        : `${v > 0 ? 'rose' : 'fell'} ${pct(v)} versus`;

  // Conclusión: qué pasó y dónde mirar primero.
  let insight: string;
  if (change === undefined)
    insight = es
      ? `Sumé ${money(a.total)} en ventas. Con dos meses completos podré decirte si suben o bajan.`
      : `I added up ${money(a.total)} in sales. With two complete months I can tell you if they rise or fall.`;
  else {
    insight = es
      ? `En ${month(lastMonth, 'long')} tus ventas ${verb(change)} ${month(lastMonth - 1, 'long')}.`
      : `In ${month(lastMonth, 'long')} your sales ${verb(change)} ${month(lastMonth - 1, 'long')}.`;
    const worst = a.falling[0];
    if (a.lostCount > 0)
      insight += es
        ? ` ${a.lostCount === 1 ? 'Un cliente frecuente lleva' : `${a.lostCount} clientes frecuentes llevan`} más tiempo de lo normal sin comprar.`
        : ` ${a.lostCount === 1 ? 'One regular customer has' : `${a.lostCount} regular customers have`} been away longer than usual.`;
    if (worst)
      insight += es
        ? ` ${short(worst.name)} es lo que más cae.`
        : ` ${short(worst.name)} is falling the most.`;
  }

  const card = (k: string, v: string, sub: string) =>
    `<div><dt>${k}</dt><dd>${v}</dd><dd class="sub">${sub}</dd></div>`;
  const kpis = [
    card(
      es ? 'Ventas del archivo' : 'Sales in the file',
      money(a.total),
      `${day(a.start)} – ${day(a.end)}`,
    ),
    last === undefined
      ? ''
      : card(
          es ? `Ventas de ${month(lastMonth, 'long')}` : `${month(lastMonth, 'long')} sales`,
          money(last),
          yearly === undefined
            ? es
              ? 'último mes completo'
              : 'last complete month'
            : `${yearly >= 0 ? '+' : '−'}${pct(yearly)} ${es ? 'frente a hace un año' : 'versus a year ago'}`,
        ),
    card(
      es ? 'Venta promedio' : 'Average sale',
      money(a.total / a.rows),
      es ? `${fmt(lang, a.rows)} filas` : `${fmt(lang, a.rows)} rows`,
    ),
    next
      ? card(
          es ? `Estimado de ${month(nextMonth, 'long')}` : `${month(nextMonth, 'long')} estimate`,
          money(next.value),
          es ? `error típico: ${pct(next.error)}` : `typical error: ${pct(next.error)}`,
        )
      : '',
  ].join('');

  // Barras por mes (hasta 18) y la estimación del siguiente.
  const W = 720;
  const H = 260;
  const pad = { top: 22, right: 8, bottom: 28, left: 8 };
  const skip = Math.max(0, a.months.length - 18);
  const bars = a.months.slice(skip).map((v, i) => {
    const at = i + skip;
    return { v, m: a.first + at, partial: at < a.from || at >= a.to, guess: false };
  });
  // Si el mes estimado ya empezó, la estimación va al lado de lo vendido hasta ahora.
  if (next) bars.push({ v: next.value, m: nextMonth, partial: false, guess: true });
  const max = Math.max(1, ...bars.map((b) => b.v));
  const step = (W - pad.left - pad.right) / bars.length;
  const width = Math.min(48, step * 0.72);
  const base = H - pad.bottom;
  const every = bars.length > 12 ? 2 : 1;
  const chart = bars
    .map((b, i) => {
      const h = (Math.max(0, b.v) / max) * (base - pad.top);
      const x = pad.left + i * step + (step - width) / 2;
      const kind = b.guess ? ' guess' : b.partial ? ' partial' : '';
      const note = b.guess
        ? es
          ? ' (estimado)'
          : ' (estimate)'
        : b.partial
          ? es
            ? ' (incompleto)'
            : ' (incomplete)'
          : '';
      const label =
        (bars.length - 1 - i) % every === 0
          ? `<text x="${(x + width / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${month(b.m, 'short').replace('.', '')}</text>`
          : '';
      return `<g data-tip="${month(b.m, 'long', true)}${note}: ${money(b.v)}"><rect class="hit" x="${(pad.left + i * step).toFixed(1)}" y="0" width="${step.toFixed(1)}" height="${base}"/><rect class="bar${kind}" x="${x.toFixed(1)}" y="${(base - h).toFixed(1)}" width="${width.toFixed(1)}" height="${h.toFixed(1)}" rx="3"/>${label}</g>`;
    })
    .join('');
  const alt = es
    ? `Ventas por mes, de ${month(bars[0]!.m, 'long', true)} a ${month(a.first + a.months.length - 1, 'long', true)}.`
    : `Sales by month, from ${month(bars[0]!.m, 'long', true)} to ${month(a.first + a.months.length - 1, 'long', true)}.`;
  const trend = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${alt}">${chart}<line class="axis" x1="0" x2="${W}" y1="${base}" y2="${base}"/></svg>`;

  const row = (name: string, value: string, note: string) =>
    `<li><span>${short(name)}<small>${note}</small></span><strong>${value}</strong></li>`;
  const empty = (s: string) => `<li class="none">${s}</li>`;
  const span = es
    ? a.window === 1
      ? 'el mes anterior'
      : `los ${a.window} meses anteriores`
    : a.window === 1
      ? 'the previous month'
      : `the previous ${a.window} months`;
  const products = !a.hasProducts
    ? empty(
        es
          ? 'Agrega una columna de producto para ver cuáles suben y cuáles caen.'
          : 'Add a product column to see which ones rise and fall.',
      )
    : a.window === 0
      ? empty(
          es
            ? 'Hacen falta dos meses completos para comparar.'
            : 'Two complete months are needed to compare.',
        )
      : [...a.falling, ...a.rising]
          .map((p) =>
            row(
              p.name,
              `${p.diff > 0 ? '+' : ''}${money(p.diff)}`,
              `${money(p.before)} → ${money(p.now)}, ${es ? 'frente a' : 'versus'} ${span}`,
            ),
          )
          .join('') ||
        empty(
          es
            ? 'No hay cambios entre los dos periodos.'
            : 'Nothing changed between the two periods.',
        );
  const customers =
    a.customers === 0
      ? empty(
          es
            ? 'Agrega una columna de cliente para saber quién dejó de comprar.'
            : 'Add a customer column to know who stopped buying.',
        )
      : a.lost
          .map((c) =>
            row(
              c.name,
              es ? `${fmt(lang, c.days)} días` : `${fmt(lang, c.days)} days`,
              es
                ? `solía volver ${c.usual === 1 ? 'a diario' : `cada ${fmt(lang, c.usual)} días`} y gastó ${money(c.spent)}`
                : `used to return ${c.usual === 1 ? 'daily' : `every ${fmt(lang, c.usual)} days`} and spent ${money(c.spent)}`,
            ),
          )
          .join('') ||
        empty(
          es
            ? 'Ningún cliente frecuente se ha ausentado más de lo normal.'
            : 'No regular customer has been away longer than usual.',
        );

  const outlook = next
    ? es
      ? `Estimo ${money(next.value)} para ${month(nextMonth, 'long')}, con ${
          next.method === 'recent'
            ? 'el promedio de los últimos tres meses'
            : 'el mismo mes del año pasado, ajustado por tu crecimiento'
        }. Lo probé en ${next.tests} meses ya conocidos y falló en promedio ${pct(next.error)}. Es un punto de partida: no sabe de promociones, feriados ni quiebres de stock.`
      : `I estimate ${money(next.value)} for ${month(nextMonth, 'long')}, using ${
          next.method === 'recent'
            ? 'the average of the last three months'
            : 'the same month last year, adjusted for your growth'
        }. I tested it on ${next.tests} known months and it missed by ${pct(next.error)} on average. It is a starting point: it does not know about promotions, holidays or stockouts.`
    : es
      ? 'Con seis meses completos puedo estimar el siguiente y decirte cuánto suele fallar la estimación.'
      : 'With six complete months I can estimate the next one and tell you how wrong it tends to be.';
  const quality =
    ignored > 0
      ? es
        ? `No usé ${fmt(lang, ignored)} ${ignored === 1 ? 'fila' : 'filas'} sin fecha o total claros.`
        : `I skipped ${fmt(lang, ignored)} ${ignored === 1 ? 'row' : 'rows'} without a clear date or total.`
      : '';

  return { insight, kpis, trend, products, customers, outlook, quality };
}
