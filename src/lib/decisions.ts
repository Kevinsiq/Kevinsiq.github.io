/**
 * Cálculos de los demos de Kobalytics: inventario, promociones y tesis.
 * Funciones puras, sin red. Comprobadas contra SciPy.
 */

/** Inversa de la normal estándar (algoritmo de Acklam, error relativo < 1,2e-9). */
export function zOf(p: number): number {
  const a = [
    -39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716,
    2.506628277459239,
  ];
  const b = [
    -54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972,
    -13.28068155288572,
  ];
  const c = [
    -0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const poly = (k: number[], x: number) => k.reduce((s, v) => s * x + v, 0);
  if (p < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p));
    return poly(c, q) / (poly(d, q) * q + 1);
  }
  if (p > 1 - 0.02425) return -zOf(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return (poly(a, r) * q) / (poly(b, r) * r + 1);
}

// ---------- Inventario ----------

/** Números de una columna pegada desde Excel: uno por línea, o separados por espacio o «;». */
export function parseList(text: string): number[] {
  return text
    .split(/[\s;]+/)
    .filter(Boolean)
    .map((s) => Number(s.replace(',', '.')))
    .filter((n) => isFinite(n) && n >= 0);
}

export interface StockInput {
  sales: number[];
  stock: number;
  /** Días que tarda en llegar el pedido. */
  lead: number;
  /** Cada cuántos días se pide. */
  review: number;
  /** Probabilidad deseada de no quedarse sin producto (0–1). */
  service: number;
}

/**
 * Simula la demanda sorteando días reales del historial: no supone ninguna curva.
 * Semilla fija para que el mismo dato dé siempre la misma respuesta.
 */
function simulate(sales: number[], days: number, runs = 10000): number[] {
  let seed = 987654321;
  const random = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
  const totals = Array.from({ length: runs }, () => {
    let t = 0;
    for (let d = 0; d < days; d++) t += sales[Math.floor(random() * sales.length)]!;
    return t;
  });
  return totals.sort((a, b) => a - b);
}

export function stockPlan({ sales, stock, lead, review, service }: StockInput) {
  const mean = sales.reduce((a, b) => a + b, 0) / sales.length;
  const during = simulate(sales, lead);
  const cycle = simulate(sales, lead + review);
  const at = (v: number[], p: number) => v[Math.min(v.length - 1, Math.ceil(p * v.length) - 1)]!;
  /** Con esta cantidad, incluido lo que llegue, se cubre hasta el pedido siguiente. */
  const target = Math.ceil(at(cycle, service));
  return {
    mean,
    /** Avisa que toca pedir cuando el inventario baja de aquí. */
    reorder: Math.ceil(at(during, service)),
    target,
    order: Math.max(0, target - stock),
    /** Probabilidad de agotarse antes de que llegue un pedido hecho hoy. */
    risk: during.filter((t) => t > stock).length / during.length,
    daysLeft: mean > 0 ? stock / mean : Infinity,
    during,
  };
}

// ---------- Promociones ----------

/** Intervalo de Wilson para una proporción. */
export function wilson(x: number, n: number, z = 1.959964): [number, number] {
  const p = x / n;
  const k = z * z;
  const mid = (p + k / (2 * n)) / (1 + k / n);
  const half = (z / (1 + k / n)) * Math.sqrt((p * (1 - p)) / n + k / (4 * n * n));
  return [Math.max(0, mid - half), Math.min(1, mid + half)];
}

/**
 * Diferencia B − A con el intervalo de Newcombe (combina los de Wilson). La ganancia por persona
 * usa la misma idea, con cada proporción multiplicada por lo que deja una compra.
 */
export function compareRates(xa: number, na: number, xb: number, nb: number, ga = 1, gb = 1) {
  const a = xa / na;
  const b = xb / nb;
  const [la, ua] = wilson(xa, na);
  const [lb, ub] = wilson(xb, nb);
  const diff = b - a;
  const low = diff - Math.sqrt((b - lb) ** 2 + (ua - a) ** 2);
  const high = diff + Math.sqrt((ub - b) ** 2 + (a - la) ** 2);
  const profit = b * gb - a * ga;
  const profitLow = profit - Math.hypot(gb * (b - lb), ga * (ua - a));
  const profitHigh = profit + Math.hypot(gb * (ub - b), ga * (a - la));
  /** Personas por grupo para detectar esta misma diferencia (95 % de confianza, 80 % de potencia). */
  const z = zOf(0.975) + zOf(0.8);
  const needed =
    diff === 0 ? Infinity : Math.ceil((z * z * (a * (1 - a) + b * (1 - b))) / (diff * diff));
  const ciA: [number, number] = [la, ua];
  const ciB: [number, number] = [lb, ub];
  return { a, b, diff, low, high, ciA, ciB, profit, profitLow, profitHigh, needed };
}

// ---------- Tesis ----------

/** Muestra para estimar una proporción (p = 0,5), con corrección por población finita. */
export function surveySize(population: number | null, error: number, confidence: number) {
  const z = zOf(1 - (1 - confidence) / 2);
  const n0 = (z * z * 0.25) / (error * error);
  return Math.ceil(population ? n0 / (1 + (n0 - 1) / population) : n0);
}

export type Goal = 'compare' | 'paired' | 'relate' | 'predict';
export type Scale = 'number' | 'likert' | 'category';
export type Groups = '2' | '3';
export type TestId =
  | 'welch'
  | 'mannwhitney'
  | 'anova'
  | 'kruskal'
  | 'chi2'
  | 'pairedt'
  | 'wilcoxon'
  | 'rmanova'
  | 'friedman'
  | 'mcnemar'
  | 'cochran'
  | 'pearson'
  | 'spearman'
  | 'linear'
  | 'ordinal'
  | 'logistic';

/** Prueba principal y alternativa si no se cumplen los supuestos. */
export function chooseTest(
  goal: Goal,
  scale: Scale,
  groups: Groups,
): { main: TestId; alt?: TestId } {
  const two = groups === '2';
  if (goal === 'compare') {
    if (scale === 'category') return { main: 'chi2' };
    if (scale === 'likert') return { main: two ? 'mannwhitney' : 'kruskal' };
    return two ? { main: 'welch', alt: 'mannwhitney' } : { main: 'anova', alt: 'kruskal' };
  }
  if (goal === 'paired') {
    if (scale === 'category') return { main: two ? 'mcnemar' : 'cochran' };
    if (scale === 'likert') return { main: two ? 'wilcoxon' : 'friedman' };
    return two ? { main: 'pairedt', alt: 'wilcoxon' } : { main: 'rmanova', alt: 'friedman' };
  }
  if (goal === 'relate') {
    if (scale === 'category') return { main: 'chi2' };
    return scale === 'likert' ? { main: 'spearman' } : { main: 'pearson', alt: 'spearman' };
  }
  if (scale === 'category') return { main: 'logistic' };
  return scale === 'likert' ? { main: 'ordinal' } : { main: 'linear' };
}
