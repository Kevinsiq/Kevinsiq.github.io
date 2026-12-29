/**
 * Demo del Lab: tablero de proyección de producción por lote (datos SINTÉTICOS).
 *
 * Todo se genera aquí con una semilla fija; no hay datos, código ni modelos de
 * ninguna empresa. El modelo es genérico:
 *  - Cada lote produce en varios ciclos (1, 2 y 3) según su edad en semanas.
 *  - La proyección TEÓRICA usa la curva de la línea tal cual.
 *  - La proyección CALIBRADA ajusta por lote un desfase (semanas) y un factor de
 *    escala con lo observado; si un lote tiene pocas semanas, toma el factor de
 *    lotes parecidos ("donante").
 *  - El backtest compara ambas en las últimas semanas, que no se usan para calibrar.
 *
 * Este módulo corre en el build (HTML inicial) y en el navegador (filtros), por eso
 * el dibujo devuelve texto SVG/HTML sin dependencias.
 */

export const HISTORY = 30; // semanas con producción "real"
export const HORIZON = 12; // semanas proyectadas
export const BACKTEST = 8; // últimas semanas reservadas para medir el error
export const WEEKS = HISTORY + HORIZON;
/** Semana ISO de la primera semana de la ventana (año 2026). */
const FIRST_ISO = 20;

export const sedes = ['norte', 'centro', 'sur'] as const;
export const lineas = ['A', 'B', 'C'] as const;
export const ciclos = [1, 2, 3] as const;
export const causas = ['plagas', 'enfermedad', 'clima', 'manejo'] as const;
export type Sede = (typeof sedes)[number];
export type Linea = (typeof lineas)[number];
export type Ciclo = (typeof ciclos)[number];
export type Causa = (typeof causas)[number];

/** Semana ISO (con año) de un índice de la ventana. */
export function isoWeek(i: number) {
  const w = FIRST_ISO + i;
  return w <= 52 ? { year: 2026, week: w } : { year: 2027, week: w - 52 };
}

// ---------- Curvas por línea y ciclo ----------

/** Inicio (semanas desde la siembra), ancho y pico (unidades por planta y semana) de cada ciclo. */
const curveParams: Record<Linea, { start: number; k: number; peak: number }[]> = {
  A: [
    { start: 12, k: 5, peak: 0.42 },
    { start: 30, k: 6, peak: 0.36 },
    { start: 50, k: 7, peak: 0.27 },
  ],
  B: [
    { start: 14, k: 6, peak: 0.36 },
    { start: 34, k: 7, peak: 0.31 },
    { start: 56, k: 8, peak: 0.22 },
  ],
  C: [
    { start: 10, k: 4, peak: 0.48 },
    { start: 26, k: 5, peak: 0.4 },
    { start: 44, k: 6, peak: 0.3 },
  ],
};

/** Producción por planta de un ciclo a cierta edad (curva suave: sube, pico y cae). */
export function cycleCurve(linea: Linea, ciclo: Ciclo, age: number): number {
  const { start, k, peak } = curveParams[linea][ciclo - 1]!;
  const x = age - start;
  if (x <= 0) return 0;
  const r = x / k;
  const v = peak * r * r * Math.exp(2 * (1 - r));
  return v < peak * 0.02 && r > 1 ? 0 : v;
}

const curveTotal = (linea: Linea, age: number) =>
  ciclos.reduce((s, c) => s + cycleCurve(linea, c, age), 0);

/** Ciclo en el que está un lote a cierta edad (el de mayor aporte), o 0 si aún no produce. */
export function cycleAt(linea: Linea, age: number): 0 | Ciclo {
  let best: 0 | Ciclo = 0;
  let bv = 0;
  for (const c of ciclos) {
    const v = cycleCurve(linea, c, age);
    if (v > bv) {
      bv = v;
      best = c;
    }
  }
  return best;
}

// ---------- Generador ----------

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r: () => number) => r() + r() + r() + r() - 2; // ~N(0, 0.58)

export type Confianza = 'alta' | 'media' | 'baja';
export type Fuente = 'propia' | 'donante';

export interface Lote {
  id: string;
  sede: Sede;
  bloque: string;
  linea: Linea;
  /** Índice de semana de siembra (negativo: antes de la ventana). */
  siembra: number;
  /** Plantas del lote. */
  plantas: number;
  /** Producción real semanal (HISTORY valores). */
  real: number[];
  /** Primera calidad, como fracción de lo real. */
  calidad: number[];
  /** Proyección teórica (WEEKS valores) y calibrada (WEEKS valores). */
  teorica: number[];
  calibrada: number[];
  /** Calibrada, separada por ciclo (WEEKS valores cada una). */
  porCiclo: Record<Ciclo, number[]>;
  /** Presupuesto congelado al inicio de la ventana (WEEKS valores). */
  presupuesto: number[];
  /** Calibración: desfase en semanas, factor de escala y de dónde salen. */
  desfase: number;
  factor: number;
  fuente: Fuente;
  semanasObs: number;
  confianza: Confianza;
  alerta: boolean;
  /** Backtest: proyección hecha sin las últimas BACKTEST semanas. */
  btTeorica: number[];
  btCalibrada: number[];
  /** Si el lote tenía historia suficiente para calibrarse antes del backtest. */
  btPropio: boolean;
  perdidas: Record<Causa, number>;
}

