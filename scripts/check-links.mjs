/**
 * Chequeo de enlaces internos del sitio compilado (dist/).
 *
 * Para cada página HTML revisa href, src y srcset que apunten al propio sitio
 * (rutas que empiezan con "/" o la URL https://kevinsiq.github.io) y comprueba:
 *   - que el archivo exista en dist/ (página, imagen, RSS, etc.);
 *   - que los anclas (#id) existan en la página de destino.
 * Los enlaces externos no se consultan (sin red en el build).
 * Sale con código 1 si encuentra enlaces rotos.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const DIST = 'dist';
const SITE = 'https://kevinsiq.github.io';

if (!existsSync(DIST)) {
  console.error('✗ No existe dist/. Ejecuta primero npm run build.');
  process.exit(1);
}

/** Lista recursiva de archivos. */
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const htmlFiles = walk(DIST).filter((f) => f.endsWith('.html'));
const idCache = new Map();

/** Ids presentes en una página (para validar anclas). */
function idsOf(file) {
  if (!idCache.has(file)) {
    const html = readFileSync(file, 'utf8');
    idCache.set(file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  return idCache.get(file);
}

/** Convierte una ruta del sitio en el archivo de dist/ que la sirve. */
function resolveTarget(pathname) {
  const clean = decodeURIComponent(pathname);
  const candidates = clean.endsWith('/')
    ? [join(DIST, clean, 'index.html')]
    : [join(DIST, clean), join(DIST, clean, 'index.html'), join(DIST, `${clean}.html`)];
  return candidates.find((c) => existsSync(c) && statSync(c).isFile());
}

const attr = /\s(?:href|src)="([^"]+)"|\ssrcset="([^"]+)"/g;
const broken = [];
let checked = 0;

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const page =
    '/' +
    relative(DIST, file)
      .split(sep)
      .join('/')
      .replace(/index\.html$/, '');
  for (const m of html.matchAll(attr)) {
    const values = m[1] ? [m[1]] : m[2].split(',').map((s) => s.trim().split(/\s+/)[0]);
    for (const raw of values) {
      const value = raw.replaceAll('&amp;', '&');
      let url;
      if (value.startsWith('#')) url = new URL(page + value, SITE);
      else if (value.startsWith('/') && !value.startsWith('//')) url = new URL(value, SITE);
      else if (value.startsWith(SITE)) url = new URL(value);
      else continue; // externo, mailto:, data:, etc.
      checked++;
      const target = resolveTarget(url.pathname);
      if (!target) {
        broken.push(`${page} → ${value} (no existe)`);
        continue;
      }
      if (url.hash && target.endsWith('.html')) {
        const id = decodeURIComponent(url.hash.slice(1));
        if (id && !idsOf(target).has(id)) broken.push(`${page} → ${value} (ancla inexistente)`);
      }
    }
  }
}

if (broken.length) {
  console.error(`✗ Enlaces rotos: ${broken.length}`);
  for (const b of [...new Set(broken)]) console.error(`  ${b}`);
  process.exit(1);
}
console.log(
  `✓ Enlaces internos: ${checked} revisados en ${htmlFiles.length} páginas, ninguno roto.`,
);
