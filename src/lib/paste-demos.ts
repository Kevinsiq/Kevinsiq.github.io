/** Los demos en los que se pega una tabla: examen, cuestionario, cursos y opiniones. */
import { coursesSample, coursesView } from './courses';
import { examSample, examView } from './exam';
import { opinionSample, opinionView } from './opinions';
import { oddSample, oddView } from './odd';
import type { Choices, View } from './paste';
import { scaleSample, scaleView } from './scale';
import type { Lang } from '../i18n/ui';

export type PasteId = 'examen' | 'cuestionario' | 'cursos' | 'opiniones' | 'raras';

export const samples: Record<PasteId, (lang: Lang) => string> = {
  examen: examSample,
  cuestionario: scaleSample,
  cursos: coursesSample,
  opiniones: opinionSample,
  raras: oddSample,
};
export const views: Record<PasteId, (lang: Lang, text: string, c: Choices) => string | View> = {
  examen: examView,
  cuestionario: scaleView,
  cursos: coursesView,
  opiniones: opinionView,
  raras: oddView,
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
    opiniones: {
      title: 'Pega los comentarios de tus clientes',
      list: 'Uno por línea, en español. El modelo aprendió con opiniones de ropa y calzado.',
    },
    raras: {
      title: 'Pega tu lista de pagos',
      list: 'Una fila por pago: fecha, proveedor y monto, copiados de Excel o separados por punto y coma.',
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
    opiniones: {
      title: 'Paste your customers’ comments',
      list: 'One per line, in Spanish. The model learned from clothing and footwear reviews.',
    },
    raras: {
      title: 'Paste your list of payments',
      list: 'One row per payment: date (day/month/year), supplier and amount, copied from Excel or separated by semicolons.',
    },
  },
};
