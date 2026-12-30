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

/** Números de una columna pegada desde Excel: uno por línea, o separados por espacio o «;». */
export function parseList(text: string): number[] {
  return text
    .split(/[\s;]+/)
    .filter(Boolean)
    .map((s) => Number(s.replace(',', '.')))
    .filter((n) => isFinite(n) && n >= 0);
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
