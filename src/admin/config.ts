/**
 * Panel de edición (/admin/) con Sveltia CMS. Guarda cada cambio como commit en `main`:
 * GitHub Actions lo revisa y, si pasa, publica el sitio.
 * El acceso usa un token de GitHub de Kevin, que solo vive en su navegador (regla R9).
 */
import type { CmsConfig } from '@sveltia/cms';

const text = (name: string, label: string, extra = {}) => ({
  name,
  label,
  widget: 'string',
  ...extra,
});
const long = (name: string, label: string, extra = {}) => ({
  name,
  label,
  widget: 'text',
  ...extra,
});
const optional = { required: false };

/** Texto en los dos idiomas: { es, en }. */
const both = (name: string, label: string, extra = {}, field = text) => ({
  name,
  label,
  widget: 'object',
  fields: [field('es', 'Español'), field('en', 'Inglés')],
  ...extra,
});
const list = (name: string, label: string, fields: object[], summary: string, extra = {}) => ({
  name,
  label,
  widget: 'list',
  collapsed: true,
  summary,
  fields,
  ...extra,
});
const points = (name: string, label: string) =>
  list(name, label, [long('es', 'Español'), long('en', 'Inglés')], '{{es}}', optional);

const cv = [
  both('headline', 'Título bajo tu nombre'),
  both('summary', 'Perfil profesional (CV y portada)'),
  both('location', 'Ubicación'),
  list(
    'experience',
    'Experiencia',
    [
      both('role', 'Cargo'),
      both('org', 'Lugar', {
        hint: 'No escribas el nombre de tu empresa ni de sus clientes: esto es público.',
      }),
      both('period', 'Fechas'),
      { name: 'start', label: 'Año de inicio', widget: 'number', value_type: 'int' },
      points('points', 'Logros'),
    ],
    '{{role.es}}',
  ),
  list(
    'education',
    'Educación',
    [
      both('degree', 'Título'),
      text('school', 'Universidad'),
      text('period', 'Fechas'),
      both('status', 'Estado', optional),
      points('points', 'Detalles'),
    ],
    '{{degree.es}}',
  ),
  list(
    'skills',
    'Habilidades',
    [
      both('group', 'Grupo'),
      {
        name: 'items',
        label: 'Habilidades',
        widget: 'list',
        field: text('item', 'Habilidad'),
        hint: 'Si cambia en inglés, escribe: español|inglés. Ejemplo: regresión|regression',
      },
    ],
    '{{group.es}}',
  ),
  { name: 'learning', label: 'En formación', widget: 'list', field: text('item', 'Tema') },
  list(
    'certifications',
    'Certificaciones',
    [
      text('name', 'Nombre', { hint: 'Si cambia en inglés, escribe: español|inglés' }),
      text('issuer', 'Institución', optional),
      both('date', 'Fecha', optional),
    ],
    '{{name}}',
  ),
  list('languages', 'Idiomas', [both('name', 'Idioma'), both('level', 'Nivel')], '{{name.es}}'),
  list('interests', 'Intereses', [text('es', 'Español'), text('en', 'Inglés')], '{{es}}'),
];

const price = (name: string, label: string) => ({
  name,
  label,
  widget: 'number',
  value_type: 'float',
  min: 0,
  required: false,
  hint: 'En dólares. Vacío = «Precio por definir».',
});
const prices = [
  price('tablero', 'Tablero de datos'),
  price('reportes', 'Reportes automáticos'),
  price('pronostico', 'Pronóstico'),
  price('web', 'Página web'),
  price('sistema', 'Sistema a medida'),
  price('soporte', 'Soporte'),
  price('tesis', 'Revisión de tesis'),
  price('clases_estadistica', 'Clases de estadística'),
  price('clases_datos', 'Clases de datos'),
  price('clases_matematicas', 'Clases de matemáticas'),
];

const workshop = [
  {
    name: 'precio',
    label: 'Precio por las cuatro clases',
    widget: 'number',
    value_type: 'float',
    min: 0,
    required: false,
    hint: 'En dólares. Con precio y fechas, el botón cambia a «Quiero inscribirme».',
  },
  text('fechas', 'Fechas y hora', {
    ...optional,
    hint: 'Escribe días, hora y zona horaria. Vacío = «Por definir».',
  }),
  text('duracion', 'Duración de cada clase', { ...optional, hint: 'Vacío = no se muestra.' }),
];

