/**
 * Catálogo de /explora/: qué puede hacer la ciencia de datos en cada área y profesión.
 * Un proyecto aparece en varias puertas. Las puertas sin proyectos listos no se muestran.
 */
import type { Lang } from '../i18n/ui';

type Text = Record<Lang, string>;
type Kind = 'demo' | 'caso' | 'sistema' | 'guia';
type Data = 'reales' | 'sinteticos' | 'tuyos' | 'uso';

export interface Work {
  id: string;
  href: Text;
  kind: Kind;
  data: Data;
  /** La pregunta que responde. */
  title: Text;
  text: Text;
}

export interface Door {
  id: string;
  title: Text;
  /** Qué alcance tiene la estadística aquí. */
  lead: Text;
  questions: Record<Lang, string[]>;
  works: string[];
}

export const kinds: Record<Kind, Text> = {
  demo: { es: 'Interactivo', en: 'Interactive' },
  caso: { es: 'Caso', en: 'Case study' },
  sistema: { es: 'Sistema', en: 'System' },
  guia: { es: 'Guía gratis', en: 'Free guide' },
};
export const dataLabels: Record<Data, Text> = {
  reales: { es: 'Datos reales y públicos', en: 'Real, public data' },
  sinteticos: { es: 'Datos sintéticos', en: 'Synthetic data' },
  tuyos: { es: 'Admite tus datos', en: 'Works with your data' },
  uso: { es: 'En uso', en: 'In use' },
};

