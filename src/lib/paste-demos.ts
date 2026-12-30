/** Los tres demos en los que se pega una tabla: examen, cuestionario y comparar cursos. */
import { coursesSample, coursesView, ways } from './courses';
import { examSample, examView } from './exam';
import type { Choices, View } from './paste';
import { scaleSample, scaleView } from './scale';
import type { Lang } from '../i18n/ui';

export type PasteId = 'examen' | 'cuestionario' | 'cursos';
export const freshChoices = (): Choices => ({ flip: new Set(), drop: new Set(), how: ways[0] });

export const samples: Record<PasteId, (lang: Lang) => string> = {
  examen: examSample,
  cuestionario: scaleSample,
  cursos: coursesSample,
};
export const views: Record<PasteId, (lang: Lang, text: string, c: Choices) => string | View> = {
  examen: examView,
  cuestionario: scaleView,
  cursos: coursesView,
};

export const texts: Record<
  Lang,
  Record<PasteId, { title: string; list: string; how?: string; ways?: string[] }>
> = {
  es: {
    examen: {
      title: 'Revisa tu examen',
      list: 'Pega desde Excel. Primera fila: «Clave» y las respuestas correctas. Después, un estudiante por fila. Si ya calificaste, pega solo 1 y 0.',
    },
    cuestionario: {
      title: 'Revisa tu cuestionario',
      list: 'Pega desde Excel las respuestas en números: una persona por fila y una pregunta por columna.',
    },
    cursos: {
      title: 'Compara dos cursos',
      list: 'Pega desde Excel tres columnas: curso, nota antes y nota después. El primer curso que aparece es la referencia.',
      how: '¿Cómo se formaron los cursos?',
      ways: ['Ya existían', 'Al azar', 'Según la nota inicial'],
    },
  },
  en: {
    examen: {
      title: 'Check your exam',
      list: 'Paste from Excel. First row: “Key” and the correct answers. Then one student per row. If you already marked it, paste only 1 and 0.',
    },
    cuestionario: {
      title: 'Check your questionnaire',
      list: 'Paste the answers as numbers from Excel: one person per row and one question per column.',
    },
    cursos: {
      title: 'Compare two courses',
      list: 'Paste three columns from Excel: course, mark before and mark after. The first course to appear is the reference.',
      how: 'How were the courses formed?',
      ways: ['They already existed', 'At random', 'By starting mark'],
    },
  },
};
