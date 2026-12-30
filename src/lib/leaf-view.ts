/** Textos y mapa de calor del demo de hojas de fréjol. */
import raw from '../data/hojas-demo.json';
import samples from '../data/hojas-ejemplos.json';
import { kpi, num, percent } from './format';
import type { Reading } from './leaf-net';
import type { Lang } from '../i18n/ui';

const r = raw.resultados;
const sick = r.confusion
  .slice(1)
  .flat()
  .reduce((a, b) => a + b, 0);
export { samples };
export const names: Record<Lang, [string, string, string]> = {
  es: ['Sana', 'Mancha angular', 'Roya'],
  en: ['Healthy', 'Angular leaf spot', 'Bean rust'],
};

/** `truth`: respuesta de los expertos, solo en las fotos de ejemplo. */
export function readingView(lang: Lang, v: Reading, truth?: number) {
  const es = lang === 'es';
  const top = v.odds.indexOf(Math.max(...v.odds));
  const name = names[lang][top]!;
  const strange = v.likeness < r.parecido_minimo;
  const unsure = v.odds[top]! < r.umbral;
  const insight = strange
    ? es
      ? 'No se parece a las hojas que conozco. Prefiero no responder.'
      : 'This does not look like the leaves I know. I would rather not answer.'
    : unsure
      ? es
        ? `No estoy seguro. Podría ser: ${name.toLowerCase()}.`
        : `I am not sure. It could be: ${name.toLowerCase()}.`
      : es
        ? `${top ? 'Parece ' : 'Parece una hoja '}${name.toLowerCase()}.`
        : `It looks ${top ? `like ${name.toLowerCase()}` : 'healthy'}.`;
  // Si no parece una hoja conocida, los porcentajes no significan nada: no se muestran.
  const bars = (strange ? [] : v.odds)
    .map(
      (p, i) =>
        `<li${i === top ? ' class="first"' : ''}><span>${names[lang][i]}</span><span class="track"><i style="width:${(p * 100).toFixed(1)}%"></i></span><strong>${percent(p, lang)}</strong></li>`,
    )
    .join('');
  const check =
    truth === undefined
      ? es
        ? 'Es tu foto, así que nadie ha confirmado la respuesta.'
        : 'This is your photo, so nobody has confirmed the answer.'
      : `${es ? 'Los expertos dijeron' : 'The experts said'}: ${names[lang][truth]!.toLowerCase()}. ${
          strange || unsure
            ? es
              ? 'El modelo no se arriesgó.'
              : 'The model did not commit.'
            : truth === top
              ? es
                ? 'El modelo acertó.'
                : 'The model was right.'
              : es
                ? 'El modelo se equivocó.'
                : 'The model was wrong.'
        }`;
  return { insight, bars, check, top };
}

/** Pinta en 7 × 7 las zonas que más empujaron la respuesta; el navegador la agranda suavizada. */
export function heat(zones: Float32Array, side: number) {
  const max = Math.max(...zones, 1e-6);
  const px = new Uint8ClampedArray(side * side * 4);
  zones.forEach((v, i) => px.set([255, 140, 0, Math.max(0, v / max) * 190], i * 4));
  return px;
}

export const leafKpis = (lang: Lang) => {
  const es = lang === 'es';
  return [
    kpi(
      es ? 'Acierta' : 'Gets it right',
      percent(r.aciertos, lang),
      es
        ? `en ${r.fotos[2]} fotos nunca vistas (${num(r.ic95[0]! * 100, lang)} a ${percent(r.ic95[1]!, lang)})`
        : `on ${r.fotos[2]} unseen photos (${num(r.ic95[0]! * 100, lang)} to ${percent(r.ic95[1]!, lang)})`,
    ),
    kpi(
      es ? 'Hojas enfermas detectadas' : 'Diseased leaves caught',
      percent(r.enferma_detectada, lang),
      es ? `de las ${sick} enfermas de la prueba` : `of the ${sick} diseased ones in the test`,
    ),
    kpi(
      es ? 'Se anima a responder' : 'Commits to an answer',
      percent(r.responde, lang),
      es
        ? `y ahí acierta ${percent(r.aciertos_si_responde, lang)}`
        : `and is then right ${percent(r.aciertos_si_responde, lang)}`,
    ),
  ].join('');
};

/** Cuánto acierta el modelo según qué parte de la foto ve o se cambia. */
export const clues = (lang: Lang): [string, number][] =>
  lang === 'es'
    ? [
        ['La foto como es', r.final.completa],
        ['Con el borde de otra foto', r.final.borde_cambiado],
        ['Solo el centro', r.final.solo_centro],
        ['Solo el borde, sin ver el centro', r.final.solo_fondo],
        ['Al azar', 1 / 3],
      ]
    : [
        ['The photo as it is', r.final.completa],
        ['With the edge of another photo', r.final.borde_cambiado],
        ['Only the centre', r.final.solo_centro],
        ['Only the edge, centre hidden', r.final.solo_fondo],
        ['By chance', 1 / 3],
      ];
