/**
 * Imágenes para redes sociales (Open Graph), generadas en el build:
 * satori dibuja un SVG con la tipografía del sitio y sharp lo pasa a PNG.
 * Sin servicios externos.
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import satori from 'satori';
import sharp from 'sharp';
import { person } from '../i18n/site';

const require = createRequire(import.meta.url);
const fontPath = (weight: 400 | 600) =>
  require.resolve(`@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-${weight}-normal.woff`);

let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 600; style: 'normal' }[]>;
const loadFonts = () =>
  (fonts ??= Promise.all(
    ([400, 600] as const).map(async (weight) => ({
      name: 'IBM Plex Sans',
      data: await readFile(fontPath(weight)),
      weight,
      style: 'normal' as const,
    })),
  ));

// Colores del tema claro (src/styles/tokens.css).
const c = { bg: '#fafaf8', text: '#161616', muted: '#5a5a57', accent: '#a1452a', grid: '#e7e5e0' };

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
});

export type OgInput = {
  eyebrow: string;
  title: string;
  summary?: string;
};

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export async function renderOg({ eyebrow, title, summary }: OgInput): Promise<Buffer> {
  const titleSize = title.length > 70 ? 52 : title.length > 40 ? 60 : 72;
  const tree = h(
    'div',
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '60px 80px 64px',
      background: c.bg,
      color: c.text,
      fontFamily: 'IBM Plex Sans',
      borderTop: `12px solid ${c.accent}`,
    },
    [
      h('div', { display: 'flex', flexDirection: 'column', gap: 24, width: OG_WIDTH - 160 }, [
        h('div', { fontSize: 28, color: c.accent, fontWeight: 600 }, eyebrow),
        h(
          'div',
          { fontSize: titleSize, fontWeight: 600, lineHeight: 1.12, letterSpacing: -1 },
          title,
        ),
        summary
          ? h('div', { fontSize: 30, color: c.muted, lineHeight: 1.35 }, summary)
          : h('div', {}, ''),
      ]),
      h(
        'div',
        {
          display: 'flex',
          justifyContent: 'space-between',
          width: OG_WIDTH - 160,
          fontSize: 26,
          color: c.muted,
          paddingTop: 24,
          borderTop: `2px solid ${c.grid}`,
        },
        [
          h('div', { color: c.text, fontWeight: 600 }, person.name),
          h('div', {}, 'kevinsiq.github.io'),
        ],
      ),
    ],
  );
  const svg = await satori(tree as Parameters<typeof satori>[0], {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: await loadFonts(),
  });
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}

/** Recorta un texto largo sin cortar palabras. */
export function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max).replace(/\s+\S*$/, '')}…`;
}