interface Fit {
  desfase: number;
  factor: number;
  n: number;
  err: number;
}

/** Ajusta desfase y factor con las semanas observadas [0, until). */
function calibrate(linea: Linea, siembra: number, plantas: number, real: number[], until: number) {
  let best: Fit | null = null;
  for (let d = -3; d <= 3; d++) {
    let num = 0;
    let den = 0;
    let n = 0;
    for (let w = 0; w < until; w++) {
      const th = curveTotal(linea, w - siembra - d) * plantas;
      if (th <= 0) continue;
      num += real[w]! * th;
      den += th * th;
      n++;
    }
    if (n < 4 || den === 0) continue;
    const factor = num / den;
    let sse = 0;
    let tot = 0;
    for (let w = 0; w < until; w++) {
      const th = curveTotal(linea, w - siembra - d) * plantas * factor;
      if (th <= 0 && real[w]! <= 0) continue;
      sse += Math.abs(real[w]! - th);
      tot += real[w]!;
    }
    const err = tot ? sse / tot : 1;
    if (!best || err < best.err) best = { desfase: d, factor, n, err };
  }
  return best;
}

export function generate(seed = 20261211): Lote[] {
  const r = rng(seed);
  const shock = Object.fromEntries(
    sedes.map((s) => [s, Array.from({ length: HISTORY }, () => gauss(r) * 0.07)]),
  ) as Record<Sede, number[]>;
  const sedeFactor: Record<Sede, number> = { norte: 1.06, centro: 1, sur: 0.9 };

  type Raw = Omit<
    Lote,
    | 'calibrada'
    | 'porCiclo'
    | 'desfase'
    | 'factor'
    | 'fuente'
    | 'semanasObs'
    | 'confianza'
    | 'alerta'
    | 'btTeorica'
    | 'btCalibrada'
    | 'btPropio'
  > & { fit: Fit | null; btFit: Fit | null };
  const raw: Raw[] = [];

  for (const sede of sedes) {
    for (let b = 1; b <= 4; b++) {
      const bloque = `${sede[0]!.toUpperCase()}-0${b}`;
      // 3 lotes por bloque, sembrados en distintos momentos (cohortes).
      for (let j = 0; j < 3; j++) {
        const linea = lineas[Math.floor(r() * 3)]!;
        // Dos de cada tres lotes ya producen; el resto se sembró hace poco.
        const siembra = Math.round(j < 2 ? -70 + r() * 62 : -2 + r() * 28);
        const plantas = Math.round((18 + r() * 22) * 1000);
        const trueLag = Math.round(gauss(r) * 2);
        const trueScale = sedeFactor[sede] * (1 + gauss(r) * 0.22);
        const real: number[] = [];
        const calidad: number[] = [];
        const teorica: number[] = [];
        const presupuesto: number[] = [];
        for (let w = 0; w < WEEKS; w++) {
          const th = curveTotal(linea, w - siembra) * plantas;
          teorica.push(th);
          presupuesto.push(th * 1.04);
          if (w < HISTORY) {
            const base = curveTotal(linea, w - siembra - trueLag) * plantas * trueScale;
            const noise = gauss(r) * 0.09 + shock[sede][w]!;
            real.push(Math.max(0, base * (1 + noise)));
            calidad.push(Math.min(0.97, Math.max(0.7, 0.86 + gauss(r) * 0.05)));
          }
        }
        const perdidas = {
          plagas: Math.round(plantas * (0.004 + r() * 0.012)),
          enfermedad: Math.round(plantas * (0.006 + r() * 0.02)),
          clima: Math.round(plantas * (0.002 + r() * 0.01)),
          manejo: Math.round(plantas * (0.001 + r() * 0.006)),
        };
        raw.push({
          id: `${bloque}-${String.fromCharCode(65 + j)}`,
          sede,
          bloque,
          linea,
          siembra,
          plantas,
          real,
          calidad,
          teorica,
          presupuesto,
          perdidas,
          fit: calibrate(linea, siembra, plantas, real, HISTORY),
          btFit: calibrate(linea, siembra, plantas, real, HISTORY - BACKTEST),
        });
      }
    }
  }

  // Factor "donante": mediana de los lotes propios de la misma línea.
  const donor = (linea: Linea, key: 'fit' | 'btFit') => {
    const fs = raw
      .filter((x) => x.linea === linea && x[key] && x[key]!.n >= 6)
      .map((x) => x[key]!.factor)
      .sort((a, b) => a - b);
    return fs.length ? fs[Math.floor(fs.length / 2)]! : 1;
  };

  const project = (x: Omit<Raw, 'fit' | 'btFit'>, fit: Fit | null, key: 'fit' | 'btFit') => {
    const own = fit && fit.n >= 6;
    const desfase = own ? fit.desfase : 0;
    const factor = own ? fit.factor : donor(x.linea, key);
    const porCiclo = Object.fromEntries(
      ciclos.map((c) => [
        c,
        Array.from(
          { length: WEEKS },
          (_, w) => cycleCurve(x.linea, c, w - x.siembra - desfase) * x.plantas * factor,
        ),
      ]),
    ) as Record<Ciclo, number[]>;
    const total = Array.from({ length: WEEKS }, (_, w) =>
      ciclos.reduce((s, c) => s + porCiclo[c][w]!, 0),
    );
    return { own: !!own, desfase, factor, porCiclo, total };
  };

  return raw.map(({ fit, btFit, ...x }) => {
    const p = project(x, fit, 'fit');
    const bt = project(x, btFit, 'btFit');
    const semanasObs = fit?.n ?? 0;
    const confianza: Confianza =
      p.own && semanasObs >= 12 && fit!.err < 0.15 ? 'alta' : p.own ? 'media' : 'baja';
    const alerta =
      confianza === 'baja' || Math.abs(p.factor - 1) > 0.25 || Math.abs(p.desfase) >= 2;
    return {
      ...x,
      calibrada: p.total,
      porCiclo: p.porCiclo,
      desfase: p.desfase,
      factor: p.factor,
      fuente: p.own ? 'propia' : 'donante',
      semanasObs,
      confianza,
      alerta,
      btTeorica: x.teorica,
      btCalibrada: bt.total,
      btPropio: bt.own,
    };
  });
}