const testimonials = [
  list(
    'items',
    'Testimonios',
    [
      both('text', 'Lo que dijo', { hint: 'Copia sus palabras, sin adornarlas.' }, long),
      text('name', 'Nombre como quiere aparecer'),
      both('detail', 'Quién es', { hint: 'Ejemplo: Tesista de maestría, Colombia' }),
      {
        name: 'permission',
        label: 'Me dio permiso por escrito para publicarlo',
        widget: 'boolean',
        default: false,
        hint: 'Si no está marcado, no aparece en la web.',
      },
    ],
    '{{name}}',
    optional,
  ),
];

const day = (name: string, label: string, extra = {}) => ({
  name,
  label,
  widget: 'datetime',
  format: 'YYYY-MM-DD',
  time_format: false,
  ...extra,
});
/** Modo texto: el editor visual podría alterar los componentes de los .mdx. */
const body = { name: 'body', label: 'Texto', widget: 'richtext', modes: ['raw'] };
const page = [text('title', 'Título'), long('summary', 'Resumen'), body];

const file = (name: string, label: string, path: string, fields: object[]) => ({
  name,
  label,
  file: path,
  fields,
});
const langs = [
  ['es', 'español'],
  ['en', 'inglés'],
] as const;

export const config = {
  load_config_file: false,
  backend: {
    name: 'github',
    repo: 'Kevinsiq/Kevinsiq.github.io',
    branch: 'main',
    auth_methods: ['token'],
    commit_messages: {
      create: 'content: crea {{slug}}',
      update: 'content: actualiza {{slug}}',
      delete: 'content: elimina {{slug}}',
      uploadMedia: 'content: sube {{path}}',
      deleteMedia: 'content: elimina {{path}}',
    },
  },
  site_url: 'https://kevinsiq.github.io',
  media_folder: 'public/media',
  public_folder: '/media',
  output: { json: { indent_style: 'space', indent_size: 2 } },
  collections: [
    {
      name: 'datos',
      label: 'CV, precios y testimonios',
      files: [
        file('cv', 'CV', 'src/data/cv.json', cv),
        file('precios', 'Precios de Kobalytics', 'src/data/precios.json', prices),
        file('taller', 'Taller de tesis', 'src/data/taller.json', workshop),
        file('testimonios', 'Testimonios', 'src/data/testimonios.json', testimonials),
      ],
    },
    {
      name: 'paginas',
      label: 'Páginas',
      files: [
        file('sobre-mi', 'Sobre mí (español)', 'src/content/paginas/es/sobre-mi.md', page),
        file('about', 'Sobre mí (inglés)', 'src/content/paginas/en/about.md', page),
      ],
    },
    ...langs.map(([lang, label]) => ({
      name: `now-${lang}`,
      label: `Now (${label})`,
      folder: `src/content/now/${lang}`,
      extension: 'md',
      format: 'yaml-frontmatter',
      create: false,
      delete: false,
      fields: [text('title', 'Título'), long('summary', 'Resumen'), day('date', 'Fecha'), body],
    })),
    ...langs.map(([lang, label]) => ({
      name: `proyectos-${lang}`,
      label: `Proyectos (${label})`,
      folder: `src/content/proyectos/${lang}`,
      extension: 'mdx',
      format: 'yaml-frontmatter',
      create: false,
      delete: false,
      fields: [
        text('title', 'Título'),
        long('summary', 'Resumen'),
        text('role', 'Rol'),
        text('period', 'Fechas'),
        body,
      ],
    })),
    ...langs.map(([lang, label]) => ({
      name: `blog-${lang}`,
      label: `Blog (${label})`,
      folder: `src/content/blog/${lang}`,
      extension: 'mdx',
      format: 'yaml-frontmatter',
      create: false,
      delete: false,
      fields: [text('title', 'Título'), long('summary', 'Resumen'), day('date', 'Fecha'), body],
    })),
  ],
} as unknown as CmsConfig;
