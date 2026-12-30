/** Formularios y textos de los demos con formulario. Los usan el build (ejemplo) y el navegador. */
import {
  chooseTest,
  surveySize,
  type Goal,
  type Groups,
  type Scale,
  type TestId,
} from './decisions';
import { arena, arenaForm } from './arena-view';
import { fmt, pctAbs } from './lab-demo';
import type { DemoId } from '../data/demos';
import type { Lang } from '../i18n/ui';

export type QuickId = Exclude<DemoId, 'ventas'>;
export interface Input {
  name: string;
  label: string;
  value: string;
  type?: 'area' | 'select';
  options?: [string, string][];
  min?: number;
  max?: number;
  step?: string;
  optional?: boolean;
}
export interface Form {
  title: string;
  note: string;
  chart: string;
  groups: { title: string; inputs: Input[] }[];
}
export type Values = Record<string, string>;

export function formOf(id: QuickId, lang: Lang): Form {
  if (id === 'pronostico') return arenaForm(lang);
  const es = lang === 'es';
  const num = (name: string, label: string, value: string, extra: Partial<Input> = {}): Input => ({
    name,
    label,
    value,
    min: 0,
    max: 1e7,
    ...extra,
  });
  const pick = (
    name: string,
    label: string,
    value: string,
    options: [string, string][],
  ): Input => ({ name, label, value, type: 'select', options });

  return {
    title: es ? 'Guía de pruebas' : 'Test guide',
    note: es
      ? 'Elige lo que más se parezca a tu tesis. No se guarda ninguna respuesta.'
      : 'Choose what is closest to your thesis. No answer is stored.',
    chart: '',
    groups: [
      {
        title: es ? 'Tu pregunta' : 'Your question',
        inputs: [
          pick('goal', es ? '¿Qué quieres hacer?' : 'What do you want to do?', 'compare', [
            ['compare', es ? 'Comparar grupos distintos' : 'Compare different groups'],
            [
              'paired',
              es
                ? 'Comparar a las mismas personas (antes y después)'
                : 'Compare the same people (before and after)',
            ],
            [
              'relate',
              es ? 'Ver si dos variables se relacionan' : 'See if two variables are related',
            ],
            [
              'predict',
              es
                ? 'Explicar un resultado con varias variables'
                : 'Explain a result with several variables',
            ],
          ]),
          pick('scale', es ? '¿Qué mides?' : 'What do you measure?', 'number', [
            ['number', es ? 'Un número (nota, peso, ingreso)' : 'A number (grade, weight, income)'],
            [
              'likert',
              es ? 'Una pregunta de acuerdo, del 1 al 5' : 'One agreement question, from 1 to 5',
            ],
            ['category', es ? 'Una categoría (sí o no, tipo)' : 'A category (yes or no, type)'],
          ]),
          pick(
            'groups',
            es ? '¿Cuántos grupos o momentos comparas?' : 'How many groups or moments?',
            '2',
            [
              ['2', '2'],
              ['3', es ? '3 o más' : '3 or more'],
            ],
          ),
        ],
      },
      {
        title: es ? 'Tu encuesta' : 'Your survey',
        inputs: [
          num(
            'population',
            es
              ? 'Tamaño de la población (vacío si no lo sabes)'
              : 'Population size (blank if unknown)',
            '1000',
            { min: 1, max: 1e10, optional: true },
          ),
          pick(
            'error',
            es ? 'Margen de error' : 'Margin of error',
            '0.05',
            [3, 5, 10].map((v) => [String(v / 100), es ? `${v} %` : `${v}%`]),
          ),
          pick(
            'confidence',
            es ? 'Confianza' : 'Confidence',
            '0.95',
            [90, 95, 99].map((v) => [String(v / 100), es ? `${v} %` : `${v}%`]),
          ),
        ],
      },
    ],
  };
}

