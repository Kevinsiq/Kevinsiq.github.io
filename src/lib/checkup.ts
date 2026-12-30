/**
 * Diagnóstico de ventas de Kobalytics: cálculo puro, sin pantalla ni red.
 * Lee una tabla (Excel o CSV), reconoce las columnas y resume las ventas.
 * Todo corre en el navegador de quien lo usa: el archivo no se envía a ningún lado.
 */
export type Cell = string | number | boolean | Date | null | undefined;
export type Table = Cell[][];

export const fields = ['date', 'amount', 'qty', 'price', 'product', 'customer'] as const;
export type Field = (typeof fields)[number];
/** Índice de columna por campo; -1 = no hay. */
export type Mapping = Record<Field, number>;

export interface Sale {
  /** Día en UTC (ms). */
  date: number;
  amount: number;
  product: string;
  customer: string;
}

const DAY = 864e5;
export const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/** Número escrito a mano: «$1.234,50», «1,234.50», «12,5», «(30)». NaN si no lo es. */
export function toNumber(v: Cell): number {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string') return NaN;
  let s = v.replace(/[\s\u00a0$€]|USD|US/gi, '');
  const negative = /^\(.*\)$/.test(s) || s.startsWith('-');
  s = s.replace(/[()-]/g, '');
  if (!/^\d[\d.,]*$|^[.,]\d+$/.test(s)) return NaN;
  const last = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  if (last >= 0) {
    const sep = s[last]!;
    const both = s.includes('.') && s.includes(',');
    const once = s.indexOf(sep) === last;
    // Un solo separador seguido de tres cifras («1.250») se lee como miles.
    const decimal = both ? once : once && s.length - last - 1 !== 3;
    s = decimal
      ? `${s.slice(0, last).replace(/[.,]/g, '')}.${s.slice(last + 1)}`
      : s.replace(/[.,]/g, '');
  }
  return negative ? -Number(s) : Number(s);
}

const utc = (y: number, m: number, d: number) => {
  const year = y < 100 ? 2000 + y : y;
  const t = Date.UTC(year, m - 1, d);
  const ok = year > 1990 && year < 2100 && new Date(t).getUTCMonth() === m - 1;
  return ok ? t : NaN;
};

/** Fecha de Excel, ISO o con barras. `monthFirst` = mes/día/año. */
export function toDate(v: Cell, monthFirst = false): number {
  if (v instanceof Date) return Math.floor(v.getTime() / DAY) * DAY;
  // Número de serie de Excel (1995 a 2064), cuando la celda no tiene formato de fecha.
  if (typeof v === 'number') return v > 34700 && v < 60300 ? (Math.floor(v) - 25569) * DAY : NaN;
  if (typeof v !== 'string') return NaN;
  const s = v.trim();
  let m = /^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?(?!\d)/.exec(s);
  if (m) return utc(+m[1]!, +m[2]!, m[3] ? +m[3] : 1);
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(s);
  if (!m) return NaN;
  return monthFirst ? utc(+m[3]!, +m[1]!, +m[2]!) : utc(+m[3]!, +m[2]!, +m[1]!);
}

