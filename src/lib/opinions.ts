/** Tono y tema de comentarios en español. El modelo sale de opiniones/modelo.py. */
import model from '../data/opiniones-modelo.json';
import raw from '../data/opiniones-demo.json';
import { escapeHtml, kpi, num, percent } from './format';
import type { View } from './paste';
import type { Lang } from '../i18n/ui';

const terms = new Map(Object.entries(model.t as unknown as Record<string, [number, number]>));
const plain = (t: string) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

/** Probabilidad de que sea una queja, y cuánto empujó cada término. */
export function tone(text: string) {
  const words = plain(text).match(/[a-z0-9]+/g) ?? [];
  const count = new Map<string, number>();
  words.forEach((w, i) => {
    for (const t of i + 1 < words.length ? [w, `${w} ${words[i + 1]}`] : [w])
      if (terms.has(t)) count.set(t, (count.get(t) ?? 0) + 1);
  });
  const parts = [...count].map(([t, n]) => ({
    t,
    x: (1 + Math.log(n)) * terms.get(t)![0],
    w: terms.get(t)![1],
  }));
  const size = Math.hypot(...parts.map((p) => p.x)) || 1;
  const push = parts.map((p) => ({ term: p.t, value: (p.x / size) * p.w }));
  const z = model.base + push.reduce((s, p) => s + p.value, 0);
  return { bad: 1 / (1 + Math.exp(-z)), push, known: parts.length > 0 };
}
/** Palabras de enlace: pesan en el cálculo, pero resaltarlas no explica nada. */
const small = new Set(
  'a al con de del el en es la las lo los me mi para que se su un una y dos fue'.split(' '),
);
type Mood = 'good' | 'mixed' | 'bad';
const mood = (r: { bad: number; known: boolean }): Mood =>
  !r.known || (r.bad >= 0.3 && r.bad <= 0.7) ? 'mixed' : r.bad > 0.7 ? 'bad' : 'good';

const topics = [
  {
    es: 'Talla',
    en: 'Size',
    re: /\b(talla|talle|chic[oa]s?|grandes?|pequen[oa]s?|ajust\w+|apretad\w+|holgad\w+|numero)\b/,
  },
  {
    es: 'Calidad',
    en: 'Quality',
    re: /\b(calidad|telas?|material\w*|costuras?|romp\w+|rot[oa]s?|descos\w+|destin\w+|resisten\w*|durab\w+|dur[oa]n?|cierre|cremallera|suela)\b/,
  },
  {
    es: 'Precio',
    en: 'Price',
    re: /\b(precios?|barat\w+|car[oa]s?|carisim\w+|vale|dinero|plata|oferta|economic\w+)\b/,
  },
  {
    es: 'Comodidad',
    en: 'Comfort',
    re: /\b(comod\w+|incomod\w+|suaves?|aprieta\w*|roza\w*|liger\w+|abriga\w*|calentit\w+)\b/,
  },
  {
    es: 'Aspecto',
    en: 'Looks',
    re: /\b(color\w*|disen\w+|bonit\w+|lind\w+|hermos\w+|fe[oa]s?|bell\w+|estilo|fotos?)\b/,
  },
  {
    es: 'Entrega y atención',
    en: 'Delivery and service',
    re: /\b(envios?|llego|llegaron|entrega\w*|demor\w+|tard\w+|paquete|caja|devol\w+|cambio|reembols\w+|vendedor\w*|atencion)\b/,
  },
];

export const opinionSample = () =>
  `El vestido es hermoso y la tela es de muy buena calidad.
Pedí talla M y me quedó demasiado grande, parece una L.
Llegó antes de lo esperado y muy bien empacado.
Se descosió la primera vez que lo lavé. Muy mala calidad.
Cómodos y bonitos, los uso todos los días.
La talla no corresponde, es mucho más chica. Tuve que devolverlos.
Buen precio, pero la tela es muy fina.
Me encantó, el color es igual al de la foto.
El envío demoró tres semanas y nadie contestaba.
Excelente compra, lo recomiendo.
Me quedó pequeño aunque pedí mi talla de siempre.
Muy cómodo, abriga bastante y no pesa.
El cierre se rompió a los dos días.
Lindo diseño, pero la talla viene pequeña.
Perfecto para el trabajo, muy buena tela.
No es lo que muestra la foto, el color es otro.
Buena relación entre calidad y precio.
Las zapatillas aprietan mucho, no las pude usar.
Mi hija está feliz, le queda perfecto.
Caro para lo que es, esperaba más.
La atención fue muy buena, me ayudaron con el cambio.
Pedí talla 38 y me mandaron una 40.
Está bien, cumple su función.
Muy bonita la chaqueta y muy buen precio.`;

