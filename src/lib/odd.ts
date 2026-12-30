/** ¿Qué pago es raro? Las mismas reglas que transacciones-raras/raras.py. */
import raw from '../data/raras-demo.json';
import { escapeHtml, kpi, num } from './format';
import type { View } from './paste';
import type { Lang } from '../i18n/ui';

export interface Payment {
  /** Días desde 1970. */
  day: number;
  who: string;
  amount: number;
}
export type Reason = 'finde' | 'doble' | 'monto' | 'nuevo';
const LIMIT = 4;
const DAY = 86400e3;

const sorted = (v: number[]) => [...v].sort((a, b) => a - b);
function quantile(v: number[], q: number) {
  const s = sorted(v);
  const p = q * (s.length - 1);
  const i = Math.floor(p);
  return s[i]! + (p - i) * ((s[i + 1] ?? s[i]!) - s[i]!);
}
const median = (v: number[]) => quantile(v, 0.5);
const weekend = (day: number) => [0, 6].includes(new Date(day * DAY).getUTCDay());

export function review(list: Payment[]) {
  const out = new Map<number, { why: Reason[]; usual?: number }>();
  const mark = (i: number, why: Reason, usual?: number) => {
    const o = out.get(i) ?? { why: [] };
    o.why.push(why);
    if (usual !== undefined) o.usual = usual;
    out.set(i, o);
  };
  const off = list.flatMap((p, i) => (weekend(p.day) ? [i] : []));
  if (list.length >= 30 && off.length <= 0.05 * list.length) off.forEach((i) => mark(i, 'finde'));
  const large = quantile(
    list.map((p) => p.amount),
    0.9,
  );
  const by = new Map<string, number[]>();
  list.forEach((p, i) => by.set(p.who, [...(by.get(p.who) ?? []), i]));
  for (const group of by.values()) {
    const ids = group.sort((a, b) => list[a]!.day - list[b]!.day || a - b);
    const gaps = ids.slice(1).map((i, k) => list[i]!.day - list[ids[k]!]!.day);
    // Dos pagos iguales más juntos de lo habitual en ese proveedor.
    const near = ids.length >= 4 ? Math.min(15, median(gaps) / 2) : 15;
    ids.forEach((i, k) => {
      if (
        ids
          .slice(0, k)
          .some((j) => list[j]!.amount === list[i]!.amount && list[i]!.day - list[j]!.day <= near)
      )
        mark(i, 'doble');
    });
    if (ids.length >= 8) {
      const x = ids.map((i) => Math.log(list[i]!.amount));
      const mid = median(x);
      const s = Math.max(1.4826 * median(x.map((q) => Math.abs(q - mid))), 0.05);
      ids.forEach((i, k) => {
        if (Math.abs((x[k]! - mid) / s) > LIMIT) mark(i, 'monto', Math.exp(mid));
      });
    }
    if (ids.length === 1 && list[ids[0]!]!.amount > large) mark(ids[0]!, 'nuevo');
  }
  return out;
}

/** 1.234,56 · 1,234.56 · 1234,5 · $90 */
function amountOf(t: string) {
  let s = t.replace(/[^\d.,-]/g, '');
  const last = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  if (last >= 0) {
    const both = s.includes('.') && s.includes(',');
    const many = s.split(s[last]!).length > 2;
    s =
      many || (!both && s.length - last === 4)
        ? s.replace(/[.,]/g, '')
        : `${s.slice(0, last).replace(/[.,]/g, '')}.${s.slice(last + 1)}`;
  }
  return s && /\d/.test(s) ? Number(s) : NaN;
}
function dayOf(t: string) {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t);
  const own = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/.exec(t);
  const [y, m, d] = iso
    ? [iso[1], iso[2], iso[3]].map(Number)
    : own
      ? [own[3], own[2], own[1]].map(Number)
      : [NaN, NaN, NaN];
  const at = Date.UTC(y!, m! - 1, d);
  return at === at && new Date(at).getUTCMonth() === m! - 1 ? at / DAY : NaN;
}

export const oddSample = () =>
  (raw.muestra as [string, string, number][]).map((r) => r.join('; ')).join('\n');

