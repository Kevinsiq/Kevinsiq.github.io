/**
 * Descargas de las demos del Lab: los mismos datos SINTÉTICOS del tablero, en CSV.
 * /lab/datos/lotes.csv, semanas.csv y ventas.csv
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { csvSales, generateSales } from '../../../lib/sales-demo';
import { csvLotes, csvSemanas, generate } from '../../../lib/lab-demo';

export const getStaticPaths = (() => [
  { params: { file: 'lotes.csv' } },
  { params: { file: 'semanas.csv' } },
  { params: { file: 'ventas.csv' } },
]) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const body =
    params.file === 'ventas.csv'
      ? csvSales(generateSales())
      : params.file === 'lotes.csv'
        ? csvLotes(generate())
        : csvSemanas(generate());
  return new Response(`${body}\n`, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
};
