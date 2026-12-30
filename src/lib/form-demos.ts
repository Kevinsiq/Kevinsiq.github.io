/** Demos con pocos controles: caja, vigilancia de un modelo, tipos de clientes y compras juntas. */
import * as basket from './basket';
import * as cash from './cash';
import * as customers from './customers';
import * as monitor from './monitor';
import type { View } from './paste';
import type { Lang } from '../i18n/ui';

export type Values = Record<string, string>;
export interface Field {
  name: string;
  kind: 'number' | 'range' | 'choice' | 'select';
  label: string;
  value: string;
  min?: number;
  max?: number;
  step?: number;
  options?: [string, string][];
}
export type FormId = 'caja' | 'vigilar' | 'clientes' | 'canasta';
interface Demo {
  fields: (lang: Lang) => Field[];
  view: (lang: Lang, v: Values) => string | View;
}
export const demos: Record<FormId, Demo> = {
  caja: cash,
  vigilar: monitor,
  clientes: customers,
  canasta: basket,
};
export const defaults = (id: FormId, lang: Lang): Values =>
  Object.fromEntries(demos[id].fields(lang).map((f) => [f.name, f.value]));

export const titles: Record<Lang, Record<FormId, [string, string]>> = {
  es: {
    caja: ['Escribe tus números', 'Ejemplo inventado'],
    vigilar: ['Cambia algo y mira qué alarma suena', 'Datos inventados'],
    clientes: ['Elige un grupo de clientes', 'Datos reales, anónimos'],
    canasta: ['Elige un producto', 'Datos reales, anónimos'],
  },
  en: {
    caja: ['Enter your numbers', 'Invented example'],
    vigilar: ['Change something and see which alarm goes off', 'Invented data'],
    clientes: ['Pick a group of customers', 'Real, anonymous data'],
    canasta: ['Pick a product', 'Real, anonymous data'],
  },
};