export const works: Work[] = [
  {
    id: 'pipeline',
    href: { es: '/lab/pipeline-de-datos/', en: '/en/lab/data-pipeline/' },
    kind: 'demo',
    data: 'sinteticos',
    title: {
      es: '¿Cuánto miente un reporte sin limpiar?',
      en: 'How wrong is a report on uncleaned data?',
    },
    text: {
      es: 'Recorre un pipeline por capas, apaga una regla de limpieza y mira cómo cambia el total.',
      en: 'Walk through a layered pipeline, switch off a cleaning rule and watch the total change.',
    },
  },
  {
    id: 'credito',
    href: { es: '/lab/riesgo-de-credito/', en: '/en/lab/credit-risk/' },
    kind: 'demo',
    data: 'reales',
    title: { es: '¿Le darías crédito?', en: 'Would you give them credit?' },
    text: {
      es: 'Describe a un cliente, mira su riesgo y por qué, y comprueba si el modelo trata igual a todos.',
      en: 'Describe a client, see the risk and why, and check whether the model treats everyone alike.',
    },
  },
  {
    id: 'ventas-kpi',
    href: { es: '/lab/tablero-ventas-kpi/', en: '/en/lab/sales-kpi-dashboard/' },
    kind: 'demo',
    data: 'sinteticos',
    title: { es: '¿Por qué cambiaron las ventas?', en: 'Why did sales change?' },
    text: {
      es: 'Un tablero que separa el efecto del precio y de las unidades, y señala dónde actuar primero.',
      en: 'A dashboard that splits price from volume and points to where to act first.',
    },
  },
  {
    id: 'diagnostico',
    href: { es: '/kobalytics/diagnostico-ventas/', en: '/en/kobalytics/sales-checkup/' },
    kind: 'demo',
    data: 'tuyos',
    title: { es: '¿Qué dice tu propio Excel?', en: 'What does your own Excel file say?' },
    text: {
      es: 'Abre tu archivo de ventas y mira qué cayó y qué cliente no ha vuelto. No sale de tu computadora.',
      en: 'Open your sales file and see what fell and who has not returned. It never leaves your computer.',
    },
  },
  {
    id: 'pronosticos',
    href: {
      es: '/kobalytics/competencia-de-pronosticos/',
      en: '/en/kobalytics/forecasting-contest/',
    },
    kind: 'demo',
    data: 'tuyos',
    title: { es: '¿Qué modelo predice mejor?', en: 'Which model predicts best?' },
    text: {
      es: 'Nueve modelos compiten sobre el pasado. Gana el que menos falla, con su margen de error.',
      en: 'Nine models compete on the past. The one that misses least wins, with its margin of error.',
    },
  },
  {
    id: 'diario',
    href: { es: '/lab/pronostico-diario/', en: '/en/lab/daily-forecast/' },
    kind: 'sistema',
    data: 'reales',
    title: {
      es: '¿Cuánto falló el pronóstico de ayer?',
      en: 'How far off was yesterday’s forecast?',
    },
    text: {
      es: 'Un modelo que corre solo cada tarde, pronostica la temperatura de mañana y publica sus errores.',
      en: 'A model that runs by itself every evening, forecasts tomorrow’s high and publishes its errors.',
    },
  },
  {
    id: 'clientes',
    href: { es: '/proyectos/clientes-por-irse/', en: '/en/projects/customer-churn/' },
    kind: 'caso',
    data: 'reales',
    title: { es: '¿Qué clientes están por irse?', en: 'Which customers are about to leave?' },
    text: {
      es: 'Un modelo ordena a quién llamar primero y se compara con la regla más simple.',
      en: 'A model ranks who to call first and is tested against the simplest rule.',
    },
  },
  {
    id: 'databricks',
    href: {
      es: '/proyectos/pronostico-demanda-databricks/',
      en: '/en/projects/demand-forecasting-databricks/',
    },
    kind: 'caso',
    data: 'reales',
    title: {
      es: '¿Cuánto se venderá de cada producto?',
      en: 'How much of each product will sell?',
    },
    text: {
      es: 'Pronóstico de demanda con Spark y Databricks, desde el archivo crudo hasta la predicción.',
      en: 'Demand forecasting with Spark and Databricks, from the raw file to the prediction.',
    },
  },
  {
    id: 'lote',
    href: { es: '/lab/tablero-proyeccion-por-lote/', en: '/en/lab/production-by-lot-dashboard/' },
    kind: 'demo',
    data: 'sinteticos',
    title: { es: '¿Cuánto producirá cada lote?', en: 'How much will each lot produce?' },
    text: {
      es: 'Proyecta la cosecha, la corrige con lo observado y muestra cuánto se equivoca.',
      en: 'Projects the harvest, corrects it with what was observed and shows how far off it is.',
    },
  },
  {
    id: 'quito',
    href: { es: '/lab/mapa-prioridad-quito/', en: '/en/lab/quito-priority-map/' },
    kind: 'demo',
    data: 'reales',
    title: {
      es: '¿Dónde hace más falta invertir?',
      en: 'Where is investment needed most?',
    },
    text: {
      es: 'Mapa de 7.175 sectores de Quito que combina censo, geografía y clustering.',
      en: 'A map of 7,175 Quito sectors that combines census, geography and clustering.',
    },
  },
  {
    id: 'guia-tesis',
    href: { es: '/aprende/que-prueba-uso/', en: '/aprende/que-prueba-uso/' },
    kind: 'guia',
    data: 'sinteticos',
    title: {
      es: '¿Cómo escribo mi resultado?',
      en: 'How do I write up my result? (in Spanish)',
    },
    text: {
      es: '16 pruebas con un ejemplo resuelto y la frase para tu tesis. En web y PDF.',
      en: '16 tests with a worked example and the sentence for your thesis. Web and PDF.',
    },
  },
  {
    id: 'pruebas',
    href: { es: '/kobalytics/que-prueba-uso/', en: '/en/kobalytics/which-test-to-use/' },
    kind: 'demo',
    data: 'tuyos',
    title: { es: '¿Qué prueba estadística uso?', en: 'Which statistical test should I use?' },
    text: {
      es: 'Tres preguntas y sabes qué prueba corresponde, qué revisar y cuántas encuestas necesitas.',
      en: 'Three questions tell you which test fits, what to check and how many responses you need.',
    },
  },
  {
    id: 'calidad',
    href: { es: '/proyectos/calidad-datos-maestros/', en: '/en/projects/master-data-quality/' },
    kind: 'caso',
    data: 'sinteticos',
    title: {
      es: '¿Y si un producto tiene cinco nombres?',
      en: 'What if one product has five names?',
    },
    text: {
      es: 'Auditoría y emparejamiento para que cada producto exista una sola vez.',
      en: 'Auditing and matching so that each product exists only once.',
    },
  },
  {
    id: 'hojas',
    href: { es: '/lab/hojas-de-frejol/', en: '/en/lab/bean-leaves/' },
    kind: 'demo',
    data: 'tuyos',
    title: { es: '¿Qué tiene esta hoja?', en: 'What is wrong with this leaf?' },
    text: {
      es: 'Una red neuronal mira una hoja de fréjol y dice si está sana. También muestra dónde miró.',
      en: 'A neural network looks at a bean leaf and says whether it is healthy. It also shows where it looked.',
    },
  },
  {
    id: 'control',
    href: { es: '/lab/control-de-calidad/', en: '/en/lab/quality-control/' },
    kind: 'demo',
    data: 'tuyos',
    title: { es: '¿Puedo entregar los resultados de hoy?', en: 'Can I release today’s results?' },
    text: {
      es: 'Control de calidad de un laboratorio clínico: detecta cuándo un equipo empieza a medir mal.',
      en: 'Quality control for a clinical laboratory: it spots when an analyser starts to drift.',
    },
  },
  {
    id: 'examen',
    href: { es: '/lab/analisis-de-examen/', en: '/en/lab/exam-analysis/' },
    kind: 'demo',
    data: 'tuyos',
    title: { es: '¿Mi examen está bien hecho?', en: 'Is my exam well made?' },
    text: {
      es: 'Descubre qué preguntas confunden y dónde puede estar mal la clave.',
      en: 'Find out which questions confuse and where the key may be wrong.',
    },
  },
  {
    id: 'cuestionario',
    href: { es: '/lab/analisis-de-cuestionario/', en: '/en/lab/questionnaire-analysis/' },
    kind: 'demo',
    data: 'tuyos',
    title: {
      es: '¿Mi cuestionario mide lo que creo?',
      en: 'Does my questionnaire measure what I think?',
    },
    text: {
      es: 'Fiabilidad, preguntas que sobran y cuántos temas mides de verdad.',
      en: 'Reliability, spare questions and how many themes you really measure.',
    },
  },
  {
    id: 'cursos',
    href: { es: '/lab/comparar-cursos/', en: '/en/lab/compare-courses/' },
    kind: 'demo',
    data: 'tuyos',
    title: { es: '¿Funcionó la nueva forma de enseñar?', en: 'Did the new way of teaching work?' },
    text: {
      es: 'Compara dos cursos aunque uno haya empezado mejor.',
      en: 'Compare two courses even if one started ahead.',
    },
  },
  {
    id: 'aviso',
    href: { es: '/lab/aviso-temprano/', en: '/en/lab/early-warning/' },
    kind: 'demo',
    data: 'reales',
    title: { es: '¿Quién necesita ayuda a tiempo?', en: 'Who needs help in time?' },
    text: {
      es: 'Qué estudiantes podrían abandonar, cuándo se sabe y a quién no ve el modelo.',
      en: 'Which students may drop out, when you can know and whom the model misses.',
    },
  },
  {
    id: 'nombres',
    href: { es: '/lab/unir-nombres/', en: '/en/lab/merge-names/' },
    kind: 'demo',
    data: 'tuyos',
    title: {
      es: '¿Cuántos proveedores tienes de verdad?',
      en: 'How many suppliers do you really have?',
    },
    text: {
      es: 'Pega una lista con nombres mal escritos y recibe una limpia, con lo dudoso aparte.',
      en: 'Paste a list of misspelled names and get a clean one, with doubtful cases set aside.',
    },
  },
  {
    id: 'impuesto',
    href: { es: '/lab/impuesto-y-tabaco/', en: '/en/lab/tobacco-tax/' },
    kind: 'demo',
    data: 'reales',
    title: { es: '¿Funcionó la medida?', en: 'Did the measure work?' },
    text: {
      es: 'Un impuesto al tabaco, tres formas de medir su efecto y una sola que compara bien.',
      en: 'A tobacco tax, three ways to measure its effect and only one that compares properly.',
    },
  },
  {
    id: 'futbol',
    href: { es: '/lab/quien-gana/', en: '/en/lab/who-wins/' },
    kind: 'demo',
    data: 'reales',
    title: { es: '¿Quién gana el partido?', en: 'Who wins the match?' },
    text: {
      es: 'La probabilidad de cada marcador, probada en 760 partidos que el modelo no había visto.',
      en: 'The probability of every score, tested on 760 matches the model had never seen.',
    },
  },
  {
    id: 'archivo',
    href: { es: '/lab/revisar-un-archivo/', en: '/en/lab/check-a-file/' },
    kind: 'demo',
    data: 'tuyos',
    title: { es: '¿Puedo confiar en este archivo?', en: 'Can I trust this file?' },
    text: {
      es: 'Abre tu Excel y encuentra repetidos, ceros perdidos y fechas mezcladas antes de usarlo.',
      en: 'Open your spreadsheet and find duplicates, lost zeros and mixed dates before using it.',
    },
  },
  {
    id: 'caja',
    href: { es: '/lab/flujo-de-caja/', en: '/en/lab/cash-flow/' },
    kind: 'demo',
    data: 'tuyos',
    title: { es: '¿Me alcanzará la caja?', en: 'Will my cash last?' },
    text: {
      es: 'En cuántos de 10.000 años posibles te quedas sin dinero, y qué cambio ayuda más.',
      en: 'In how many of 10,000 possible years you run out of cash, and which change helps most.',
    },
  },
  {
    id: 'vigilar',
    href: { es: '/lab/modelo-vigilado/', en: '/en/lab/model-monitoring/' },
    kind: 'demo',
    data: 'sinteticos',
    title: { es: '¿Mi modelo sigue sirviendo?', en: 'Is my model still working?' },
    text: {
      es: 'Un modelo en uso empieza a fallar. Mira qué alarma lo nota y cuál se queda callada.',
      en: 'A model in use starts to fail. See which alarm notices and which stays silent.',
    },
  },
  {
    id: 'tipos',
    href: { es: '/lab/tipos-de-clientes/', en: '/en/lab/customer-types/' },
    kind: 'demo',
    data: 'reales',
    title: { es: '¿Qué tipos de clientes tengo?', en: 'What kinds of customers do I have?' },
    text: {
      es: 'Cuatro grupos, qué hacer con cada uno y si volvieron a comprar.',
      en: 'Four groups, what to do with each and whether they bought again.',
    },
  },
  {
    id: 'juntos',
    href: { es: '/lab/que-se-compra-junto/', en: '/en/lab/bought-together/' },
    kind: 'demo',
    data: 'reales',
    title: { es: '¿Qué se compra junto?', en: 'What is bought together?' },
    text: {
      es: 'Elige un producto y mira qué lo acompaña más de lo que explica la casualidad.',
      en: 'Pick a product and see what goes with it more than chance explains.',
    },
  },
  {
    id: 'opiniones',
    href: { es: '/lab/opiniones-de-clientes/', en: '/en/lab/customer-reviews/' },
    kind: 'demo',
    data: 'tuyos',
    title: { es: '¿Qué opinan mis clientes?', en: 'What do my customers think?' },
    text: {
      es: 'Pega comentarios en español y mira cuáles son quejas y de qué tema hablan.',
      en: 'Paste comments in Spanish and see which are complaints and what they are about.',
    },
  },
  {
    id: 'maquina',
    href: { es: '/lab/maquina-avisa/', en: '/en/lab/machine-warning/' },
    kind: 'demo',
    data: 'reales',
    title: {
      es: '¿La máquina avisa antes de fallar?',
      en: 'Does the machine warn before it fails?',
    },
    text: {
      es: 'Un compresor real y sus cuatro averías. Decide cuándo debe sonar la alarma.',
      en: 'A real compressor and its four faults. Decide when the alarm should go off.',
    },
  },
  {
    id: 'raros',
    href: { es: '/lab/pagos-raros/', en: '/en/lab/odd-payments/' },
    kind: 'demo',
    data: 'tuyos',
    title: { es: '¿Qué pago es raro?', en: 'Which payment is odd?' },
    text: {
      es: 'Pega tus pagos y mira cuáles revisar primero: dobles, montos extraños o proveedores nuevos.',
      en: 'Paste your payments and see which to check first: doubles, strange amounts or new suppliers.',
    },
  },
  {
    id: 'canales',
    href: { es: '/lab/canales-de-venta/', en: '/en/lab/sales-channels/' },
    kind: 'demo',
    data: 'sinteticos',
    title: { es: '¿Qué canal trae ventas de verdad?', en: 'Which channel really brings sales?' },
    text: {
      es: 'El reporte premia al canal equivocado. Compáralo con la verdad.',
      en: 'The report rewards the wrong channel. Compare it with the truth.',
    },
  },
  {
    id: 'aprende',
    href: { es: '/lab/como-aprende-un-modelo/', en: '/en/lab/how-a-model-learns/' },
    kind: 'demo',
    data: 'sinteticos',
    title: { es: '¿Cómo aprende un modelo?', en: 'How does a model learn?' },
    text: {
      es: 'Entrena una red neuronal en tu navegador y mira cuándo empieza a memorizar.',
      en: 'Train a neural network in your browser and see when it starts to memorise.',
    },
  },
  {
    id: 'granja',
    href: { es: '/proyectos/erp-granja-avicola/', en: '/en/projects/poultry-farm-erp/' },
    kind: 'sistema',
    data: 'uso',
    title: { es: '¿Cómo dejar el cuaderno?', en: 'How do you move on from the notebook?' },
    text: {
      es: 'El sistema que construí para una granja familiar: ventas, clientes e inventario en un lugar.',
      en: 'The system I built for a family farm: sales, customers and stock in one place.',
    },
  },
  {
    id: 'club',
    href: { es: '/proyectos/web-ruminahui-sc/', en: '/en/projects/ruminahui-sc-website/' },
    kind: 'sistema',
    data: 'uso',
    title: {
      es: '¿Cómo muestra un club todo lo que hace?',
      en: 'How does a club show everything it does?',
    },
    text: {
      es: 'La página web del club Rumiñahui S.C.',
      en: 'The website of Rumiñahui S.C.',
    },
  },
];