const texts: Record<Lang, Record<Reason, string>> = {
  es: {
    doble: 'Posible pago doble: el mismo monto al mismo proveedor, más pronto de lo habitual.',
    monto: 'Monto fuera de lo habitual para este proveedor.',
    finde: 'Pagado en fin de semana, cuando casi nunca se paga.',
    nuevo: 'Proveedor que aparece una sola vez y con un monto alto.',
  },
  en: {
    doble: 'Possible double payment: same amount to the same supplier, sooner than usual.',
    monto: 'Unusual amount for this supplier.',
    finde: 'Paid at the weekend, when payments are rare.',
    nuevo: 'Supplier that appears only once, with a large amount.',
  },
};

export function oddView(lang: Lang, text: string): string | View {
  const es = lang === 'es';
  const rows = text.split(/\r?\n/).filter((l) => l.trim());
  if (rows.length > 5000)
    return es ? 'Aquí caben hasta 5.000 pagos.' : 'Up to 5,000 payments fit here.';
  const list: Payment[] = [];
  let skipped = 0;
  rows.forEach((l, i) => {
    const c = l.split(/[;\t]/).map((q) => q.trim());
    const p = { day: dayOf(c[0] ?? ''), who: c[1] ?? '', amount: amountOf(c[2] ?? '') };
    if (p.day === p.day && p.who && p.amount > 0) list.push(p);
    else if (i) skipped++;
  });
  if (list.length < 10)
    return es
      ? 'Pega al menos 10 pagos con fecha, proveedor y monto, separados por punto y coma o copiados de Excel.'
      : 'Paste at least 10 payments with date, supplier and amount, separated by semicolons or copied from Excel.';
  const found = [...review(list)].sort((a, b) => list[b[0]]!.amount - list[a[0]]!.amount);
  const money = (x: number) => `$${num(x, lang, 2)}`;
  const date = (d: number) =>
    new Date(d * DAY).toLocaleDateString(es ? 'es-EC' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  const total = found.reduce((s, [i]) => s + list[i]!.amount, 0);
  return {
    insight: found.length
      ? es
        ? `Revisa ${found.length === 1 ? 'este pago' : `estos ${num(found.length, lang)} pagos`} antes que los otros ${num(list.length - found.length, lang)}.`
        : `Check ${found.length === 1 ? 'this payment' : `these ${num(found.length, lang)} payments`} before the other ${num(list.length - found.length, lang)}.`
      : es
        ? 'Ningún pago se sale de lo habitual con estas cuatro reglas.'
        : 'No payment stands out under these four rules.',
    about: es
      ? 'Raro no quiere decir fraude ni error. Quiere decir que vale la pena preguntar.'
      : 'Odd does not mean fraud or a mistake. It means it is worth asking.',
    kpis: [
      kpi(
        es ? 'Pagos leídos' : 'Payments read',
        num(list.length, lang),
        skipped
          ? es
            ? `${skipped === 1 ? '1 fila' : `${num(skipped, lang)} filas`} sin leer: revisa la fecha o el monto`
            : `${skipped === 1 ? '1 row' : `${num(skipped, lang)} rows`} not read: check the date or amount`
          : es
            ? 'todas las filas'
            : 'every row',
      ),
      kpi(
        es ? 'Por revisar' : 'To check',
        num(found.length, lang),
        es
          ? `${num((100 * found.length) / list.length, lang, 1)} de cada 100`
          : `${num((100 * found.length) / list.length, lang, 1)} out of 100`,
      ),
      kpi(
        es ? 'Dinero en esos pagos' : 'Money in those payments',
        money(total),
        es ? 'no es una pérdida: es lo que hay que mirar' : 'not a loss: it is what needs a look',
      ),
    ].join(''),
    cards: [
      {
        title: es ? 'Pagos para revisar' : 'Payments to check',
        wide: true,
        html: found.length
          ? `<ul class="issues plain">${found
              .slice(0, 50)
              .map(([i, o]) => {
                const p = list[i]!;
                return `<li class="grave"><div><p><b>${escapeHtml(p.who.slice(0, 60))}</b> · ${money(p.amount)} · ${date(p.day)}</p>${o.why.map((w) => `<p>${texts[lang][w]}${w === 'monto' ? ` ${es ? 'Lo normal' : 'Usual'}: ${money(o.usual!)}.` : ''}</p>`).join('')}</div></li>`;
              })
              .join(
                '',
              )}</ul>${found.length > 50 ? `<p class="small">${es ? 'Se muestran los 50 más grandes.' : 'Showing the 50 largest.'}</p>` : ''}`
          : `<p>${es ? 'Nada que mostrar.' : 'Nothing to show.'}</p>`,
      },
    ],
  };
}
