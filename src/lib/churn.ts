/** Cálculos de «¿Le ganas al modelo?»: clientes reales y anónimos, con lo que el modelo pensó de cada uno. */
import raw from '../data/clientes-demo.json';

type Reason = 'a_tiempo' | 'a_frecuencia' | 'a_gasto' | 'a_resto';
export type Customer = Record<
  'p' | 'se_fue' | 'gasto' | 'dias' | 'compras' | 'ritmo' | 'unica' | Reason,
  number
>;
export const customers: Customer[] = raw.filas.map(
  (f) => Object.fromEntries(raw.columnas.map((c, i) => [c, f[i]])) as Customer,
);
export const auc = raw.auc;
export const reasons: Reason[] = ['a_tiempo', 'a_frecuencia', 'a_gasto', 'a_resto'];

const left = customers.filter((c) => c.se_fue);
const stayed = customers.filter((c) => !c.se_fue);

/** Un par: uno se fue y el otro volvió. `random` entre 0 y 1. */
export function pair(random: () => number): [Customer, Customer] {
  const pick = (v: Customer[]) => v[Math.floor(random() * v.length)]!;
  let a = pick(left);
  let b = pick(stayed);
  // Sin empates: el modelo tiene que poder elegir.
  while (a.p === b.p) [a, b] = [pick(left), pick(stayed)];
  return random() < 0.5 ? [a, b] : [b, a];
}

/** Grupo de hábitos que más pesó para que el modelo eligiera a `a` y no a `b`. */
export const mainReason = (a: Customer, b: Customer) =>
  reasons.reduce((x, r) => (a[r] - b[r] > a[x] - b[x] ? r : x));

const order = (score: (c: Customer) => number) =>
  [...customers].sort((a, b) => score(b) - score(a));
export const byModel = order((c) => c.p * Math.max(0, c.gasto));
const byRule = order((c) => c.dias * Math.max(0, c.gasto));
/** Gasto anual de quienes de verdad se fueron. */
export const atRisk = left.reduce((s, c) => s + c.gasto, 0);
const curve = (v: Customer[]) => {
  let t = 0;
  return [0, ...v.map((c) => (t += c.se_fue * c.gasto) / atRisk)];
};
export const modelCurve = curve(byModel);
export const ruleCurve = curve(byRule);
