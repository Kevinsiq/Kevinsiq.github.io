/** Análisis de las preguntas de un examen: las mismas cuentas que analisis-examen/examen.py. */
import raw from '../data/examen-demo.json';
import { escapeHtml, kpi, num, percent } from './format';
import { cells, scatter, signed, table, type View } from './paste';
import { corr, mean, variance } from './stats';
import type { Lang } from '../i18n/ui';

export const examSample = (lang: Lang) =>
  [[lang === 'es' ? 'Clave' : 'Key', ...raw.clave], ...raw.filas.map((f, i) => [`E${i + 1}`, ...f])]
    .map((r) => r.join('  '))
    .join('\n');

interface Exam {
  /** Respuestas en letras; null si la tabla trae 1 y 0. */
  letters: string[][] | null;
  key: string[];
  right: number[][];
}
const upper = (c: string) => c.toUpperCase();

export function readExam(text: string): Exam | 'key' | 'width' | 'few' {
  const rows = cells(text);
  if (rows.length < 2) return 'few';
  const withKey = /^(clave|key|respuestas?|answers?)$/i.test(rows[0]![0]!);
  const width = rows[0]!.length;
  if (rows.some((r) => r.length !== width)) return 'width';
  if (withKey) {
    const key = rows[0]!.slice(1).map(upper);
    const letters = rows.slice(1).map((r) => r.slice(1).map(upper));
    return {
      letters,
      key,
      right: letters.map((r) => r.map((c, j) => (c && c === key[j] ? 1 : 0))),
    };
  }
  // Sin clave: todo debe ser 1 o 0, salvo una primera columna con nombres y una primera fila de títulos.
  const binary = (r: string[]) => r.every((c) => c === '0' || c === '1');
  const body = binary(rows[0]!.slice(1)) ? rows : rows.slice(1);
  const from = body.every(binary) ? 0 : 1;
  if (!body.every((r) => binary(r.slice(from)))) return 'key';
  return { letters: null, key: [], right: body.map((r) => r.slice(from).map(Number)) };
}

export function analyseExam({ letters, key, right }: Exam) {
  const total = right.map((r) => r.reduce((a, b) => a + b, 0));
  const k = right[0]!.length;
  const col = (j: number) => right.map((r) => r[j]!);
  const spread = variance(total);
  const reliability =
    (k / (k - 1)) * (1 - right[0]!.reduce((s, _, j) => s + variance(col(j)), 0) / spread);
  const items = right[0]!.map((_, j) => {
    const c = col(j);
    const rest = total.map((t, i) => t - c[i]!);
    const others = letters
      ? [...new Set(letters.map((r) => r[j]!))]
          .filter((o) => o && o !== key[j])
          .sort()
          .map((o) => ({
            option: o,
            r: corr(
              letters.map((r) => (r[j] === o ? 1 : 0)),
              rest,
            ),
          }))
      : [];
    return { right: mean(c), splits: corr(c, rest), others };
  });
  return {
    reliability,
    mean: mean(total),
    error: Math.sqrt(spread * (1 - reliability)),
    items,
    spread,
  };
}
type Item = ReturnType<typeof analyseExam>['items'][number];

/** [problema, qué hacer]; null si la pregunta funciona. */
function verdict(q: Item, lang: Lang): [string, string] | null {
  const es = lang === 'es';
  const best = q.others.reduce<Item['others'][number] | null>(
    (a, b) => ((b.r ?? -1) > (a?.r ?? -1) ? b : a),
    null,
  );
  if ((q.splits ?? 0) < 0 && best && (best.r ?? 0) > 0.3) {
    const o = escapeHtml(best.option.slice(0, 12));
    return es
      ? ['Clave equivocada', `Los mejores marcaron ${o}. Revisa la clave.`]
      : ['Wrong key', `The best students chose ${o}. Check the key.`];
  }
  if (q.right > 0.9)
    return es
      ? ['Muy fácil', 'Casi todos aciertan: no ayuda a distinguir.']
      : ['Too easy', 'Almost everyone gets it right: it does not help to tell students apart.'];
  if (q.splits === null || q.right < 0.1)
    return es
      ? ['Muy difícil', 'Casi nadie acierta. ¿Se enseñó?']
      : ['Too hard', 'Almost nobody gets it right. Was it taught?'];
  if (q.splits < 0.1)
    return es
      ? ['No separa', 'La aciertan igual quienes saben y quienes no. Reescríbela.']
      : [
          'Does not discriminate',
          'Those who know and those who do not do equally well. Rewrite it.',
        ];
  if (q.splits < 0.2)
    return es
      ? ['Separa poco', 'Mira si la redacción confunde.']
      : ['Discriminates little', 'Check whether the wording is confusing.'];
  return null;
}

