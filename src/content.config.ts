/**
 * Modelo de contenido. Cada archivo vive en src/content/<colección>/<es|en>/<slug>.md(x).
 * El idioma sale de la carpeta; `translationKey` une las dos versiones de una misma pieza.
 * Si un archivo no cumple su esquema, el build falla.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { domains, maturities } from './lib/taxonomy';
import { linkKinds } from './lib/project-links';

const base = z.object({
  title: z.string().min(3),
  summary: z.string().min(10).max(300),
  /** Mismo valor en la versión ES y en la EN. */
  translationKey: z.string().regex(/^[a-z0-9-]+$/),
  tags: z.array(z.string().min(2)).default([]),
  draft: z.boolean().default(false),
  /** Contenido de EJEMPLO: solo se ve en local, nunca en el sitio publicado. */
  example: z.boolean().default(false),
});

/** Un ejemplo debe decirlo en el título (regla R1: nada falso que parezca real). */
const exampleIsLabeled = (d: { example: boolean; title: string }) =>
  !d.example || /^(EJEMPLO|EXAMPLE)\b/.test(d.title);
const exampleMessage =
  'Una entrada con example: true debe empezar su título con "EJEMPLO" o "EXAMPLE".';

/** strict(): una coma sin comillas en YAML crea claves sueltas; así el build lo detecta. */
const metric = z
  .object({
    label: z.string(),
    value: z.string(),
    note: z.string().optional(),
  })
  .strict();

/** Enlace extra de un proyecto: externo (https) o interno del sitio (/ruta/). */
const projectLink = z
  .object({
    kind: z.enum(linkKinds),
    href: z.union([z.url(), z.string().regex(/^\/[^/]/, 'Ruta interna: debe empezar con /')]),
    /** Texto propio; si falta, se usa el del tipo. */
    label: z.string().optional(),
  })
  .strict();

const proyectos = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/proyectos' }),
  schema: base
    .extend({
      maturity: z.enum(maturities),
      domain: z.enum(domains),
      /** kobalytics = proyecto de la consultoría propia de Kevin. */
      origin: z.enum(['personal', 'academico', 'trabajo', 'kobalytics']),
      /** Obligatorio en proyectos del trabajo (regla R3). */
      syntheticData: z.boolean().default(false),
      /** Cifras del trabajo solo con aprobación explícita de Kevin (regla R3). */
      metricsApproved: z.boolean().default(false),
      metrics: z.array(metric).default([]),
      role: z.string(),
      period: z.string(),
      /** Año para ordenar el listado. */
      year: z.number().int().min(2016).max(2100).optional(),
      stack: z.array(z.string()).default([]),
      featured: z.boolean().default(false),
      repo: z.url().optional(),
      /** Sitio publicado del proyecto. */
      url: z.url().optional(),
      /** Demo, video, artículo, presentación o datos (además de url y repo). */
      links: z.array(projectLink).default([]),
    })
    .refine(exampleIsLabeled, { message: exampleMessage })
    .refine((d) => d.origin !== 'trabajo' || d.syntheticData, {
      message: 'Un proyecto del trabajo debe declarar syntheticData: true (regla R3).',
    })
    .refine((d) => d.origin !== 'trabajo' || d.metrics.length === 0 || d.metricsApproved, {
      message: 'Cifras de un proyecto del trabajo sin metricsApproved: true (regla R3).',
    })
    .refine((d) => d.maturity !== 'concepto' || d.metrics.length === 0, {
      message: 'Un concepto no puede mostrar métricas de resultados (regla R2).',
    }),
});

const investigacion = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/investigacion' }),
  schema: base
    .extend({
      kind: z.enum(['linea', 'trabajo', 'tesis']),
      status: z.enum(['activo', 'en-pausa', 'completado', 'en-espera-de-defensa']),
      period: z.string().optional(),
      /** Solo publicaciones reales. Vacío mientras no existan (regla R1). */
      venue: z.string().optional(),
      doi: z.string().optional(),
      url: z.url().optional(),
    })
    .refine(exampleIsLabeled, { message: exampleMessage }),
});

const lab = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/lab' }),
  schema: base
    .extend({
      date: z.coerce.date(),
      status: z.enum(['activo', 'pausado', 'archivado']),
      maturity: z.enum(maturities),
      repo: z.url().optional(),
      demo: z.url().optional(),
      /** false = no se muestra como demo de la consultoría (por ejemplo, la tesis en grupo). */
      kobalytics: z.boolean().default(true),
    })
    .refine(exampleIsLabeled, { message: exampleMessage }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: base
    .extend({
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      /** Versión corta para reciclar en redes sociales. */
      social: z.string().max(280).optional(),
    })
    .refine(exampleIsLabeled, { message: exampleMessage }),
});

const now = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/now' }),
  schema: base
    .extend({ date: z.coerce.date() })
    .refine(exampleIsLabeled, { message: exampleMessage }),
});

const paginas = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/paginas' }),
  schema: base.refine(exampleIsLabeled, { message: exampleMessage }),
});

export const collections = { proyectos, investigacion, lab, blog, now, paginas };
