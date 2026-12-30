/** ¿Puedo confiar en este archivo? Las mismas reglas que auditar-archivo/auditar.py. */
import raw from '../data/auditar-demo.json';
import { escapeHtml, kpi, num } from './format';
import type { View } from './paste';
import type { Lang } from '../i18n/ui';

export type Sheet = string[][];
export const auditSample = (): Sheet => [raw.cab, ...raw.filas];

const MONTHS = 'ene|jan|feb|mar|abr|apr|may|jun|jul|ago|aug|sep|set|oct|nov|dic|dec';
const NUMBER = /^[-+]?\d+([.,]\d+)?$/;
const DATES = {
  iso: /^\d{4}-\d{1,2}-\d{1,2}/,
  slash: /^\d{1,2}\/\d{1,2}\/\d{4}/,
  dash: /^\d{1,2}-\d{1,2}-\d{4}/,
};
const CODE = /cod|cód|^id|_id|sku|ruc|cedula|cédula|factura|code|invoice/;
const BROKEN = /Ã.|Â.|â€|\ufffd/;

export type Kind =
  | 'repetidas'
  | 'vacias'
  | 'rotas'
  | 'espacios'
  | 'codigo_fecha'
  | 'cientifica'
  | 'codigo_repetido'
  | 'ceros'
  | 'fechas_mezcladas'
  | 'texto_en_numero'
  | 'extremos'
  | 'negativos'
  | 'variantes';
export interface Issue {
  kind: Kind;
  col: string;
  n: number;
  /** Hasta tres ejemplos: [número de fila en el archivo, valor]. */
  examples: [number, string][];
}

const keyOf = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9ñ]+/g, '');
const tidy = (t: string) => t.trim().replace(/ +/g, ' ');
function quantile(sorted: number[], q: number) {
  const p = q * (sorted.length - 1);
  const i = Math.floor(p);
  return sorted[i]! + (p - i) * ((sorted[i + 1] ?? sorted[i]!) - sorted[i]!);
}
/** Las formas de escribir un mismo nombre, y cuál es la más usada. */
function spellings(values: string[]) {
  const groups = new Map<string, Map<string, number>>();
  for (const v of values) {
    const g = groups.get(keyOf(v)) ?? new Map<string, number>();
    g.set(tidy(v), (g.get(tidy(v)) ?? 0) + 1);
    groups.set(keyOf(v), g);
  }
  const best = new Map<string, string>();
  for (const [k, g] of groups)
    if (k && g.size > 1) best.set(k, [...g].reduce((a, b) => (b[1] > a[1] ? b : a))[0]);
  return best;
}
type Shape = 'code' | 'date' | 'number' | 'text' | 'empty';
export function shapeOf(name: string, values: string[]): Shape {
  if (!values.length) return 'empty';
  if (CODE.test(name.toLowerCase())) return 'code';
  const share = (f: (v: string) => boolean) => values.filter(f).length / values.length;
  if (share((v) => Object.values(DATES).some((p) => p.test(v))) >= 0.6) return 'date';
  return share((v) => NUMBER.test(v)) >= 0.8 ? 'number' : 'text';
}