export function opinionView(lang: Lang, text: string): string | View {
  const es = lang === 'es';
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/^"|"$/g, ''))
    .filter((l) => /\p{L}/u.test(l));
  if (lines.length < 3)
    return es
      ? 'Pega al menos tres comentarios, uno por línea.'
      : 'Paste at least three comments in Spanish, one per line.';
  if (lines.length > 3000)
    return es ? 'Aquí caben hasta 3.000 comentarios.' : 'Up to 3,000 comments fit here.';
  const all = lines.map((line) => {
    const r = tone(line);
    return { line, ...r, mood: mood(r) };
  });
  const count = (m: Mood) => all.filter((r) => r.mood === m).length;
  const share = (m: Mood) => count(m) / all.length;
  // El tema se mira por frases: «lindo diseño, pero la talla viene pequeña» habla bien de una cosa y mal de otra.
  const found = topics
    .map((t) => {
      const list = all.flatMap((r) => {
        const bits = r.line
          .split(/[.;!?]+|,?\s+(?:pero|aunque|sin embargo)\s+/i)
          .filter((b) => t.re.test(plain(b)));
        if (!bits.length) return [];
        return [mood(tone(bits.join('. ')))];
      });
      const bad = list.filter((m) => m === 'bad').length;
      return { name: t[lang], n: list.length, bad, good: list.filter((m) => m === 'good').length };
    })
    .filter((t) => t.n)
    .sort((a, b) => b.bad - a.bad || b.n - a.n);
  const top = found[0];
  const labels = es
    ? { good: 'Buena', mixed: 'Mixta', bad: 'Mala' }
    : { good: 'Good', mixed: 'Mixed', bad: 'Bad' };
  /** Marca las palabras sueltas que más empujaron hacia el tono elegido. */
  const show = (r: (typeof all)[number]) => {
    const key = new Set(
      r.push
        .filter((p) => (r.mood === 'bad' ? p.value > 0.25 : r.mood === 'good' && p.value < -0.25))
        .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
        .slice(0, 3)
        .flatMap((p) => p.term.split(' '))
        .filter((w) => !small.has(w)),
    );
    return r.line
      .slice(0, 400)
      .split(/([\p{L}\p{N}]+)/u)
      .map((w) => (key.has(plain(w)) ? `<mark>${escapeHtml(w)}</mark>` : escapeHtml(w)))
      .join('');
  };
  const rank = { bad: 0, mixed: 1, good: 2 };
  const list = [...all].sort((a, b) => rank[a.mood] - rank[b.mood] || b.bad - a.bad);
  return {
    insight:
      top && top.bad >= 2
        ? es
          ? `${top.name} es lo que más quejas reúne: ${top.bad} de ${top.n} menciones.`
          : `${top.name} gathers the most complaints: ${top.bad} of ${top.n} mentions.`
        : es
          ? 'No hay un tema que reúna muchas quejas.'
          : 'No topic gathers many complaints.',
    about: es
      ? 'Las mixtas son las que el modelo no tiene claras. Léelas tú: suelen mezclar algo bueno y algo malo.'
      : 'Mixed ones are those the model is unsure about. Read them yourself: they often combine good and bad.',
    kpis: [
      kpi(
        es ? 'Comentarios' : 'Comments',
        num(all.length, lang),
        es ? 'uno por línea' : 'one per line',
      ),
      ...(['good', 'mixed', 'bad'] as const).map((m) =>
        kpi(
          es ? `${labels[m]}s` : labels[m],
          percent(share(m), lang),
          es
            ? `${num(count(m), lang)} ${count(m) === 1 ? 'comentario' : 'comentarios'}`
            : `${num(count(m), lang)} ${count(m) === 1 ? 'comment' : 'comments'}`,
        ),
      ),
    ].join(''),
    cards: [
      {
        title: es ? 'De qué hablan' : 'What they talk about',
        wide: true,
        html: found.length
          ? `<p class="small"><span class="key two"></span>${es ? 'Mala' : 'Bad'}<span class="key quiet"></span>${es ? 'Mixta' : 'Mixed'}<span class="key"></span>${es ? 'Buena' : 'Good'}</p><ul class="race topics">${found.map((t) => `<li><span>${t.name}</span><span class="track">${[t.bad, t.n - t.bad - t.good, t.good].map((k, i) => (k ? `<i class="t${i}" style="flex:${k}"></i>` : '')).join('')}</span><strong>${t.n}</strong></li>`).join('')}</ul><p class="small">${es ? 'El número es cuántos comentarios mencionan cada tema.' : 'The number is how many comments mention each topic.'}</p>`
          : `<p>${es ? 'No reconocí los temas de ropa y calzado que este demo busca.' : 'I did not recognise the clothing topics this demo looks for.'}</p>`,
      },
      {
        title: es ? 'Comentario por comentario' : 'Comment by comment',
        wide: true,
        html: `<ul class="said">${list
          .slice(0, 40)
          .map(
            (r) =>
              `<li class="${r.mood}"><b>${labels[r.mood]}</b><span lang="es">${show(r)}</span></li>`,
          )
          .join(
            '',
          )}</ul><p class="small">${es ? `Resaltadas, las palabras que más pesaron, sin contar artículos ni enlaces.${list.length > 40 ? ' Se muestran 40, empezando por las peores.' : ''}` : `Highlighted, the words that weighed most, leaving out articles and linking words.${list.length > 40 ? ' Showing 40, worst first.' : ''}`}</p>`,
      },
    ],
  };
}
export const measured = raw;