/** [nombre, qué revisar, qué reportar] */
type TestText = [string, string, string];
const tests: Record<Lang, Record<TestId, TestText>> = {
  es: {
    welch: [
      't de Welch',
      'Que los grupos sean independientes y no haya valores extremos fuertes, sobre todo con menos de 30 casos por grupo.',
      'Media y desviación de cada grupo, t, grados de libertad, valor p y la diferencia con su intervalo de confianza.',
    ],
    mannwhitney: [
      'U de Mann-Whitney',
      'Que los grupos sean independientes. Compara si un grupo tiende a valores más altos, no las medias.',
      'Mediana de cada grupo, U, valor p y un tamaño del efecto, como la correlación biserial de rangos.',
    ],
    anova: [
      'ANOVA de un factor',
      'Residuos sin valores extremos y varianzas parecidas. Si son distintas, usa el ANOVA de Welch.',
      'F, grados de libertad, valor p, eta cuadrado y las comparaciones entre pares (Tukey).',
    ],
    kruskal: [
      'Kruskal-Wallis',
      'Que los grupos sean independientes. Te dice que alguno difiere, no cuál.',
      'Mediana de cada grupo, H, valor p y las comparaciones de Dunn con corrección.',
    ],
    chi2: [
      'Chi cuadrado de independencia',
      'Que cada persona cuente una sola vez y que las frecuencias esperadas lleguen a 5 en casi todas las celdas. Si no, usa la prueba exacta de Fisher.',
      'La tabla con porcentajes, chi cuadrado, grados de libertad, valor p y V de Cramér.',
    ],
    pairedt: [
      't para muestras relacionadas',
      'Que las diferencias entre los dos momentos no tengan valores extremos fuertes.',
      'Media de las diferencias con su intervalo de confianza, t, grados de libertad y valor p.',
    ],
    wilcoxon: [
      'Wilcoxon de rangos con signo',
      'Que sean las mismas personas en los dos momentos y que las diferencias sean más o menos simétricas.',
      'Mediana de cada momento, el estadístico, valor p y un tamaño del efecto.',
    ],
    rmanova: [
      'ANOVA de medidas repetidas',
      'La esfericidad (prueba de Mauchly). Si no se cumple, usa la corrección de Greenhouse-Geisser.',
      'F, grados de libertad corregidos, valor p, eta cuadrado parcial y las comparaciones entre momentos.',
    ],
    friedman: [
      'Friedman',
      'Que sean las mismas personas en todos los momentos. Te dice que alguno difiere, no cuál.',
      'Mediana de cada momento, chi cuadrado, valor p y las comparaciones entre momentos con corrección.',
    ],
    mcnemar: [
      'McNemar',
      'Que la respuesta tenga solo dos opciones. Con pocos cambios, usa la versión exacta.',
      'Cuántas personas cambiaron en cada sentido, el estadístico y el valor p.',
    ],
    cochran: [
      'Q de Cochran',
      'Que la respuesta tenga solo dos opciones y sean las mismas personas en todos los momentos.',
      'Porcentaje en cada momento, Q, valor p y las comparaciones de McNemar con corrección.',
    ],
    pearson: [
      'Correlación de Pearson',
      'El diagrama de dispersión: la relación debe parecer una línea, sin puntos extremos que la inventen.',
      'r con su intervalo de confianza, valor p y el gráfico. Relación no es causa.',
    ],
    spearman: [
      'Correlación de Spearman',
      'El diagrama de dispersión: la relación debe ir siempre en la misma dirección, aunque no sea una línea.',
      'rho, valor p y número de casos. Relación no es causa.',
    ],
    linear: [
      'Regresión lineal múltiple',
      'Los residuos (forma y dispersión) y que las variables explicativas no se repitan entre sí (VIF).',
      'Coeficientes con intervalo de confianza, valores p y R cuadrado ajustado.',
    ],
    ordinal: [
      'Regresión logística ordinal',
      'El supuesto de proporcionalidad entre categorías y que haya casos en todas las respuestas.',
      'Razones de probabilidades (odds ratio) con su intervalo de confianza y valor p.',
    ],
    logistic: [
      'Regresión logística',
      'Suficientes casos en la categoría menos frecuente. Con más de dos categorías, usa la multinomial.',
      'Razones de probabilidades (odds ratio) con su intervalo de confianza y qué tan bien clasifica el modelo.',
    ],
  },
  en: {
    welch: [
      'Welch’s t-test',
      'That groups are independent and there are no strong outliers, especially with fewer than 30 cases per group.',
      'Mean and standard deviation per group, t, degrees of freedom, p-value and the difference with its confidence interval.',
    ],
    mannwhitney: [
      'Mann-Whitney U',
      'That groups are independent. It compares whether one group tends to higher values, not the means.',
      'Median per group, U, p-value and an effect size such as the rank-biserial correlation.',
    ],
    anova: [
      'One-way ANOVA',
      'Residuals without strong outliers and similar variances. If they differ, use Welch’s ANOVA.',
      'F, degrees of freedom, p-value, eta squared and pairwise comparisons (Tukey).',
    ],
    kruskal: [
      'Kruskal-Wallis',
      'That groups are independent. It tells you that some group differs, not which one.',
      'Median per group, H, p-value and Dunn’s comparisons with a correction.',
    ],
    chi2: [
      'Chi-squared test of independence',
      'That each person counts once and expected counts reach 5 in almost every cell. Otherwise use Fisher’s exact test.',
      'The table with percentages, chi-squared, degrees of freedom, p-value and Cramér’s V.',
    ],
    pairedt: [
      'Paired t-test',
      'That the differences between both moments have no strong outliers.',
      'Mean difference with its confidence interval, t, degrees of freedom and p-value.',
    ],
    wilcoxon: [
      'Wilcoxon signed-rank',
      'That they are the same people in both moments and the differences are roughly symmetric.',
      'Median at each moment, the statistic, p-value and an effect size.',
    ],
    rmanova: [
      'Repeated measures ANOVA',
      'Sphericity (Mauchly’s test). If it fails, use the Greenhouse-Geisser correction.',
      'F, corrected degrees of freedom, p-value, partial eta squared and comparisons between moments.',
    ],
    friedman: [
      'Friedman',
      'That they are the same people at every moment. It tells you that some moment differs, not which one.',
      'Median at each moment, chi-squared, p-value and corrected comparisons between moments.',
    ],
    mcnemar: [
      'McNemar',
      'That the answer has only two options. With few changes, use the exact version.',
      'How many people changed in each direction, the statistic and the p-value.',
    ],
    cochran: [
      'Cochran’s Q',
      'That the answer has only two options and they are the same people at every moment.',
      'Percentage at each moment, Q, p-value and corrected McNemar comparisons.',
    ],
    pearson: [
      'Pearson correlation',
      'The scatter plot: the relationship should look like a line, with no extreme points creating it.',
      'r with its confidence interval, p-value and the plot. Correlation is not causation.',
    ],
    spearman: [
      'Spearman correlation',
      'The scatter plot: the relationship should always go in the same direction, even if it is not a line.',
      'rho, p-value and number of cases. Correlation is not causation.',
    ],
    linear: [
      'Multiple linear regression',
      'The residuals (shape and spread) and that explanatory variables do not repeat each other (VIF).',
      'Coefficients with confidence intervals, p-values and adjusted R squared.',
    ],
    ordinal: [
      'Ordinal logistic regression',
      'The proportional odds assumption and that every answer has cases.',
      'Odds ratios with confidence intervals and p-values.',
    ],
    logistic: [
      'Logistic regression',
      'Enough cases in the least frequent category. With more than two categories, use the multinomial version.',
      'Odds ratios with confidence intervals and how well the model classifies.',
    ],
  },
};

