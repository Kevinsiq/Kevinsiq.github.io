/**
 * Configuración del chequeo de privacidad (scripts/check-privacy.mjs).
 *
 * IMPORTANTE: este archivo es PÚBLICO. Aquí NO van nombres de empresas,
 * proyectos privados ni el teléfono. Esos términos viven fuera del repo:
 *   - En local: archivo `.privacy-terms.local` (ignorado por Git), un término por línea.
 *   - En GitHub Actions: secret `PRIVACY_TERMS`, un término por línea.
 * Para ampliar la lista, agrega líneas en esos dos lugares.
 */
export default {
  /** Archivo local con términos prohibidos (uno por línea; # para comentarios). */
  localTermsFile: '.privacy-terms.local',
  /** Variable de entorno con términos prohibidos (uno por línea). */
  envVar: 'PRIVACY_TERMS',

  /** Rutas que no se revisan (prefijos relativos a la raíz del repo). */
  exclude: [
    'source-material/',
    'scripts/check-privacy.mjs',
    'scripts/privacy.config.mjs',
    'node_modules/',
    'package-lock.json',
    // Índice de búsqueda comprimido; su contenido sale del HTML, que sí se revisa.
    'dist/pagefind/',
    // Librería del panel /admin/ (terceros). Solo recibe módulos de node_modules (astro.config.mjs).
    'dist/_panel/',
  ],

  /** Extensiones binarias que no se leen como texto. */
  binaryExtensions: [
    '.png',
    '.jpg',
    '.jpeg',
    '.webp',
    '.avif',
    '.gif',
    '.ico',
    '.woff',
    '.woff2',
    '.pdf',
  ],

  /**
   * Coincidencias de los patrones genéricos que SÍ se pueden publicar, con aprobación de Kevin.
   * - 593984861148: WhatsApp de Kobalytics (aprobado dic 2026; solo en /kobalytics/).
   */
  allowed: ['593984861148'],

  /** Patrones genéricos: teléfonos de Ecuador y cosas con forma de token o secreto. */
  patterns: [
    { name: 'teléfono móvil de Ecuador', regex: /(?:\+?593[\s.-]?|\b0)9\d(?:[\s.-]?\d){7}\b/g },
    {
      name: 'token de GitHub',
      regex: /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/g,
    },
    { name: 'clave de API (sk-)', regex: /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}\b/g },
    { name: 'clave de AWS', regex: /\bAKIA[0-9A-Z]{16}\b/g },
    { name: 'clave de Google', regex: /\bAIza[0-9A-Za-z_-]{35}\b/g },
    { name: 'token de Slack', regex: /\bxox[abposr]-[A-Za-z0-9-]{10,}\b/g },
    { name: 'llave privada', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
    {
      name: 'asignación de secreto',
      regex: /\b(?:api[_-]?key|secret|password|token)\s*[:=]\s*['"][^'"\s]{12,}['"]/gi,
    },
  ],
};