/** ¿Las fechas vienen como mes/día? Solo si alguna no puede ser día/mes y ninguna lo contradice. */
function isMonthFirst(cells: Cell[]) {
  let month = 0;
  let day = 0;
  for (const c of cells) {
    const m = typeof c === 'string' && /^\s*(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/.exec(c);
    if (!m) continue;
    if (+m[2]! > 12) month++;
    if (+m[1]! > 12) day++;
  }
  return month > day;
}

/** CSV con coma, punto y coma o tabulación, y comillas. */
export function parseCsv(text: string): Table {
  const src = text.replace(/^\ufeff/, '');
  const head = src.slice(0, src.search(/[\r\n]|$/));
  const sep = [';', '\t', ','].sort((a, b) => head.split(b).length - head.split(a).length)[0]!;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i <= src.length; i++) {
    const ch = src[i];
    if (quoted && ch !== undefined) {
      if (ch !== '"') cell += ch;
      else if (src[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r' || ch === undefined) {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }
  return rows;
}

const names: Record<Field, RegExp[]> = {
  date: [/^fecha/, /^date/, /fecha|date/, /^(dia|day|mes|month)$/],
  amount: [
    /^(total|venta total|ventas? totales|monto|importe|total venta|valor total|amount|revenue)/,
    /total|importe|monto|ingreso/,
    /^(ventas?|valor|sales?|subtotal)/,
  ],
  qty: [/^(cant|qty|quantity|unidades|units)/, /cantidad|unidades/],
  price: [/precio|price|valor unit|p\. ?unit|^pvp/],
  product: [
    /^(producto|articulo|product|item|servicio)/,
    /produc|articulo|item|descripcion|servicio/,
  ],
  customer: [/^(cliente|customer|comprador|razon social)/, /client|customer|razon social/],
};
const isCode = /^(id|cod|codigo|nro|num|ruc|cedula)\b|_id$| id$/;

/** Fila de encabezados y columna de cada campo. */
export function detect(table: Table): { header: number; mapping: Mapping } {
  let header = 0;
  let best = -1;
  table.slice(0, 20).forEach((row, i) => {
    const texts = row.map((c) => (typeof c === 'string' ? plain(c) : ''));
    const hits = fields.filter((f) => texts.some((t) => t && names[f].some((r) => r.test(t))));
    if (hits.length > best) {
      best = hits.length;
      header = i;
    }
  });
  const heads = (table[header] ?? []).map((c) => plain(String(c ?? '')));
  const used = new Set<number>();
  const pick = (f: Field) => {
    for (const codes of [false, true])
      for (const r of names[f]) {
        const i = heads.findIndex((h, j) => !used.has(j) && r.test(h) && isCode.test(h) === codes);
        if (i >= 0) {
          used.add(i);
          return i;
        }
      }
    return -1;
  };
  const mapping = {} as Mapping;
  // El precio va antes que el total: «valor unitario» no es el total de la venta.
  for (const f of ['date', 'qty', 'price', 'amount', 'product', 'customer'] as const)
    mapping[f] = pick(f);
  // Sin encabezado de fecha: la columna que más se lee como fecha.
  if (mapping.date < 0) {
    const body = table.slice(header + 1, header + 60);
    const share = heads.map((_, j) => body.filter((r) => !isNaN(toDate(r[j]))).length);
    const max = Math.max(0, ...share);
    if (max > body.length / 2) mapping.date = share.indexOf(max);
  }
  return { header, mapping };
}

export function toSales(table: Table, header: number, map: Mapping) {
  const body = table.slice(header + 1).filter((r) => r.some((c) => c != null && c !== ''));
  const monthFirst = isMonthFirst(body.map((r) => r[map.date]));
  const sales: Sale[] = [];
  let ignored = 0;
  const label = (r: Cell[], i: number) => (i < 0 || r[i] == null ? '' : String(r[i]).trim());
  for (const r of body) {
    const date = toDate(r[map.date], monthFirst);
    const amount =
      map.amount >= 0
        ? toNumber(r[map.amount])
        : toNumber(r[map.price]) * (map.qty >= 0 ? toNumber(r[map.qty]) : 1);
    if (isNaN(date) || isNaN(amount)) {
      ignored++;
      continue;
    }
    sales.push({
      date,
      amount,
      product: label(r, map.product),
      customer: label(r, map.customer),
    });
  }
  return { sales, ignored };
}

const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
const monthOf = (t: number) => {
  const d = new Date(t);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
};
const lastDay = (month: number) => new Date(Date.UTC(Math.floor(month / 12), (month % 12) + 1, 0));
/** Ventas sin cliente identificado: no sirven para saber quién dejó de comprar. */
const anonymous = /consumidor final|^(varios|mostrador|sin nombre|publico|general|n\/?a|-)$/;

type Method = 'recent' | 'season';
const methods: Record<Method, { min: number; at: (y: number[], t: number) => number }> = {
  /** Promedio de los tres meses anteriores. */
  recent: { min: 3, at: (y, t) => sum(y.slice(t - 3, t)) / 3 },
  /** Mismo mes del año anterior, ajustado por el crecimiento de los últimos tres meses. */
  season: {
    min: 15,
    at: (y, t) => {
      const before = sum(y.slice(t - 15, t - 12));
      return before > 0 ? (y[t - 12]! * sum(y.slice(t - 3, t))) / before : NaN;
    },
  },
};

/** Pronóstico del mes siguiente, con el método que menos falló al probarlo mes a mes. */
export function forecast(y: number[]) {
  const n = y.length;
  let best: { method: Method; value: number; error: number; tests: number } | null = null;
  for (const [method, { min, at }] of Object.entries(methods) as [
    Method,
    typeof methods.recent,
  ][]) {
    const from = Math.max(min, n - 6);
    if (n - from < 3) continue;
    const months = Array.from({ length: n - from }, (_, i) => from + i);
    const error =
      sum(months.map((t) => Math.abs(y[t]! - at(y, t)))) / sum(months.map((t) => y[t]!));
    const value = at(y, n);
    if (!isFinite(error) || !isFinite(value) || error < 0) continue;
    if (!best || error < best.error) best = { method, value, error, tests: months.length };
  }
  return best;
}

export interface Change {
  name: string;
  before: number;
  now: number;
  diff: number;
}
export interface Lost {
  name: string;
  days: number;
  usual: number;
  spent: number;
}

export function analyze(sales: Sale[]) {
  const dates = sales.map((s) => s.date);
  const start = dates.reduce((a, b) => Math.min(a, b), Infinity);
  const end = dates.reduce((a, b) => Math.max(a, b), -Infinity);
  const first = monthOf(start);
  const months = Array.from({ length: monthOf(end) - first + 1 }, () => 0);
  for (const s of sales) months[monthOf(s.date) - first]! += s.amount;

  // Un mes a medias no se compara con uno completo.
  const from = new Date(start).getUTCDate() <= 3 ? 0 : 1;
  const complete = lastDay(monthOf(end)).getTime() - end <= 2 * DAY;
  const to = complete ? months.length : months.length - 1;
  const full = months.slice(from, Math.max(from, to));
  const lastIndex = to - 1;
  const last = full.at(-1);
  const prev = full.at(-2);
  const yearAgo = full.length > 12 ? full.at(-13) : undefined;

  // Productos: los últimos meses completos contra los inmediatamente anteriores.
  const window = Math.min(3, Math.floor(full.length / 2));
  const products = new Map<string, Change>();
  if (window > 0)
    for (const s of sales) {
      const back = lastIndex - (monthOf(s.date) - first);
      if (!s.product || back < 0 || back >= 2 * window) continue;
      const p = products.get(s.product) ?? { name: s.product, before: 0, now: 0, diff: 0 };
      if (back < window) p.now += s.amount;
      else p.before += s.amount;
      p.diff = p.now - p.before;
      products.set(s.product, p);
    }
  const changes = [...products.values()].sort((a, b) => a.diff - b.diff);

  // Clientes: nunca habían tardado tanto en volver, y es mucho más de lo que solían.
  const byCustomer = new Map<string, { days: Set<number>; spent: number }>();
  for (const s of sales) {
    if (!s.customer || anonymous.test(plain(s.customer))) continue;
    const c = byCustomer.get(s.customer) ?? { days: new Set<number>(), spent: 0 };
    if (s.amount > 0) c.days.add(s.date);
    c.spent += s.amount;
    byCustomer.set(s.customer, c);
  }
  const lost: Lost[] = [];
  for (const [name, c] of byCustomer) {
    const days = [...c.days].sort((a, b) => a - b);
    if (days.length < 3) continue;
    const gaps = days
      .slice(1)
      .map((d, i) => (d - days[i]!) / DAY)
      .sort((a, b) => a - b);
    const usual = gaps[Math.floor(gaps.length / 2)]!;
    const idle = (end - days.at(-1)!) / DAY;
    if (idle > Math.max(30, 2.5 * usual, gaps.at(-1)!))
      lost.push({ name, days: idle, usual, spent: c.spent });
  }
  lost.sort((a, b) => b.spent - a.spent);

  return {
    rows: sales.length,
    total: sum(sales.map((s) => s.amount)),
    start,
    end,
    /** Mes absoluto (año × 12 + mes) de la primera barra. */
    first,
    months,
    /** Rango [from, to) de meses completos dentro de `months`. */
    from,
    to,
    full: full.length,
    last,
    prev,
    yearAgo,
    window,
    falling: changes.filter((c) => c.diff < 0).slice(0, 3),
    rising: changes
      .filter((c) => c.diff > 0)
      .slice(-2)
      .reverse(),
    hasProducts: sales.some((s) => s.product),
    customers: byCustomer.size,
    lost: lost.slice(0, 5),
    lostCount: lost.length,
    next: forecast(full),
  };
}
export type Checkup = ReturnType<typeof analyze>;

// ---------- Ejemplo: tienda inventada, datos SINTÉTICOS con semilla fija ----------

const sampleText = {
  es: {
    head: ['Fecha', 'Cliente', 'Producto', 'Cantidad', 'Total'],
    products: ['Café molido', 'Pan artesanal', 'Queso fresco', 'Mermelada', 'Miel', 'Granola'],
    customer: 'Cliente',
  },
  en: {
    head: ['Date', 'Customer', 'Product', 'Quantity', 'Total'],
    products: ['Ground coffee', 'Artisan bread', 'Fresh cheese', 'Jam', 'Honey', 'Granola'],
    customer: 'Customer',
  },
};
const prices = [8.5, 3.2, 5.4, 4.1, 9, 6.3];

export function sampleTable(lang: 'es' | 'en'): Table {
  const t = sampleText[lang];
  let seed = 20261230;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const rows: Table = [t.head];
  const start = Date.UTC(2025, 5, 1);
  const days = (Date.UTC(2026, 11, 0) - start) / DAY;
  for (let d = 0; d <= days; d++) {
    const date = new Date(start + d * DAY);
    const busy = date.getUTCMonth() === 11 ? 1.5 : 1;
    for (let c = 1; c <= 32; c++) {
      // Dos clientes dejan de comprar: el diagnóstico debe encontrarlos.
      if ((c === 4 && d > days - 75) || (c === 11 && d > days - 58)) continue;
      if (random() > (0.05 + (c % 5) * 0.012) * busy) continue;
      const p = Math.floor(random() * 6);
      // El queso pierde ventas en los últimos tres meses y la granola gana.
      if (p === 2 && d > days - 91 && random() < 0.8) continue;
      const qty = 1 + Math.floor(random() * 6) + (p === 5 && d > days - 91 ? 4 : 0);
      rows.push([
        date.toISOString().slice(0, 10),
        `${t.customer} ${String(c).padStart(2, '0')}`,
        t.products[p],
        qty,
        Math.round(qty * prices[p]! * 100) / 100,
      ]);
    }
  }
  return rows;
}
