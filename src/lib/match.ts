/** Unir nombres repetidos: las mismas reglas que unir-nombres/unir.py. */
import raw from '../data/nombres-demo.json';

export const sampleNames = raw.nombres;
export const truth = raw.verdad;
/** [letras aceptadas, uniones correctas, repetidos encontrados], en 20 listas de prueba. */
export const curve = raw.curva as [number, number, number][];
export const MAX_NAMES = 800;

const short: Record<string, string> = {
  dist: 'distribuidora',
  com: 'comercial',
  ferret: 'ferreteria',
  farm: 'farmacia',
  imp: 'importadora',
};
const legal = /\b(s a( s)?|sas?|cia|ltda|compania|limitada)\b/g;

export function clean(name: string) {
  const words = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(legal, ' ')
    .split(' ')
    .filter(Boolean)
    .map((w) => short[w] ?? w);
  const plain = words.join('');
  const letters = new Uint8Array(36);
  for (const c of plain) letters[parseInt(c, 36)]!++;
  return {
    plain,
    letters,
    sorted: [...words].sort().join(''),
    digits: (words.join(' ').match(/\d+/g) ?? []).join('-'),
  };
}
type Clean = ReturnType<typeof clean>;

/**
 * Letras que hay que corregir para pasar de `a` a `b`; dos letras cambiadas de lugar cuentan una.
 * Deja de contar en cuanto pasa de `limit`: con cientos de nombres, eso evita que la página se trabe.
 */
function edits(a: string, b: string, limit: number) {
  const far = limit + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  let lowBefore = 0;
  for (let i = 1; i <= a.length; i++) {
    const row = new Array<number>(b.length + 1).fill(far);
    row[0] = i;
    let low = i;
    // Fuera de esta franja ya hay más de `limit` letras de diferencia.
    const end = Math.min(b.length, i + limit);
    for (let j = Math.max(1, i - limit); j <= end; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        v = Math.min(v, before[j - 2]! + 1);
      row[j] = v;
      if (v < low) low = v;
    }
    if (low > limit && lowBefore > limit) return Infinity;
    lowBefore = low;
    before = last;
    last = row;
  }
  return last[b.length]!;
}

/** Mínimo de correcciones posible, solo por las letras que sobran y faltan. */
function atLeast(a: Uint8Array, b: Uint8Array) {
  let more = 0;
  let less = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i]! - b[i]!;
    if (d > 0) more += d;
    else less -= d;
  }
  return Math.max(more, less);
}

/** Distancia si es de `most` o menos y de una letra por cada cuatro; si no, Infinity. */
function distance(a: Clean, b: Clean, most: number) {
  const size = Math.min(a.plain.length, b.plain.length);
  // Sin letras latinas no hay con qué comparar; números distintos son lugares distintos.
  if (size === 0 || a.digits !== b.digits) return Infinity;
  const limit = Math.min(most, Math.floor(size / 4));
  if (Math.abs(a.plain.length - b.plain.length) > limit) return Infinity;
  if (atLeast(a.letters, b.letters) > limit) return Infinity;
  const d = Math.min(edits(a.plain, b.plain, limit), edits(a.sorted, b.sorted, limit));
  return d <= limit ? d : Infinity;
}

export interface Pair {
  a: number;
  b: number;
  letters: number;
}

/** Todas las parejas con `most` letras o menos de diferencia. */
export function pairs(names: string[], most = 7): Pair[] {
  const c = names.map(clean);
  const out: Pair[] = [];
  for (let a = 0; a < c.length; a++)
    for (let b = a + 1; b < c.length; b++) {
      const letters = distance(c[a]!, c[b]!, most);
      if (letters <= most) out.push({ a, b, letters });
    }
  return out;
}

/** Une en cadena lo que necesita `limit` letras o menos. Devuelve los grupos y lo que quedó cerca. */
export function group(count: number, all: Pair[], limit: number) {
  const boss = Array.from({ length: count }, (_, i) => i);
  const root = (i: number) => {
    while (boss[i] !== i) i = boss[i]!;
    return i;
  };
  for (const p of all)
    if (p.letters <= limit) {
      const [x, y] = [root(p.a), root(p.b)];
      boss[Math.max(x, y)] = Math.min(x, y);
    }
  const groups = new Map<number, number[]>();
  for (let i = 0; i < count; i++) groups.set(root(i), [...(groups.get(root(i)) ?? []), i]);
  // Por revisar: grupos distintos que casi se unen. Una sola pareja por cada par de grupos.
  const near = new Map<string, Pair>();
  for (const p of all) {
    const [x, y] = [root(p.a), root(p.b)].sort((m, n) => m - n) as [number, number];
    if (x === y || p.letters > limit + 2) continue;
    const old = near.get(`${x}-${y}`);
    if (!old || p.letters < old.letters) near.set(`${x}-${y}`, p);
  }
  return {
    groups: [...groups.values()],
    review: [...near.values()].sort((m, n) => m.letters - n.letters),
  };
}