const areaList: Door[] = [
  {
    id: 'ventas',
    title: { es: 'Ventas', en: 'Sales' },
    lead: {
      es: 'De «vendimos menos» a saber qué producto, qué cliente y por qué.',
      en: 'From “we sold less” to knowing which product, which customer and why.',
    },
    questions: {
      es: ['Qué explica el cambio del mes', 'Qué esperar el próximo', 'Dónde actuar primero'],
      en: ['What explains this month’s change', 'What to expect next', 'Where to act first'],
    },
    works: ['ventas-kpi', 'juntos', 'diagnostico', 'pronosticos'],
  },
  {
    id: 'marketing',
    title: { es: 'Marketing', en: 'Marketing' },
    lead: {
      es: 'Invertir en las personas correctas y medir si funcionó.',
      en: 'Spend on the right people and measure whether it worked.',
    },
    questions: {
      es: ['Quién está por irse', 'A quién conviene llamar', 'Cuánto vale retener a un cliente'],
      en: ['Who is about to leave', 'Who is worth calling', 'What keeping a customer is worth'],
    },
    works: ['tipos', 'canales', 'opiniones', 'clientes', 'diagnostico'],
  },
  {
    id: 'operaciones',
    title: { es: 'Producción y operaciones', en: 'Production and operations' },
    lead: {
      es: 'Anticipar cuánto se producirá y cuánto hará falta.',
      en: 'Anticipate how much will be produced and how much will be needed.',
    },
    questions: {
      es: ['Cuánto saldrá cada semana', 'Cuánto comprar', 'Qué tan confiable es el plan'],
      en: ['How much comes out each week', 'How much to buy', 'How reliable the plan is'],
    },
    works: ['lote', 'maquina', 'control', 'databricks', 'granja'],
  },
  {
    id: 'finanzas',
    title: { es: 'Finanzas y riesgo', en: 'Finance and risk' },
    lead: {
      es: 'Decidir con probabilidades, no con corazonadas.',
      en: 'Decide with probabilities, not hunches.',
    },
    questions: {
      es: ['Quién podría no pagar', 'Qué límite conviene', 'Cuánto se puede perder'],
      en: ['Who might not pay', 'Which cutoff makes sense', 'How much could be lost'],
    },
    works: ['caja', 'raros', 'credito'],
  },
  {
    id: 'analisis',
    title: { es: 'Análisis profundo', en: 'Deep analysis' },
    lead: {
      es: 'Preguntas difíciles, con el método adecuado y sus límites a la vista.',
      en: 'Hard questions, with the right method and its limits in plain sight.',
    },
    questions: {
      es: ['Dónde hay más necesidad', 'Si una diferencia es real', 'Qué método corresponde'],
      en: ['Where need is greatest', 'Whether a difference is real', 'Which method fits'],
    },
    works: ['impuesto', 'canales', 'cursos', 'cuestionario', 'quito', 'pruebas', 'guia-tesis'],
  },
  {
    id: 'machine-learning',
    title: { es: 'Machine learning', en: 'Machine learning' },
    lead: {
      es: 'Modelos que aprenden del pasado y se comparan siempre con algo simple.',
      en: 'Models that learn from the past and are always compared with something simple.',
    },
    questions: {
      es: ['Qué pasará', 'A quién le pasará', 'Por qué lo dice el modelo'],
      en: ['What will happen', 'Who it will happen to', 'Why the model says so'],
    },
    works: [
      'credito',
      'aviso',
      'opiniones',
      'tipos',
      'vigilar',
      'maquina',
      'futbol',
      'diario',
      'pronosticos',
      'clientes',
      'quito',
    ],
  },
  {
    id: 'deep-learning',
    title: { es: 'Deep learning', en: 'Deep learning' },
    lead: {
      es: 'Redes neuronales vistas por dentro, y las pruebas para no creerles a ciegas.',
      en: 'Neural networks seen from the inside, and the tests that keep you from trusting them blindly.',
    },
    questions: {
      es: ['Qué hay en una foto', 'En qué se fijó el modelo', 'Cuándo no debe responder'],
      en: ['What is in a photo', 'What the model looked at', 'When it should not answer'],
    },
    works: ['hojas', 'aprende'],
  },
  {
    id: 'etl',
    title: { es: 'ETL y calidad de datos', en: 'ETL and data quality' },
    lead: {
      es: 'Lo que nadie ve y decide si el reporte es cierto.',
      en: 'The part nobody sees, and the one that decides whether the report is true.',
    },
    questions: {
      es: ['Qué está repetido', 'Qué está mal escrito', 'Cuánto cuesta no limpiarlo'],
      en: ['What is duplicated', 'What is misspelled', 'What it costs not to clean it'],
    },
    works: ['archivo', 'pipeline', 'nombres', 'calidad'],
  },
  {
    id: 'pipelines',
    title: { es: 'Pipelines', en: 'Pipelines' },
    lead: {
      es: 'Datos que llegan solos, ordenados y a tiempo.',
      en: 'Data that arrives on its own, in order and on time.',
    },
    questions: {
      es: ['De dónde sale cada número', 'Qué pasa si algo falla', 'Cómo crecer a más datos'],
      en: ['Where each number comes from', 'What happens when a step fails', 'How to scale up'],
    },
    works: ['diario', 'pipeline', 'databricks'],
  },
  {
    id: 'sistemas',
    title: { es: 'Diseño de sistemas', en: 'System design' },
    lead: {
      es: 'Construir la herramienta que la gente usa todos los días.',
      en: 'Build the tool people use every day.',
    },
    questions: {
      es: ['Cómo dejar el papel', 'Qué guardar y cómo', 'Cómo mostrarlo al público'],
      en: ['How to move off paper', 'What to store and how', 'How to show it to the public'],
    },
    works: ['diario', 'granja', 'vigilar', 'club'],
  },
];