// ---------- Filtros y agregados ----------

export interface Filter {
  sede: Sede | 'all';
  bloque: string; // 'all' o código de bloque
  linea: Linea | 'all';
}
export const allFilter: Filter = { sede: 'all', bloque: 'all', linea: 'all' };

export const bloquesDe = (lotes: Lote[], sede: Sede | 'all') =>
  [...new Set(lotes.filter((l) => sede === 'all' || l.sede === sede).map((l) => l.bloque))].sort();

export function select(lotes: Lote[], f: Filter) {
  return lotes.filter(
    (l) =>
      (f.sede === 'all' || l.sede === f.sede) &&
      (f.bloque === 'all' || l.bloque === f.bloque) &&
      (f.linea === 'all' || l.linea === f.linea),
  );
}

const zeros = (n: number) => Array(n).fill(0) as number[];
const add = (a: number[], b: number[]) => a.map((v, i) => v + (b[i] ?? 0));
const total = (a: number[]) => a.reduce((s, v) => s + v, 0);

function wape(actual: number[], pred: number[]) {
  const t = total(actual);
  return t ? actual.reduce((s, v, i) => s + Math.abs(v - pred[i]!), 0) / t : 0;
}

export function aggregate(lotes: Lote[], f: Filter) {
  const sel = select(lotes, f);
  const sumOf = (k: 'teorica' | 'calibrada' | 'presupuesto' | 'btTeorica' | 'btCalibrada') =>
    sel.reduce((acc, l) => add(acc, l[k]), zeros(WEEKS));
  const real = sel.reduce((acc, l) => add(acc, l.real), zeros(HISTORY));
  const primera = sel.reduce(
    (acc, l) =>
      add(
        acc,
        l.real.map((v, i) => v * l.calidad[i]!),
      ),
    zeros(HISTORY),
  );
  const calibrada = sumOf('calibrada');
  const teorica = sumOf('teorica');
  const presupuesto = sumOf('presupuesto');
  const porCiclo = Object.fromEntries(
    ciclos.map((c) => [c, sel.reduce((acc, l) => add(acc, l.porCiclo[c]), zeros(WEEKS))]),
  ) as Record<Ciclo, number[]>;

  // Backtest en las últimas BACKTEST semanas observadas, medido lote por lote
  // (el error de cada lote cuenta, aunque al sumar se compensen).
  const from = HISTORY - BACKTEST;
  const btErr = (pred: (l: Lote, w: number) => number) => {
    let err = 0;
    let tot = 0;
    for (const l of sel.filter((x) => x.btPropio))
      for (let w = from; w < HISTORY; w++) {
        err += Math.abs(l.real[w]! - pred(l, w));
        tot += l.real[w]!;
      }
    return tot ? err / tot : 0;
  };
  // Referencia mínima: repetir la última semana conocida antes del backtest.
  const wapeIngenua = btErr((l) => l.real[from - 1]!);
  const wapeTeorica = btErr((l, w) => l.btTeorica[w]!);
  const wapeCalibrada = btErr((l, w) => l.btCalibrada[w]!);
  // Error del total (para la banda): aquí sí se compensan los lotes.
  const totalErr = wape(real.slice(from), sumOf('btCalibrada').slice(from, HISTORY));

  // Banda aproximada del 80 %: crece con el horizonte.
  const sigma = Math.max(0.04, totalErr * 1.25);
  const band = calibrada.map((v, i) => {
    if (i < HISTORY - 1) return null;
    const h = i - (HISTORY - 1);
    const e = Math.min(0.6, 1.28 * sigma * Math.sqrt(Math.max(1, h) / 4));
    return [v * (1 - e), v * (1 + e)] as const;
  });

  const next = calibrada.slice(HISTORY);
  const nextCiclo = Object.fromEntries(
    ciclos.map((c) => [c, total(porCiclo[c].slice(HISTORY))]),
  ) as Record<Ciclo, number>;
  const realTotal = total(real);
  const pptoHist = total(presupuesto.slice(0, HISTORY));

  return {
    sel,
    real,
    calibrada,
    teorica,
    presupuesto,
    porCiclo,
    band,
    next: total(next),
    nextCiclo,
    last4: total(real.slice(-4)),
    cumplimiento: pptoHist ? realTotal / pptoHist : 0,
    primera: realTotal ? total(primera) / realTotal : 0,
    alertas: sel.filter((l) => l.alerta).length,
    pptoNext: total(presupuesto.slice(HISTORY)),
    wapeIngenua,
    wapeTeorica,
    wapeCalibrada,
  };
}
export type Agg = ReturnType<typeof aggregate>;

