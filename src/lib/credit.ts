/** Riesgo de crédito: puntos de la tarjeta y resultados de prueba (riesgo-credito/modelo.py). */
import raw from '../data/credito-demo.json';
import type { Band } from './calibration';

export const factorIds = ['atraso', 'historial', 'pago', 'uso', 'limite'] as const;
export type Factor = (typeof factorIds)[number];
export type Client = Record<Factor, string>;
export const groupIds = ['hombres', 'mujeres', 'menores_30', '30_a_49', '50_o_mas'] as const;
export type Group = (typeof groupIds)[number] | 'todos';

const points = raw.factores as Record<Factor, Record<string, number>>;
export const options = (f: Factor) => Object.keys(points[f]);
/** Puntos del cliente promedio en cada factor: contra eso se explica cada caso. */
const average = Object.fromEntries(
  factorIds.map((f) => [
    f,
    Object.values(points[f]).reduce((s, v, i) => s + v * raw.peso[f][i]!, 0),
  ]),
) as Record<Factor, number>;

export const risk = (c: Client) => {
  const score = factorIds.reduce((s, f) => s + points[f][c[f]]!, raw.base);
  return 1 / (1 + Math.exp(-score));
};
/** Cuánto aleja cada hábito del cliente promedio (positivo = más riesgo). */
export const reasons = (c: Client) =>
  factorIds
    .map((f) => ({ factor: f, effect: points[f][c[f]]! - average[f] }))
    .sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));

/** Perder a un cliente cuesta lo que se gana con `cost` que pagan: conviene aprobar si el riesgo es menor. */
export const cutoff = (cost: number) => 1 / (1 + cost);

type Pair = [number, number];
const cuts = raw.cortes as unknown as Record<string, Record<Group, Pair>>;
const totals = raw.totales as unknown as Record<Group, Pair>;
export function outcome(cost: number, g: Group = 'todos') {
  const [good, bad] = cuts[cost]![g];
  const [allGood, allBad] = totals[g];
  return {
    approved: (good + bad) / (allGood + allBad),
    failed: good + bad ? bad / (good + bad) : 0,
    /** De los que sí pagan, a cuántos se les dice que no. */
    wronged: 1 - good / allGood,
    gain: good - cost * bad,
  };
}
export const simpleGain = (cost: number) => raw.simple[0]! - cost * raw.simple[1]!;
export const tested = totals.todos[0] + totals.todos[1];
export const calibration = raw.calibracion as Band[];
