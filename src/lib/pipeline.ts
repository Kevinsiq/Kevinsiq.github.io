/**
 * Demo del pipeline: las mismas reglas que pipeline-ventas/pipeline.py, pero cada una se puede apagar
 * para ver cuánto cambia el reporte. Datos sintéticos (pipeline-ventas/generar.py).
 */
import raw from '../data/pipeline-demo.json';

export const rules = [
  'repetidas',
  'fechas',
  'decimales',
  'nombres',
  'anuladas',
  'incompletas',
] as const;
export type Rule = (typeof rules)[number];

export interface Row {
  id: string;
  date: string;
  product: string;
  qty: string;
  price: string;
  status: string;
  file: string;
}
export interface Clean {
  month: string;
  /** AAAA-MM-DD */
  date: string;
  product: string;
  qty: number;
  price: number;
}

export const files = Object.entries(raw.archivos).map(([name, rows]) => ({
  name,
  count: rows.length,
}));
export const bronze: Row[] = Object.entries(raw.archivos).flatMap(([file, rows]) =>
  (rows as string[][]).map(([id, date, product, qty, price, status]) => ({
    id: id!,
    date: date!,
    product: product!,
    qty: qty!,
    price: price!,
    status: status!,
    file,
  })),
);
/** Venta real, contando lo que nadie pudo leer: solo se conoce porque los datos son inventados. */
export const truth = raw.verdad;

const catalog = [
  'Café 500 g',
  'Café 250 g',
  'Chocolate 200 g',
  'Té verde 20 u',
  'Miel 350 g',
  'Taza',
];
const key = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f\s]/g, '')
    .toLowerCase();
const byKey = new Map(catalog.map((p) => [key(p), p]));

function isoDate(s: string, on: boolean) {
  if (/^\d{4}-/.test(s)) return s;
  const [a, b, y] = s.split('/') as [string, string, string];
  // Sin la regla se lee como en Estados Unidos (mes/día) siempre que se pueda: el error típico.
  return on || Number(a) > 12 ? `${y}-${b}-${a}` : `${y}-${a}-${b}`;
}

/** Una fila limpia, o el motivo por el que no pasa. */
export function cleanRow(r: Row, on: Set<Rule>): Clean | 'anulada' | 'incompleta' {
  if (on.has('anuladas') && r.status.toLowerCase() === 'anulada') return 'anulada';
  if (on.has('incompletas') && r.qty === '') return 'incompleta';
  const date = isoDate(r.date, on.has('fechas'));
  return {
    date,
    month: date.slice(0, 7),
    product: on.has('nombres') ? byKey.get(key(r.product))! : r.product,
    qty: r.qty === '' ? 1 : Number(r.qty),
    // Sin la regla, la coma se toma por separador de miles: 8,50 pasa a ser 850.
    price: Number(on.has('decimales') ? r.price.replace(',', '.') : r.price.replace(',', '')),
  };
}

export function run(on: Set<Rule>) {
  const seen = new Set<string>();
  const sales: Clean[] = [];
  const out = { repetida: 0, anulada: 0, incompleta: 0 };
  for (const r of bronze) {
    if (on.has('repetidas') && seen.has(r.id)) {
      out.repetida++;
      continue;
    }
    seen.add(r.id);
    const c = cleanRow(r, on);
    if (typeof c === 'string') out[c]++;
    else sales.push(c);
  }
  const sum = (by: (c: Clean) => string) => {
    const m = new Map<string, number>();
    for (const c of sales) m.set(by(c), (m.get(by(c)) ?? 0) + c.qty * c.price);
    return m;
  };
  return {
    sales,
    out,
    total: sales.reduce((s, c) => s + c.qty * c.price, 0),
    months: sum((c) => c.month),
    products: [...sum((c) => c.product)].sort((a, b) => b[1] - a[1]),
  };
}