export function audit(sheet: Sheet): Issue[] {
  const [head, ...rows] = sheet as [string[], ...string[][]];
  const issues: Issue[] = [];
  const mark = (kind: Kind, col: string, hits: [number, string][]) => {
    if (hits.length) issues.push({ kind, col, n: hits.length, examples: hits.slice(0, 3) });
  };
  const seen = new Set<string>();
  const again: [number, string][] = [];
  rows.forEach((r, i) => {
    const k = JSON.stringify(r.map((c) => c.trim()));
    if (seen.has(k)) again.push([i + 2, r[0]!.trim()]);
    seen.add(k);
  });
  mark('repetidas', '', again);
  head.forEach((name, j) => {
    const col = rows.map((r, i) => [i + 2, r[j] ?? ''] as [number, string]);
    const v = col.filter(([, x]) => x.trim()).map(([i, x]) => [i, x.trim()] as [number, string]);
    const where = (f: (x: string) => boolean) => v.filter(([, x]) => f(x));
    mark(
      'vacias',
      name,
      col.filter(([, x]) => !x.trim()),
    );
    if (!v.length) return;
    mark(
      'rotas',
      name,
      where((x) => BROKEN.test(x)),
    );
    mark(
      'espacios',
      name,
      col.filter(([, x]) => x.trim() && (x !== x.trim() || x.includes('  '))),
    );
    mark(
      'codigo_fecha',
      name,
      where((x) => new RegExp(`^(\\d{1,2}-(${MONTHS})|(${MONTHS})-\\d{2})$`, 'i').test(x)),
    );
    mark(
      'cientifica',
      name,
      where((x) => /^\d([.,]\d+)?E\+\d+$/i.test(x)),
    );
    const shape = shapeOf(
      name,
      v.map(([, x]) => x),
    );
    const n = v.length;
    if (shape === 'code') {
      const known = new Set<string>();
      const twice = v.filter(([, x]) => known.has(x) || !known.add(x));
      if (n >= 10 && known.size >= 0.9 * n) mark('codigo_repetido', name, twice);
      const sizes = new Map<number, number>();
      for (const [, x] of v)
        if (/^\d+$/.test(x)) sizes.set(x.length, (sizes.get(x.length) ?? 0) + 1);
      if (sizes.size) {
        const [size, c] = [...sizes].reduce((a, b) => (b[1] > a[1] ? b : a));
        if (size >= 4 && c >= 0.7 * n)
          mark(
            'ceros',
            name,
            where((x) => /^\d+$/.test(x) && x.length === size - 1),
          );
      }
    } else if (shape === 'date') {
      const kinds = Object.values(DATES)
        .map((p) => where((x) => p.test(x)))
        .filter((k) => k.length);
      const main = kinds.reduce((a, b) => (b.length > a.length ? b : a));
      mark(
        'fechas_mezcladas',
        name,
        kinds
          .filter((k) => k !== main)
          .flat()
          .sort((a, b) => a[0] - b[0]),
      );
    } else if (shape === 'number') {
      mark(
        'texto_en_numero',
        name,
        where((x) => !NUMBER.test(x)),
      );
      const value = (x: string) => Number(x.replace(',', '.'));
      const nums = where((x) => NUMBER.test(x));
      const sorted = nums.map(([, x]) => value(x)).sort((a, b) => a - b);
      if (sorted.length >= 12) {
        const [a, b] = [quantile(sorted, 0.25), quantile(sorted, 0.75)];
        if (b > a)
          mark(
            'extremos',
            name,
            nums.filter(([, x]) => value(x) < a - 3 * (b - a) || value(x) > b + 3 * (b - a)),
          );
      }
      const below = nums.filter(([, x]) => value(x) < 0);
      if (below.length <= 0.05 * nums.length) mark('negativos', name, below);
    } else {
      const best = spellings(v.map(([, x]) => x));
      mark(
        'variantes',
        name,
        where((x) => best.has(keyOf(x)) && best.get(keyOf(x)) !== tidy(x)),
      );
    }
  });
  return issues;
}

/** Corrige solo lo que no cambia el significado: espacios, formas de escribir un nombre y filas idénticas. */
export function fix(sheet: Sheet) {
  const [head, ...rows] = sheet as [string[], ...string[][]];
  const count = { spaces: 0, names: 0, rows: 0 };
  const best = head.map((name, j) => {
    const v = rows.map((r) => (r[j] ?? '').trim()).filter(Boolean);
    return shapeOf(name, v) === 'text' ? spellings(v) : null;
  });
  const seen = new Set<string>();
  const clean = rows
    .map((r) =>
      head.map((_, j) => {
        const cell = r[j] ?? '';
        const t = tidy(cell);
        if (t && t !== cell) count.spaces++;
        const b = best[j]?.get(keyOf(t));
        if (b === undefined || b === t) return t;
        count.names++;
        return b;
      }),
    )
    .filter((r) => {
      const k = JSON.stringify(r);
      if (seen.has(k)) {
        count.rows++;
        return false;
      }
      seen.add(k);
      return true;
    });
  return { sheet: [head, ...clean], count };
}

