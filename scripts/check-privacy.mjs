#!/usr/bin/env node
/**
 * Chequeo de privacidad: falla (código 1) si en el código fuente o en dist/
 * aparece un término prohibido o algo con forma de secreto.
 * Uso: npm run privacy   (correr después de `npm run build` para revisar dist/)
 *
 * Nunca imprime el término encontrado (los logs de Actions son públicos):
 * solo el archivo, la línea y el número del término en la lista.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import config from './privacy.config.mjs';

const root = process.cwd();
const toPosix = (p) => p.split(sep).join('/');

function loadTerms() {
  const raw = [process.env[config.envVar] ?? ''];
  if (existsSync(config.localTermsFile)) raw.push(readFileSync(config.localTermsFile, 'utf8'));
  return [
    ...new Set(
      raw
        .join('\n')
        .split(/\r?\n/)
        .map((t) => t.trim())
        .filter((t) => t && !t.startsWith('#')),
    ),
  ];
}

function sourceFiles() {
  const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    encoding: 'utf8',
  });
  return out.split('\n').filter(Boolean);
}

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [toPosix(relative(root, full))];
  });
}

const isExcluded = (file) =>
  config.exclude.some((p) => file === p || file.startsWith(p)) ||
  config.binaryExtensions.includes(extname(file).toLowerCase());

const terms = loadTerms();
if (terms.length === 0) {
  const msg = `No hay términos prohibidos cargados (${config.localTermsFile} o secret ${config.envVar}).`;
  if (process.env.CI) {
    console.error(`✗ ${msg} Configura el secret en GitHub antes de desplegar.`);
    process.exit(1);
  }
  console.warn(`! ${msg} Solo se revisan patrones genéricos.`);
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const termRegexes = terms.map((t, i) => ({
  name: `término #${i + 1} de la lista privada`,
  regex: new RegExp(escape(t).replace(/\s+/g, '\\s+'), 'gi'),
}));
const allowed = new Set(config.allowed ?? []);
/** Solo los patrones genéricos admiten excepciones; la lista privada nunca. */
const checks = [...termRegexes, ...config.patterns.map((p) => ({ ...p, allowList: true }))];
const onlyAllowed = (line, regex) => {
  const matches = line.match(
    new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : regex.flags + 'g'),
  );
  return matches !== null && matches.every((m) => allowed.has(m.replace(/[^\d]/g, '')));
};

const distExists = existsSync('dist');
const files = [...new Set([...sourceFiles(), ...walk('dist')])].filter(
  (f) => existsSync(f) && !isExcluded(f),
);

let findings = 0;
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  for (const { name, regex, allowList } of checks) {
    regex.lastIndex = 0;
    lines.forEach((line, i) => {
      regex.lastIndex = 0;
      if (regex.test(line) && !(allowList && onlyAllowed(line, regex))) {
        findings++;
        console.error(`✗ ${file}:${i + 1} → ${name}`);
      }
    });
  }
}

if (!distExists)
  console.warn('! No existe dist/: corre `npm run build` antes para revisar el sitio generado.');
if (findings > 0) {
  console.error(`\n✗ Chequeo de privacidad: ${findings} hallazgo(s). Despliegue bloqueado.`);
  process.exit(1);
}
console.log(
  `✓ Chequeo de privacidad: ${files.length} archivos revisados, ${checks.length} reglas, sin hallazgos.`,
);