export const loteNext = (l: Lote) => total(l.calibrada.slice(HISTORY));
export const ageAt = (l: Lote) => HISTORY - 1 - l.siembra;

export function cumplimientoPorBloque(lotes: Lote[], f: Filter) {
  const sel = select(lotes, { ...f, bloque: 'all' });
  return bloquesDe(sel, 'all').map((b) => {
    const ls = sel.filter((l) => l.bloque === b);
    const real = total(ls.flatMap((l) => l.real));
    const ppto = total(ls.flatMap((l) => l.presupuesto.slice(0, HISTORY)));
    return { bloque: b, v: ppto ? real / ppto : 0, dim: f.bloque !== 'all' && f.bloque !== b };
  });
}

export function perdidasPorCausa(lotes: Lote[], f: Filter) {
  const sel = select(lotes, f);
  return causas.map((c) => ({
    causa: c,
    porLinea: Object.fromEntries(
      lineas.map((l) => [
        l,
        sel.filter((x) => x.linea === l).reduce((s, x) => s + x.perdidas[c], 0),
      ]),
    ) as Record<Linea, number>,
  }));
}

// ---------- Datos para descargar (CSV) ----------

export function csvLotes(lotes: Lote[]) {
  const head = [
    'lote',
    'sede',
    'bloque',
    'linea',
    'semana_siembra_iso',
    'anio_siembra',
    'plantas',
    'desfase_semanas',
    'factor_escala',
    'fuente',
    'semanas_observadas',
    'confianza',
    'alerta',
    'perdidas_plagas',
    'perdidas_enfermedad',
    'perdidas_clima',
    'perdidas_manejo',
  ];
  const rows = lotes.map((l) => {
    const s = siembraIso(l.siembra);
    return [
      l.id,
      l.sede,
      l.bloque,
      l.linea,
      s.week,
      s.year,
      l.plantas,
      l.desfase,
      l.factor.toFixed(3),
      l.fuente,
      l.semanasObs,
      l.confianza,
      l.alerta ? 1 : 0,
      l.perdidas.plagas,
      l.perdidas.enfermedad,
      l.perdidas.clima,
      l.perdidas.manejo,
    ].join(',');
  });
  return [head.join(','), ...rows].join('\n');
}

export function csvSemanas(lotes: Lote[]) {
  const head = [
    'lote',
    'anio',
    'semana_iso',
    'real',
    'primera_calidad',
    'proyeccion_teorica',
    'proyeccion_calibrada',
    'ciclo_1',
    'ciclo_2',
    'ciclo_3',
    'presupuesto',
  ];
  const rows: string[] = [];
  for (const l of lotes) {
    for (let w = 0; w < WEEKS; w++) {
      const { year, week } = isoWeek(w);
      const real = w < HISTORY ? Math.round(l.real[w]!) : '';
      const prim = w < HISTORY ? Math.round(l.real[w]! * l.calidad[w]!) : '';
      rows.push(
        [
          l.id,
          year,
          week,
          real,
          prim,
          Math.round(l.teorica[w]!),
          Math.round(l.calibrada[w]!),
          Math.round(l.porCiclo[1][w]!),
          Math.round(l.porCiclo[2][w]!),
          Math.round(l.porCiclo[3][w]!),
          Math.round(l.presupuesto[w]!),
        ].join(','),
      );
    }
  }
  return [head.join(','), ...rows].join('\n');
}