const professionList: Door[] = [
  {
    id: 'negocio',
    title: { es: 'Tengo un negocio', en: 'I run a business' },
    lead: {
      es: 'Empieza por lo que ya tienes: un cuaderno o un Excel.',
      en: 'Start with what you already have: a notebook or a spreadsheet.',
    },
    questions: {
      es: ['Qué vender más', 'A quién volver a llamar', 'Cuándo necesito un sistema'],
      en: ['What to sell more of', 'Who to call back', 'When I need a system'],
    },
    works: [
      'caja',
      'diagnostico',
      'raros',
      'archivo',
      'opiniones',
      'tipos',
      'juntos',
      'nombres',
      'granja',
      'pronosticos',
    ],
  },
  {
    id: 'agronomia',
    title: { es: 'Agronomía', en: 'Agronomy' },
    lead: {
      es: 'El campo produce datos cada semana. Sirven para planificar la siguiente.',
      en: 'Fields produce data every week. It helps plan the next one.',
    },
    questions: {
      es: ['Qué enfermedad tiene una hoja', 'Cuánto rendirá un lote', 'Si un tratamiento funciona'],
      en: ['What disease a leaf has', 'How much a lot will yield', 'Whether a treatment works'],
    },
    works: ['hojas', 'lote', 'granja', 'pruebas'],
  },
  {
    id: 'educacion',
    title: { es: 'Educación', en: 'Education' },
    lead: {
      es: 'Saber si una clase funcionó, y no solo si gustó.',
      en: 'Know whether a class worked, not only whether people liked it.',
    },
    questions: {
      es: ['Si un examen está bien hecho', 'Si un método enseña mejor', 'Quién necesita ayuda'],
      en: ['Whether an exam is well made', 'Whether a method teaches better', 'Who needs help'],
    },
    works: ['examen', 'cursos', 'aviso', 'pruebas', 'guia-tesis'],
  },
  {
    id: 'psicologia',
    title: { es: 'Psicología', en: 'Psychology' },
    lead: {
      es: 'Medir lo que no se ve, con el análisis que corresponde.',
      en: 'Measure what cannot be seen, with the analysis that fits.',
    },
    questions: {
      es: [
        'Si un cuestionario es fiable',
        'Si una terapia cambió algo',
        'Cuántas personas necesito',
      ],
      en: [
        'Whether a questionnaire is reliable',
        'Whether a therapy changed anything',
        'How many people I need',
      ],
    },
    works: ['cuestionario', 'pruebas', 'guia-tesis', 'impuesto'],
  },
  {
    id: 'salud',
    title: { es: 'Salud y laboratorio', en: 'Health and laboratory' },
    lead: {
      es: 'Resultados de laboratorio en los que se puede confiar, y saber si una medida ayudó.',
      en: 'Laboratory results you can trust, and knowing whether a measure helped.',
    },
    questions: {
      es: ['Si un equipo mide bien', 'Si una campaña funcionó', 'Cuántos pacientes necesito'],
      en: [
        'Whether an analyser measures well',
        'Whether a campaign worked',
        'How many patients I need',
      ],
    },
    works: ['control', 'impuesto', 'pruebas'],
  },
  {
    id: 'deporte',
    title: { es: 'Deporte', en: 'Sports' },
    lead: {
      es: 'Desde la imagen del club hasta lo que pasa en la cancha.',
      en: 'From the club’s image to what happens on the pitch.',
    },
    questions: {
      es: ['Qué probabilidad hay de ganar', 'Si un entrenamiento mejora', 'Cómo mostrar el club'],
      en: ['How likely a win is', 'Whether training helps', 'How to present the club'],
    },
    works: ['futbol', 'club', 'pruebas'],
  },
  {
    id: 'finanzas-credito',
    title: { es: 'Banca y cooperativas', en: 'Banks and credit unions' },
    lead: {
      es: 'Aprobar más y perder menos, sabiendo explicar cada decisión.',
      en: 'Approve more and lose less, and be able to explain every decision.',
    },
    questions: {
      es: ['Quién podría no pagar', 'Por qué se rechaza', 'Qué límite conviene'],
      en: ['Who might not pay', 'Why someone is rejected', 'Which cutoff makes sense'],
    },
    works: ['credito', 'raros', 'caja', 'clientes'],
  },
  {
    id: 'sector-publico',
    title: { es: 'Sector público', en: 'Public sector' },
    lead: {
      es: 'Priorizar con evidencia cuando el presupuesto no alcanza para todo.',
      en: 'Prioritize with evidence when the budget cannot cover everything.',
    },
    questions: {
      es: ['Dónde invertir primero', 'A cuánta gente llega', 'Cómo justificarlo'],
      en: ['Where to invest first', 'How many people it reaches', 'How to justify it'],
    },
    works: ['impuesto', 'quito', 'calidad'],
  },
  {
    id: 'tecnologia',
    title: { es: 'Tecnología y datos', en: 'Technology and data' },
    lead: {
      es: 'Para quien quiere ver el código y las decisiones técnicas.',
      en: 'For those who want to see the code and the technical decisions.',
    },
    questions: {
      es: ['Cómo se ordena por capas', 'Cómo se prueba un modelo', 'Qué falla en producción'],
      en: ['How layers are organized', 'How a model is tested', 'What fails in production'],
    },
    works: [
      'diario',
      'vigilar',
      'aprende',
      'pipeline',
      'databricks',
      'archivo',
      'nombres',
      'pronosticos',
    ],
  },
  {
    id: 'investigacion',
    title: { es: 'Tesis e investigación', en: 'Thesis and research' },
    lead: {
      es: 'De la pregunta al método, y del método a una defensa segura.',
      en: 'From question to method, and from method to a confident defense.',
    },
    questions: {
      es: ['Qué prueba corresponde', 'Cuántos datos necesito', 'Cómo reportarlo'],
      en: ['Which test fits', 'How much data I need', 'How to report it'],
    },
    works: ['cuestionario', 'pruebas', 'guia-tesis', 'impuesto', 'quito'],
  },
];

const ready = new Set(works.map((w) => w.id));
const open = (doors: Door[]) =>
  doors
    .map((d) => ({ ...d, works: d.works.filter((w) => ready.has(w)) }))
    .filter((d) => d.works.length > 0);

export const areas = open(areaList);
export const professions = open(professionList);
export const workOf = (id: string) => works.find((w) => w.id === id)!;
/** Los tres de la cabecera de Explora, para quien no sabe por dónde empezar. */
export const featured = ['quito', 'aprende', 'pruebas'].map(workOf);
