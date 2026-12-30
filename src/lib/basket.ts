/** Qué se compra junto (clientes-y-compras/analisis.py). */
import raw from '../data/canasta-demo.json';
import type { Field, Values } from './form-demos';
import { kpi, num, percent } from './format';
import { table, type View } from './paste';
import type { Lang } from '../i18n/ui';

/** Productos que se muestran, con su nombre en los dos idiomas. Los datos vienen en inglés. */
const spanish: Record<string, string> = {
  'Pink regency teacup and saucer': 'Taza de té rosada con plato',
  'Green regency teacup and saucer': 'Taza de té verde con plato',
  'Roses regency teacup and saucer': 'Taza de té con rosas y plato',
  'Regency cakestand 3 tier': 'Base para pasteles de 3 pisos',
  'Baking set spaceboy design': 'Juego de repostería astronauta',
  'Baking set 9 piece retrospot': 'Juego de repostería de lunares, 9 piezas',
  'Red stripe ceramic drawer knob': 'Perilla de cajón a rayas rojas',
  'Blue stripe ceramic drawer knob': 'Perilla de cajón a rayas azules',
  'White spot red ceramic drawer knob': 'Perilla de cajón roja con puntos',
  'Clear drawer knob acrylic edwardian': 'Perilla de cajón transparente',
  'Childrens cutlery retrospot red': 'Cubiertos infantiles rojos',
  'Childrens cutlery polkadot pink': 'Cubiertos infantiles rosados',
  'Lunch bag red retrospot': 'Lonchera de tela roja de lunares',
  'Alarm clock bakelike ivory': 'Despertador marfil',
  'Alarm clock bakelike red': 'Despertador rojo',
  'Alarm clock bakelike green': 'Despertador verde',
  'Alarm clock bakelike pink': 'Despertador rosado',
  'Blue diner wall clock': 'Reloj de pared azul',
  'Red diner wall clock': 'Reloj de pared rojo',
  'Ivory diner wall clock': 'Reloj de pared marfil',
  'Jumbo bag pears': 'Bolsa grande de peras',
  'Jumbo bag apples': 'Bolsa grande de manzanas',
  'Jumbo bag vintage leaf': 'Bolsa grande de hojas',
  'Jumbo bag vintage doily': 'Bolsa grande de encaje',
  'Jumbo bag red retrospot': 'Bolsa grande roja de lunares',
  'Dolly girl lunch box': 'Lonchera muñeca',
  'Spaceboy lunch box': 'Lonchera astronauta',
  'Lunch box i love london': 'Lonchera Londres',
  'Lunch bag dolly girl design': 'Lonchera de tela muñeca',
  'Set/6 red spotty paper plates': '6 platos de papel rojos',
  'Set/20 red retrospot paper napkins': '20 servilletas rojas',
  'Paper bunting retrospot': 'Banderines de papel de lunares',
  'Pack of 72 retrospot cake cases': '72 moldes de papel para pastelitos',
  'Gardeners kneeling pad cup of tea': 'Cojín de jardinero, taza de té',
  'Gardeners kneeling pad keep calm': 'Cojín de jardinero, «Keep calm»',
  'Lunch bag vintage doily': 'Lonchera de tela de encaje',
  'Spotty bunting': 'Banderines de tela de lunares',
  'Round snack boxes set of 4 fruits': '4 cajas redondas de frutas',
  'Round snack boxes set of4 woodland': '4 cajas redondas del bosque',
  'Strawberry lunch box with cutlery': 'Lonchera de fresas con cubiertos',
  'Red kitchen scales': 'Balanza de cocina roja',
  'Ivory kitchen scales': 'Balanza de cocina marfil',
  'Set of 3 cake tins pantry design': '3 latas para pasteles',
  'White hanging heart t-light holder': 'Portavelas de corazón blanco',
};
const order = [
  'Pink regency teacup and saucer',
  'Set/6 red spotty paper plates',
  'Dolly girl lunch box',
  'Red stripe ceramic drawer knob',
  'Alarm clock bakelike ivory',
  'Jumbo bag pears',
  'Baking set spaceboy design',
  'Childrens cutlery retrospot red',
  'Blue diner wall clock',
  'Round snack boxes set of 4 fruits',
  'Gardeners kneeling pad cup of tea',
  'Red kitchen scales',
];
const products = order.map((n) => raw.productos.find((p) => p.nombre === n)!);
const nameOf = (n: string, lang: Lang) =>
  lang === 'es'
    ? (spanish[n] ?? n)
    : n.replace('of4', 'of 4').replace('i love london', 'I love London');

