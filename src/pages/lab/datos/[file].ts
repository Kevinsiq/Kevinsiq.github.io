/**
 * Descargas de la demo del Lab: los mismos datos SINTÉTICOS del tablero, en CSV.
 * /lab/datos/lotes.csv y /lab/datos/semanas.csv
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { csvLotes, csvSemanas, generate } from '../../../lib/lab-demo';

export const getStaticPaths = (() => [
  { params: { file: 'lotes.csv' } },
  { params: { file: 'semanas.csv' } },
]) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const lotes = generate();
  const body = params.file === 'lotes.csv' ? csvLotes(lotes) : csvSemanas(lotes);
  return new Response(`${body}\n`, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
};