/** [problema, por qué importa y qué hacer, gravedad: 2 cambia resultados, 1 revisar] */
const texts: Record<Lang, Record<Kind, [string, string, 1 | 2]>> = {
  es: {
    repetidas: [
      'Filas repetidas',
      'Suman dos veces. Confirma que no sean dos ventas iguales de verdad.',
      2,
    ],
    vacias: [
      'Celdas vacías',
      'Averigua si falta el dato o si no aplica. No las llenes con cero.',
      1,
    ],
    rotas: [
      'Tildes dañadas',
      'El archivo se abrió con otra codificación. Vuelve a exportarlo en UTF-8.',
      1,
    ],
    espacios: ['Espacios de más', 'Hacen que «Quito» y «Quito » cuenten como dos ciudades.', 1],
    codigo_fecha: [
      'Códigos convertidos en fecha',
      'Excel cambió el código y no se puede deshacer. Pide el archivo original.',
      2,
    ],
    cientifica: [
      'Números recortados por Excel',
      'Se perdieron los últimos dígitos. Pide el original y léelo como texto.',
      2,
    ],
    codigo_repetido: [
      'Códigos repetidos',
      'Un código debería ser único. Busca filas duplicadas o códigos mal puestos.',
      2,
    ],
    ceros: [
      'Ceros perdidos al inicio',
      'Tienen un dígito menos que los demás. Al cruzar tablas no van a coincidir.',
      2,
    ],
    fechas_mezcladas: [
      'Fechas en distintos formatos',
      '03/04 puede ser marzo o abril. Usa un solo formato: año-mes-día.',
      2,
    ],
    texto_en_numero: [
      'Texto donde van números',
      'Esas celdas no se suman. Separa la unidad en otra columna.',
      2,
    ],
    extremos: [
      'Valores muy lejos del resto',
      'Puede ser un error de digitación, como una coma perdida, o un caso real. Revísalos uno a uno.',
      2,
    ],
    negativos: [
      'Pocos valores negativos',
      '¿Son devoluciones o errores? Decide antes de sumar.',
      1,
    ],
    variantes: [
      'El mismo nombre escrito distinto',
      'Un reporte los separa en varias filas. Únelos en una sola forma.',
      2,
    ],
  },
  en: {
    repetidas: [
      'Repeated rows',
      'They count twice. Confirm they are not two genuinely equal sales.',
      2,
    ],
    vacias: [
      'Empty cells',
      'Find out whether the value is missing or does not apply. Do not fill them with zero.',
      1,
    ],
    rotas: [
      'Broken accents',
      'The file was opened with another encoding. Export it again as UTF-8.',
      1,
    ],
    espacios: ['Extra spaces', 'They make “Quito” and “Quito ” count as two cities.', 1],
    codigo_fecha: [
      'Codes turned into dates',
      'Excel changed the code and it cannot be undone. Ask for the original file.',
      2,
    ],
    cientifica: [
      'Numbers cut by Excel',
      'The last digits were lost. Ask for the original and read it as text.',
      2,
    ],
    codigo_repetido: [
      'Repeated codes',
      'A code should be unique. Look for duplicate rows or misassigned codes.',
      2,
    ],
    ceros: [
      'Missing leading zeros',
      'They have one digit less than the rest. They will not match when joining tables.',
      2,
    ],
    fechas_mezcladas: [
      'Dates in different formats',
      '03/04 can be March or April. Use a single format: year-month-day.',
      2,
    ],
    texto_en_numero: [
      'Text where numbers belong',
      'Those cells are not added up. Move the unit to another column.',
      2,
    ],
    extremos: [
      'Values far from the rest',
      'It may be a typo, such as a lost decimal point, or a real case. Check them one by one.',
      2,
    ],
    negativos: ['A few negative values', 'Returns or mistakes? Decide before adding up.', 1],
    variantes: [
      'The same name written differently',
      'A report splits them into several rows. Merge them into one form.',
      2,
    ],
  },
};