export const fields = (lang: Lang): Field[] => [
  {
    name: 'product',
    kind: 'select',
    label: lang === 'es' ? 'Producto que ya está en la compra' : 'Product already in the basket',
    value: '0',
    options: products.map((p, i) => [String(i), nameOf(p.nombre, lang)]),
  },
];

export function view(lang: Lang, v: Values): View {
  const es = lang === 'es';
  const p = products[Number(v.product)] ?? products[0]!;
  // Menos del doble de lo normal no se sugiere: puede ser solo que ese producto se vende mucho.
  const mates = p.con.filter((c) => c.veces >= 2);
  const [first] = mates;
  const row = (c: (typeof p.con)[number], mark: boolean) => ({
    mark,
    cells: [
      nameOf(c.nombre, lang),
      percent(c.junto, lang),
      percent(c.solo, lang),
      `${num(c.veces, lang, 1)}×`,
      percent(c.despues, lang),
    ],
  });
  const head = es
    ? ['Producto', 'Con él', 'En general', 'Veces', 'Después']
    : ['Product', 'With it', 'Overall', 'Times', 'Later'];
  return {
    insight: es
      ? `De cada 100 compras con «${nameOf(p.nombre, lang)}», ${num(first!.junto * 100, lang)} llevan también «${nameOf(first!.nombre, lang)}».`
      : `Out of 100 baskets with “${nameOf(p.nombre, lang)}”, ${num(first!.junto * 100, lang)} also have “${nameOf(first!.nombre, lang)}”.`,
    about: es
      ? `En una compra cualquiera, ese segundo producto aparece en ${num(first!.solo * 100, lang)} de cada 100. Esa diferencia es la que vale: no cuánto se vende, sino cuánto más se vende en compañía.`
      : `In any basket, that second product appears in ${num(first!.solo * 100, lang)} out of 100. That difference is what matters: not how much it sells, but how much more it sells in company.`,
    kpis: [
      kpi(
        es ? 'Compras con este producto' : 'Baskets with this product',
        num(p.facturas, lang),
        es ? 'en nueve meses' : 'in nine months',
      ),
      kpi(
        es ? 'Acierto al sugerir por compañía' : 'Hit rate suggesting by company',
        percent(raw.aciertos.compania, lang),
        es
          ? 'de las veces, en los tres meses siguientes'
          : 'of the time, over the next three months',
      ),
      kpi(
        es ? 'Acierto al sugerir lo más vendido' : 'Hit rate suggesting best sellers',
        percent(raw.aciertos.vendidos, lang),
        es ? 'de las veces, en esos mismos meses' : 'of the time, over the same months',
      ),
    ].join(''),
    cards: [
      {
        title: es ? 'Lo que yo sugeriría' : 'What I would suggest',
        wide: true,
        html: `${table(
          head,
          mates.map((c, i) => row(c, i === 0)),
        )}<p class="small">${es ? '«Con él»: de las compras con este producto, cuántas llevan el otro. «En general»: de todas las compras. «Después»: lo mismo que «Con él», en tres meses que el análisis no había visto.' : '“With it”: of the baskets with this product, how many have the other. “Overall”: of all baskets. “Later”: same as “With it”, in three months the analysis had not seen.'}</p>`,
      },
      {
        title: es
          ? 'Lo que saldría si miras solo lo más vendido'
          : 'What you would get from best sellers alone',
        wide: true,
        html: `${table(
          head,
          p.vendidos.map((c) => row(c, false)),
        )}<p class="small">${es ? 'Cerca de 1× significa que se compra igual con o sin este producto.' : 'Around 1× means it sells the same with or without this product.'}</p>`,
      },
    ],
  };
}