/** Semana ISO de siembra (la ventana empieza en la semana FIRST_ISO de 2026). */
export function siembraIso(idx: number) {
  let w = FIRST_ISO + idx;
  let year = 2026;
  while (w < 1) {
    w += 52;
    year--;
  }
  while (w > 52) {
    w -= 52;
    year++;
  }
  return { year, week: w };
}

// ---------- Textos ----------

export const text = {
  es: {
    title: 'Proyección de producción por lote',
    synthetic: 'Datos sintéticos',
    sede: 'Sede',
    bloque: 'Bloque',
    linea: 'Línea',
    all: 'Todas',
    allM: 'Todos',
    sedes: { norte: 'Norte', centro: 'Centro', sur: 'Sur' },
    lineaLabel: (l: string) => `Línea ${l}`,
    cicloLabel: (c: number) => `Ciclo ${c}`,
    kpi: {
      next: `Próximas ${HORIZON} semanas`,
      error: 'Error del modelo (WAPE)',
      cumplimiento: 'Cumplimiento a la fecha',
      alertas: 'Lotes por revisar',
      nextSub: 'frente al presupuesto',
      errorSub: (v: string) => `curva teórica: ${v}`,
      cumplimientoSub: 'real / presupuesto',
      alertasSub: (n: number) => `de ${n} lotes`,
    },
    insight: (units: string, gap: string, below: boolean, flagged: number) =>
      `Se proyectan ${units} unidades en las próximas ${HORIZON} semanas, ${gap} por ${below ? 'debajo' : 'encima'} del presupuesto. ${flagged === 1 ? 'Hay 1 lote por revisar' : `Hay ${flagged} lotes por revisar`}.`,
    ingenua: 'Último valor',
    btDesc: `Menos es mejor. Calibrado sin las últimas ${BACKTEST} semanas.`,
    tableTitle: 'Detalle por lote',
    chartTitle: 'Producción semanal: real, proyectada y presupuesto',
    chartDesc: `Unidades por semana. Línea continua: real. Discontinua: proyección calibrada con su banda aproximada del 80 %. Punteada: presupuesto.`,
    real: 'Real',
    proj: 'Proyección',
    band: 'Banda 80 %',
    ppto: 'Presupuesto',
    teorica: 'Teórica',
    calibrada: 'Calibrada',
    today: 'Hoy',
    week: 'S',
    stackTitle: `Próximas ${HORIZON} semanas por ciclo`,
    stackDesc: 'Unidades proyectadas por semana, separadas por ciclo de producción.',
    calibIntro: `Cada lote se compara con su curva teórica. Se ajusta un desfase (semanas antes o después) y un factor de escala; si el lote tiene menos de 6 semanas en producción, usa el factor típico de su línea. Para medir el error, se calibró sin las últimas ${BACKTEST} semanas y se comparó con lo real, en los lotes que ya tenían al menos 6 semanas de historia.`,
    btTitle: `Error en las últimas ${BACKTEST} semanas (WAPE)`,
    cols: [
      'Lote',
      'Bloque',
      'Línea',
      'Siembra',
      'Edad',
      'Ciclo',
      'Sem. obs.',
      'Desfase',
      'Factor',
      'Fuente',
      'Confianza',
      'Estado',
      `Proy. ${HORIZON} sem.`,
    ],
    fuentes: { propia: 'Propia', donante: 'Donante' },
    confianzas: { alta: 'Alta', media: 'Media', baja: 'Baja' },
    ok: 'OK',
    revisar: 'Revisar',
    vegetativo: 'Vegetativo',
    bloqueTitle: 'Cumplimiento por bloque',
    bloqueDesc: 'Real acumulado dividido entre el presupuesto acumulado. La línea marca el 100 %.',
    perdidasTitle: 'Plantas perdidas por causa',
    perdidasDesc: 'Plantas dadas de baja en el periodo, por causa y línea.',
    causas: { plagas: 'Plagas', enfermedad: 'Enfermedad', clima: 'Clima', manejo: 'Manejo' },
    plantas: 'plantas',
    units: 'unidades',
    empty: 'Sin lotes para este filtro.',
    download: 'Descargar los datos sintéticos (CSV)',
    dlLotes: 'Lotes',
    dlSemanas: 'Semanas por lote',
  },
  en: {
    title: 'Production projection by lot',
    synthetic: 'Synthetic data',
    sede: 'Site',
    bloque: 'Block',
    linea: 'Line',
    all: 'All',
    allM: 'All',
    sedes: { norte: 'North', centro: 'Center', sur: 'South' },
    lineaLabel: (l: string) => `Line ${l}`,
    cicloLabel: (c: number) => `Cycle ${c}`,
    kpi: {
      next: `Next ${HORIZON} weeks`,
      error: 'Model error (WAPE)',
      cumplimiento: 'Attainment to date',
      alertas: 'Lots to review',
      nextSub: 'vs. budget',
      errorSub: (v: string) => `theoretical curve: ${v}`,
      cumplimientoSub: 'actual / budget',
      alertasSub: (n: number) => `of ${n} lots`,
    },
    insight: (units: string, gap: string, below: boolean, flagged: number) =>
      `${units} units are projected over the next ${HORIZON} weeks, ${gap} ${below ? 'below' : 'above'} budget. ${flagged === 1 ? '1 lot needs review' : `${flagged} lots need review`}.`,
    ingenua: 'Last value',
    btDesc: `Lower is better. Calibrated without the last ${BACKTEST} weeks.`,
    tableTitle: 'Detail by lot',
    chartTitle: 'Weekly production: actual, projected and budget',
    chartDesc: `Units per week. Solid line: actual. Dashed: calibrated projection with its approximate 80% band. Dotted: budget.`,
    real: 'Actual',
    proj: 'Projection',
    band: '80% band',
    ppto: 'Budget',
    teorica: 'Theoretical',
    calibrada: 'Calibrated',
    today: 'Today',
    week: 'W',
    stackTitle: `Next ${HORIZON} weeks by cycle`,
    stackDesc: 'Projected units per week, split by production cycle.',
    calibIntro: `Each lot is compared with its theoretical curve. A lag (weeks early or late) and a scale factor are fitted; lots with fewer than 6 producing weeks use the typical factor of their line. To measure the error, the model was calibrated without the last ${BACKTEST} weeks and compared with actuals, on lots that already had at least 6 weeks of history.`,
    btTitle: `Error over the last ${BACKTEST} weeks (WAPE)`,
    cols: [
      'Lot',
      'Block',
      'Line',
      'Planted',
      'Age',
      'Cycle',
      'Obs. wks',
      'Lag',
      'Factor',
      'Source',
      'Confidence',
      'Status',
      `Proj. ${HORIZON} wks`,
    ],
    fuentes: { propia: 'Own', donante: 'Donor' },
    confianzas: { alta: 'High', media: 'Medium', baja: 'Low' },
    ok: 'OK',
    revisar: 'Review',
    vegetativo: 'Vegetative',
    bloqueTitle: 'Attainment by block',
    bloqueDesc: 'Cumulative actual divided by cumulative budget. The line marks 100%.',
    perdidasTitle: 'Plants lost by cause',
    perdidasDesc: 'Plants written off during the period, by cause and line.',
    causas: { plagas: 'Pests', enfermedad: 'Disease', clima: 'Weather', manejo: 'Handling' },
    plantas: 'plants',
    units: 'units',
    empty: 'No lots for this filter.',
    download: 'Download the synthetic data (CSV)',
    dlLotes: 'Lots',
    dlSemanas: 'Weeks by lot',
  },
} as const;