export function auditView(lang: Lang, sheet: Sheet): string | View {
  const es = lang === 'es';
  if (sheet.length < 2 || !sheet[0]!.length)
    return es
      ? 'El archivo necesita una fila de títulos y al menos una de datos.'
      : 'The file needs a header row and at least one data row.';
  const issues = audit(sheet);
  const t = texts[lang];
  const order = [...issues].sort((a, b) => t[b.kind][2] - t[a.kind][2] || b.n - a.n);
  const grave = issues.filter((i) => t[i.kind][2] === 2).length;
  const { count } = fix(sheet);
  const cols = sheet[0]!.length;
  const fixes: [string, number][] = [
    [es ? 'Celdas sin espacios de más' : 'Cells without extra spaces', count.spaces],
    [es ? 'Nombres unidos en una sola forma' : 'Names merged into one form', count.names],
    [es ? 'Filas idénticas quitadas' : 'Identical rows removed', count.rows],
  ];
  return {
    insight: !issues.length
      ? es
        ? 'No encontré ninguno de los 13 problemas que busco.'
        : 'I found none of the 13 problems I look for.'
      : grave
        ? es
          ? `Todavía no. ${grave === 1 ? 'Hay un problema que puede' : `Hay ${grave} problemas que pueden`} cambiar tus resultados.`
          : `Not yet. ${grave === 1 ? 'There is one problem that can' : `There are ${grave} problems that can`} change your results.`
        : es
          ? 'Casi. Solo hay detalles por revisar.'
          : 'Almost. There are only details to check.',
    about: es
      ? 'Un archivo sin estos problemas todavía puede estar mal: reviso la forma, no si el dato es cierto.'
      : 'A file without these problems can still be wrong: I check the form, not whether the data is true.',
    kpis: [
      kpi(
        es ? 'Filas' : 'Rows',
        num(sheet.length - 1, lang),
        es ? `y ${cols} columnas` : `and ${cols} columns`,
      ),
      kpi(
        es ? 'Problemas' : 'Problems',
        num(issues.length, lang),
        es ? `${grave} pueden cambiar resultados` : `${grave} can change results`,
      ),
      kpi(
        es ? 'Puedo corregir' : 'I can fix',
        num(count.spaces + count.names + count.rows, lang),
        es
          ? 'celdas y filas, sin cambiar el sentido'
          : 'cells and rows, without changing the meaning',
      ),
    ].join(''),
    cards: [
      {
        title: es ? 'Qué encontré' : 'What I found',
        wide: true,
        html: order.length
          ? `<ul class="issues">${order
              .map((i) => {
                const [name, advice, level] = t[i.kind];
                const where = i.col
                  ? ` · ${es ? 'columna' : 'column'} <b>${escapeHtml(i.col.slice(0, 40))}</b>`
                  : '';
                const examples = i.examples
                  .map(([row, x]) =>
                    x.trim()
                      ? `<code>${escapeHtml(x.slice(0, 30))}</code> (${es ? 'fila' : 'row'} ${row})`
                      : `${es ? 'fila' : 'row'} ${row}`,
                  )
                  .join(', ');
                return `<li${level === 2 ? ' class="grave"' : ''}><strong>${num(i.n, lang)}</strong><div><p><b>${name}</b>${where}</p><p>${advice}</p><p class="small">${es ? 'Ejemplos' : 'Examples'}: ${examples}</p></div></li>`;
              })
              .join(
                '',
              )}</ul><p class="small">${es ? 'Con la línea de color, lo que puede cambiar resultados.' : 'With the coloured line, what can change results.'}</p>`
          : `<p>${es ? 'Nada que mostrar.' : 'Nothing to show.'}</p>`,
      },
      {
        title: es ? 'Lo que corrige la descarga' : 'What the download fixes',
        wide: true,
        html: `<ul class="rows">${fixes.map(([a, b]) => `<li><span>${a}</span><strong>${num(b, lang)}</strong></li>`).join('')}</ul><p class="small">${es ? 'Lo demás no lo toco: hace falta alguien que conozca los datos.' : 'I leave the rest alone: it needs someone who knows the data.'}</p>`,
      },
    ],
  };
}