export function examView(lang: Lang, text: string): string | View {
  const es = lang === 'es';
  const exam = readExam(text);
  if (exam === 'few')
    return es
      ? 'Pega la clave y las respuestas de tu curso.'
      : 'Paste the key and your class’s answers.';
  if (exam === 'width')
    return es
      ? 'No todas las filas tienen el mismo número de respuestas. Si alguien dejó una en blanco, pega la tabla directamente desde Excel.'
      : 'Not every row has the same number of answers. If someone left one blank, paste the table straight from Excel.';
  if (exam === 'key')
    return es
      ? 'La primera fila debe empezar con «Clave» y llevar las respuestas correctas. Si ya calificaste, pega 1 (bien) y 0 (mal).'
      : 'The first row must start with “Key” and hold the correct answers. If you already marked it, paste 1 (right) and 0 (wrong).';
  const n = exam.right.length;
  const k = exam.right[0]!.length;
  if (n < 5 || k < 3 || n > 2000 || k > 200)
    return es
      ? 'Se necesitan entre 5 y 2.000 estudiantes, y entre 3 y 200 preguntas.'
      : 'You need between 5 and 2,000 students, and between 3 and 200 questions.';
  const a = analyseExam(exam);
  if (!(a.spread > 0))
    return es
      ? 'Todos sacaron la misma nota: no hay nada que comparar.'
      : 'Everyone got the same mark: there is nothing to compare.';
  const notes = a.items.map((q) => verdict(q, lang));
  const bad = notes.filter(Boolean).length;
  const order = a.items
    .map((_, i) => i)
    .sort((i, j) => Number(!notes[i]) - Number(!notes[j]) || i - j);
  const few =
    n < 30
      ? es
        ? ` Con ${n} estudiantes, tómalo como una pista.`
        : ` With ${n} students, treat it as a hint.`
      : '';
  return {
    insight: bad
      ? es
        ? `${bad === 1 ? 'Una pregunta necesita' : `${bad} preguntas necesitan`} revisión.`
        : `${bad === 1 ? 'One question needs' : `${bad} questions need`} a second look.`
      : es
        ? 'Todas las preguntas funcionan.'
        : 'Every question works.',
    about:
      (es
        ? 'Una buena pregunta la aciertan más quienes saben más. Si pasa lo contrario, el problema suele ser la pregunta y no el estudiante.'
        : 'A good question is answered correctly more often by those who know more. If the opposite happens, the problem is usually the question, not the student.') +
      few,
    kpis: [
      kpi(
        es ? 'Nota promedio' : 'Average mark',
        num(a.mean, lang, 1),
        es ? `de ${k} preguntas` : `out of ${k} questions`,
      ),
      kpi(
        es ? 'Fiabilidad (KR-20)' : 'Reliability (KR-20)',
        signed(a.reliability, lang),
        a.reliability < 0.695
          ? es
            ? 'baja para decidir una nota final'
            : 'low for a final grade'
          : es
            ? 'aceptable para una prueba de clase'
            : 'acceptable for a class test',
      ),
      kpi(
        es ? 'Margen de cada nota' : 'Margin of each mark',
        `±${num(1.96 * a.error, lang, 1)}`,
        es ? 'puntos, al 95 %' : 'points, at 95%',
      ),
    ].join(''),
    cards: [
      {
        title: es ? 'Cada pregunta del examen' : 'Each question in the exam',
        wide: true,
        html: scatter({
          wide: true,
          label: es
            ? 'Porcentaje de aciertos y capacidad de separar de cada pregunta'
            : 'Percentage correct and discrimination of each question',
          x: {
            title: es ? 'Estudiantes que aciertan' : 'Students who get it right',
            ticks: [0, 0.25, 0.5, 0.75, 1],
            format: (v) => percent(v, lang),
          },
          y: {
            title: es ? '↑ La aciertan más quienes saben' : '↑ Those who know get it right more',
            ticks: [-0.8, -0.4, 0, 0.4, 0.8],
            format: (v) => signed(v, lang, 1),
          },
          points: a.items.map((q, i) => ({
            x: q.right,
            y: Math.max(-0.8, Math.min(0.8, q.splits ?? 0)),
            label: String(i + 1),
            second: !!notes[i],
            tip: `${es ? 'Pregunta' : 'Question'} ${i + 1}: ${percent(q.right, lang)} ${es ? 'acierta' : 'right'}, ${es ? 'separa' : 'discrimination'} ${signed(q.splits, lang)}${notes[i] ? `. ${notes[i]![0]}` : ''}`,
          })),
        }),
      },
      {
        title: es ? 'Qué hacer con cada una' : 'What to do with each one',
        wide: true,
        html: table(
          es
            ? ['Pregunta', 'Acierta', 'Separa', 'Qué hacer']
            : ['Question', 'Right', 'Discrimination', 'What to do'],
          order.map((i) => ({
            mark: !!notes[i],
            cells: [
              String(i + 1),
              percent(a.items[i]!.right, lang),
              signed(a.items[i]!.splits, lang),
              notes[i] ? `<b>${notes[i]![0]}.</b> ${notes[i]![1]}` : es ? 'Funciona' : 'Works',
            ],
          })),
        ),
      },
    ],
  };
}