export type DemoLang = keyof typeof text;

export const fmt = (lang: DemoLang, v: number, digits = 0) =>
  new Intl.NumberFormat(lang === 'es' ? 'es-EC' : 'en-US', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(v);
export const pctAbs = (lang: DemoLang, v: number, digits = 1) =>
  `${fmt(lang, v * 100, digits)}${lang === 'es' ? '\u00a0%' : '%'}`;
export const pctSigned = (lang: DemoLang, v: number) => `${v > 0 ? '+' : ''}${pctAbs(lang, v)}`;
/** Número compacto para ejes y tarjetas: 12 300 → 12,3 mil / 12.3k. */
export function compact(lang: DemoLang, v: number) {
  if (Math.abs(v) >= 1e6) return `${fmt(lang, v / 1e6, 1)} ${lang === 'es' ? 'M' : 'M'}`;
  if (Math.abs(v) >= 1e4) return `${fmt(lang, v / 1e3, 0)}${lang === 'es' ? ' mil' : 'k'}`;
  return fmt(lang, v);
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// ---------- Dibujo (texto SVG/HTML) ----------

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return ([1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => n <= s) ?? 10) * p;
}

const weekLabel = (lang: DemoLang, i: number) => `${text[lang].week}${isoWeek(i).week}`;

export const geom = { W: 720, H: 300, pad: { top: 18, right: 18, bottom: 30, left: 58 } };

/**
 * Gráfica de líneas por semana. Cada serie puede ser continua, discontinua o
 * punteada; la banda es un área. El tooltip lo arma el cliente con data-tips.
 */
export function lineChartSvg(
  lang: DemoLang,
  opts: {
    label: string;
    weeks: number;
    series: { key: string; values: (number | null)[]; color: string; dash?: string }[];
    band?: (readonly [number, number] | null)[];
    bandColor?: string;
    todayAt?: number;
  },
) {
  const t = text[lang];
  const { W, H, pad } = geom;
  const iw = W - pad.left - pad.right;
  const ih = H - pad.top - pad.bottom;
  const all = [
    ...opts.series.flatMap((s) => s.values.filter((v): v is number => v !== null)),
    ...(opts.band ?? []).flatMap((b) => (b ? [b[1]] : [])),
  ];
  const yMax = niceMax(Math.max(...all, 1));
  const n = opts.weeks;
  const x = (i: number) => pad.left + (i * iw) / (n - 1);
  const y = (v: number) => pad.top + ih - (v / yMax) * ih;
  const path = (vals: (number | null)[]) => {
    let d = '';
    let pen = false;
    vals.forEach((v, i) => {
      if (v === null) {
        pen = false;
        return;
      }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * yMax);
  const xt = Array.from({ length: n }, (_, i) => i).filter((i) => i % 4 === 0);
  let band = '';
  if (opts.band) {
    const pts = opts.band.map((b, i) => (b ? ([i, b] as const) : null)).filter((p) => p !== null);
    if (pts.length > 1) {
      const top = pts.map(([i, b]) => `${x(i).toFixed(1)},${y(b[1]).toFixed(1)}`);
      const bot = pts
        .slice()
        .reverse()
        .map(([i, b]) => `${x(i).toFixed(1)},${y(b[0]).toFixed(1)}`);
      band = `<polygon class="band" points="${[...top, ...bot].join(' ')}" fill="${opts.bandColor}" />`;
    }
  }
  const tips = Array.from({ length: n }, (_, i) => {
    const parts = opts.series
      .filter((s) => s.values[i] !== null && s.values[i] !== undefined)
      .map((s) => `${s.key}: ${fmt(lang, s.values[i]!)}`);
    const b = opts.band?.[i];
    if (b) parts.push(`${t.band}: ${compact(lang, b[0])}–${compact(lang, b[1])}`);
    const { year, week } = isoWeek(i);
    return `${t.week}${week} ${year} · ${parts.join(' · ')}`;
  });
  const today =
    opts.todayAt !== undefined
      ? `<line class="today" x1="${x(opts.todayAt)}" x2="${x(opts.todayAt)}" y1="${pad.top}" y2="${pad.top + ih}"/><text class="today-label" x="${x(opts.todayAt) + 5}" y="${pad.top + 11}">${t.today}</text>`
      : '';
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label)}">
<g class="grid">${ticks
    .map(
      (v) =>
        `<line x1="${pad.left}" x2="${pad.left + iw}" y1="${y(v)}" y2="${y(v)}"/><text x="${pad.left - 8}" y="${y(v)}" dy="0.32em" text-anchor="end">${compact(lang, v)}</text>`,
    )
    .join('')}</g>
<g class="xaxis">${xt.map((i) => `<text x="${x(i)}" y="${H - 9}" text-anchor="middle">${weekLabel(lang, i)}</text>`).join('')}</g>
${band}${today}
${opts.series
  .map(
    (s) =>
      `<path d="${path(s.values)}" fill="none" stroke="${s.color}" stroke-width="2" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''} stroke-linejoin="round" stroke-linecap="round"/>`,
  )
  .join('')}
<g class="hover" style="display:none"><line class="cross" y1="${pad.top}" y2="${pad.top + ih}"/>${opts.series.map((s, k) => `<circle class="dot" data-k="${k}" r="4.5" fill="${s.color}" stroke="var(--bg)" stroke-width="2"/>`).join('')}</g>
<rect class="hit" x="${pad.left}" y="${pad.top}" width="${iw}" height="${ih}" fill="transparent" data-ymax="${yMax}" data-n="${n}" data-tips="${esc(JSON.stringify(tips))}" data-vals="${esc(JSON.stringify(opts.series.map((s) => s.values)))}"/>
</svg>`;
}

/** Barras apiladas por semana (próximas semanas por ciclo). */
export function stackedBarsSvg(
  lang: DemoLang,
  label: string,
  weeksFrom: number,
  layers: { key: string; values: number[]; color: string }[],
) {
  const t = text[lang];
  const { W, pad } = geom;
  const H = 240;
  const iw = W - pad.left - pad.right;
  const ih = H - pad.top - pad.bottom;
  const n = layers[0]!.values.length;
  const totals = Array.from({ length: n }, (_, i) => layers.reduce((s, l) => s + l.values[i]!, 0));
  const yMax = niceMax(Math.max(...totals, 1));
  const slot = iw / n;
  const bw = Math.min(34, slot * 0.66);
  const y = (v: number) => pad.top + ih - (v / yMax) * ih;
  const ticks = [0, 0.5, 1].map((f) => f * yMax);
  let bars = '';
  for (let i = 0; i < n; i++) {
    const cx = pad.left + slot * (i + 0.5);
    let acc = 0;
    const segs = layers.filter((l) => l.values[i]! > 0);
    const tip = `${t.week}${isoWeek(weeksFrom + i).week} · ${layers.map((l) => `${l.key}: ${fmt(lang, l.values[i]!)}`).join(' · ')}`;
    segs.forEach((l, k) => {
      const v = l.values[i]!;
      const y0 = y(acc);
      const y1 = y(acc + v);
      acc += v;
      const h = Math.max(0, y0 - y1 - (k < segs.length - 1 ? 2 : 0));
      const top = k === segs.length - 1;
      bars += top
        ? `<path d="M${cx - bw / 2},${y0} V${y1 + 4} q0,-4 4,-4 H${cx + bw / 2 - 4} q4,0 4,4 V${y0} Z" fill="${l.color}"/>`
        : `<rect x="${cx - bw / 2}" y="${y0 - h}" width="${bw}" height="${h}" fill="${l.color}"/>`;
    });
    bars += `<rect class="tip-target" x="${cx - slot / 2}" y="${pad.top}" width="${slot}" height="${ih}" fill="transparent" data-tip="${esc(tip)}"/>`;
    if (i % 2 === 0)
      bars += `<text class="xlab" x="${cx}" y="${H - 9}" text-anchor="middle">${weekLabel(lang, weeksFrom + i)}</text>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
<g class="grid">${ticks.map((v) => `<line x1="${pad.left}" x2="${pad.left + iw}" y1="${y(v)}" y2="${y(v)}"/><text x="${pad.left - 8}" y="${y(v)}" dy="0.32em" text-anchor="end">${compact(lang, v)}</text>`).join('')}</g>
<g class="xaxis">${bars}</g></svg>`;
}

/** Barras horizontales en HTML (con línea de referencia opcional). */
export function hbarsHtml(
  rows: { label: string; value: number; text: string; dim?: boolean; tip: string }[],
  opts: { max?: number; ref?: number; color?: string } = {},
) {
  const max = opts.max ?? Math.max(...rows.map((r) => r.value), 1e-9);
  const ref =
    opts.ref !== undefined
      ? `<span class="ref" style="left:${((opts.ref / max) * 100).toFixed(1)}%"></span>`
      : '';
  return rows
    .map(
      (r) =>
        `<li class="${r.dim ? 'dim' : ''}" data-tip="${esc(r.tip)}"><span class="bar-label">${esc(r.label)}</span><span class="bar-track">${ref}<span class="bar" style="width:${Math.max(0, Math.min(100, (r.value / max) * 100)).toFixed(1)}%;${opts.color ? `background:${opts.color}` : ''}"></span></span><span class="bar-value num">${esc(r.text)}</span></li>`,
    )
    .join('');
}

/** Barras horizontales apiladas por línea (pérdidas). */
export function perdidasHtml(lang: DemoLang, lotes: Lote[], f: Filter, colors: string[]) {
  const t = text[lang];
  const data = perdidasPorCausa(lotes, f);
  const max = Math.max(...data.map((d) => lineas.reduce((s, l) => s + d.porLinea[l], 0)), 1);
  return data
    .map((d) => {
      const tot = lineas.reduce((s, l) => s + d.porLinea[l], 0);
      const segs = lineas
        .map((l, k) =>
          d.porLinea[l] > 0
            ? `<span class="seg" style="width:${((d.porLinea[l] / max) * 100).toFixed(2)}%;background:${colors[k]}"></span>`
            : '',
        )
        .join('');
      const tip = `${t.causas[d.causa]} · ${lineas.map((l) => `${t.lineaLabel(l)}: ${fmt(lang, d.porLinea[l])}`).join(' · ')}`;
      return `<li data-tip="${esc(tip)}"><span class="bar-label">${t.causas[d.causa]}</span><span class="bar-track stack">${segs}</span><span class="bar-value num">${fmt(lang, tot)}</span></li>`;
    })
    .join('');
}

export function tableRowsHtml(lang: DemoLang, sel: Lote[]) {
  const t = text[lang];
  if (!sel.length) return `<tr><td colspan="13">${t.empty}</td></tr>`;
  return sel
    .slice()
    .sort((a, b) => Number(b.alerta) - Number(a.alerta) || loteNext(b) - loteNext(a))
    .map((l) => {
      const s = siembraIso(l.siembra);
      const age = Math.max(0, ageAt(l));
      const c = cycleAt(l.linea, ageAt(l) - l.desfase);
      return `<tr><th scope="row">${l.id}</th><td>${l.bloque}</td><td>${l.linea}</td><td class="num">${t.week}${s.week} ${String(s.year).slice(2)}</td><td class="num">${age}</td><td>${c ? c : t.vegetativo}</td><td class="num">${l.semanasObs}</td><td class="num">${l.desfase > 0 ? '+' : ''}${l.desfase}</td><td class="num">${fmt(lang, l.factor, 2)}</td><td>${t.fuentes[l.fuente]}</td><td><span class="conf conf-${l.confianza}">${t.confianzas[l.confianza]}</span></td><td>${l.alerta ? `<span class="flag">⚠ ${t.revisar}</span>` : `<span class="muted">${t.ok}</span>`}</td><td class="num">${fmt(lang, loteNext(l))}</td></tr>`;
    })
    .join('');
}