export interface Result {
  insight: string;
  kpis: string;
  plot: string;
  details: string;
}
const kpi = (k: string, v: string, sub: string) =>
  `<div><dt>${k}</dt><dd>${v}</dd><dd class="sub">${sub}</dd></div>`;
const card = (title: string, text: string) =>
  `<div class="card"><h2>${title}</h2><p>${text}</p></div>`;

/** Devuelve el resultado, o un mensaje si falta o sobra algo en el formulario. */
export function solve(id: QuickId, lang: Lang, v: Values): Result | string {
  if (id === 'pronostico') return arena(lang, v);
  return thesis(lang, v);
}

function thesis(lang: Lang, v: Values): Result | string {
  const es = lang === 'es';
  const population = v.population?.trim() ? Number(v.population) : null;
  if (population !== null && !(population >= 1 && Number.isInteger(population)))
    return es
      ? 'La población debe ser un número entero, o déjala vacía.'
      : 'The population must be a whole number, or leave it blank.';
  const error = Number(v.error);
  const confidence = Number(v.confidence);
  const size = surveySize(population, error, confidence);
  const pick = chooseTest(v.goal as Goal, v.scale as Scale, v.groups as Groups);
  const [name, check, report] = tests[lang][pick.main];
  const alt = pick.alt && tests[lang][pick.alt];
  const n = (x: number) => fmt(lang, x, 0);
  const pct = (x: number) => pctAbs(lang, x, 0);
  const insight = es ? `Te corresponde: ${name}.` : `Your test: ${name}.`;
  const kpis = [
    alt
      ? kpi(
          es ? 'Si no se cumplen los supuestos' : 'If the assumptions fail',
          `<span class="word">${alt[0]}</span>`,
          es ? 'alternativa' : 'alternative',
        )
      : '',
    kpi(
      es ? 'Encuestas que necesitas' : 'Responses you need',
      n(size),
      es
        ? `${pct(error)} de error, ${pct(confidence)} de confianza`
        : `${pct(error)} error, ${pct(confidence)} confidence`,
    ),
  ].join('');
  const details =
    card(es ? 'Qué revisar antes' : 'What to check first', check) +
    card(es ? 'Qué reportar' : 'What to report', report) +
    card(
      es ? 'Sobre el tamaño de la muestra' : 'About the sample size',
      es
        ? 'Sirve para estimar un porcentaje con una muestra al azar. Si encuestas a quien quiso responder, dilo como límite. Para comparar grupos se calcula distinto, según el efecto que esperas.'
        : 'It works for estimating a percentage with a random sample. If you survey whoever wanted to answer, state it as a limitation. Comparing groups needs a different calculation, based on the effect you expect.',
    ) +
    card(
      es ? 'Ojo con las escalas' : 'Watch out for scales',
      es
        ? 'Si sumas o promedias varias preguntas del 1 al 5, el puntaje suele tratarse como número. Revisa antes su confiabilidad, por ejemplo con el alfa de Cronbach. La guía es un punto de partida: tu tutor y tu diseño mandan.'
        : 'If you add or average several 1 to 5 questions, the score is usually treated as a number. Check its reliability first, for example with Cronbach’s alpha. This guide is a starting point: your advisor and your design come first.',
    );
  return { insight, kpis, plot: '', details };
}
