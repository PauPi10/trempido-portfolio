// Spanish copy of the extra pages (see ./types.ts for the contract): the
// budget ladder of weekly menus, the per-supermarket texts and the fact pages
// (prices, how costs are estimated, what Pick is). Spain is the only edition
// in Spanish, and it was the first one live: its texts name the country and
// its amounts directly, and its URLs are indexed. Do not change a slug here.
//
// Plain strings with {placeholders} (filled with `fill` from ../index). No
// recipe data here, so the footer can import the module.

import type { Block, BudgetShape, BudgetText, Faq, PagesContent } from "./types"

// ── the week, dated ─────────────────────────────────────────────────────────

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]

/** "30 de noviembre al 6 de diciembre de 2026": Monday to Sunday of the week `d` is in. */
function weekRangeEs(d = new Date()) {
  const mon = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  mon.setUTCDate(mon.getUTCDate() - ((mon.getUTCDay() + 6) % 7))
  const sun = new Date(mon)
  sun.setUTCDate(mon.getUTCDate() + 6)
  const m1 = MONTHS[mon.getUTCMonth()], m2 = MONTHS[sun.getUTCMonth()]
  const y1 = mon.getUTCFullYear(), y2 = sun.getUTCFullYear()
  const from = y1 !== y2 ? `${mon.getUTCDate()} de ${m1} de ${y1}` : m1 !== m2 ? `${mon.getUTCDate()} de ${m1}` : `${mon.getUTCDate()}`
  return `${from} al ${sun.getUTCDate()} de ${m2} de ${y2}`
}

/** "noviembre de 2026" from "2026-11". */
const monthEs = (ym: string) => {
  const [y, m] = ym.split("-").map(Number)
  return `${MONTHS[m - 1]} de ${y}`
}

// ── weekly plans: shared lines ──────────────────────────────────────────────

const PLAN_ES = {
  /** Eyebrow of every plan page: the week, dated. */
  weekOf: "Semana del {range}",
  /** Meta description and lead of the main weekly menu. */
  weekLead: "Menú semanal del {range}: cinco cenas para dos personas, con el coste estimado y la lista de la compra completa.",
  ticketHead: "Ticket estimado",
  servingsLabel: "Solo lo que se come, en raciones:",
  ticketRest: "Básicos de despensa aparte ({staples}).",
  how: "Cómo lo calculamos",
  scaleTitle: "El mismo menú según cuántos seáis",
  scaleTicket: "ticket estimado",
  scaleServings: "{price} en raciones",
  scaleNote:
    "En grande, el ticket estimado: cuenta envases enteros, por eso para una persona no es la mitad que para dos. Debajo, lo que cuesta solo la comida que se usa, en raciones.",
  factLinks: "Más sobre Pick",
}

// ── the budget ladder ───────────────────────────────────────────────────────

const BUDGET_ES: Record<string, BudgetText> = {
  "economico-20-euros-una-persona": {
    title: "Menú semanal para una persona por menos de 20 €",
    h1: "menú semanal para una persona por menos de 20 €",
    lead: "Cinco cenas para uno con un ticket estimado que no pasa de 20 €. Cocinar para una persona sale caro por los envases, así que este menú se elige para aprovecharlos bien.",
    short: "5 cenas para una persona",
  },
  "comida-y-cena-30-euros-una-persona": {
    title: "Menú semanal de comida y cena para una persona por 30 €",
    h1: "comida y cena para una persona por menos de 30 €",
    lead: "De lunes a viernes, comida y cena para uno: diez platos, una sola lista de la compra y un ticket estimado por debajo de 30 €.",
    short: "Comida y cena, 5 días, una persona",
  },
  "7-cenas-40-euros": {
    title: "Menú semanal por 40 euros: 7 cenas para 2 personas",
    h1: "siete cenas para dos por menos de 40 €",
    lead: "Una cena distinta cada noche, de lunes a domingo, para dos personas. La compra estimada de toda la semana no pasa de 40 €.",
    short: "7 cenas para 2 personas",
  },
  "comida-y-cena-50-euros": {
    title: "Menú semanal de comida y cena por 50 euros para 2",
    h1: "comida y cena para dos por menos de 50 €",
    lead: "De lunes a viernes, comida y cena para dos personas: diez platos y una sola lista de la compra, con el ticket estimado por debajo de 50 €.",
    short: "Comida y cena, 5 días, 2 personas",
  },
  "7-dias-60-euros": {
    title: "Menú semanal de 7 días por 60 euros: comida y cena para 2",
    h1: "menú de 7 días para dos por menos de 60 €",
    lead: "La semana entera, comida y cena, para dos personas. Catorce platos, una sola lista de la compra y un ticket estimado que no pasa de 60 €.",
    short: "Comida y cena, 7 días, 2 personas",
  },
  "economico-40-euros-4-personas": {
    title: "Menú semanal barato para 4 personas por 40 euros",
    h1: "menú semanal para 4 personas por menos de 40 €",
    lead: "Cinco cenas para una familia de cuatro con un tope de 40 €. Son veinte raciones, así que la media no pasa de 2 € por ración.",
    short: "5 cenas para 4 personas",
  },
  "7-cenas-60-euros-4-personas": {
    title: "Menú semanal familiar: 7 cenas para 4 por 60 euros",
    h1: "siete cenas para 4 personas por menos de 60 €",
    lead: "Las cenas de toda la semana para una familia de cuatro, de lunes a domingo, con la compra estimada por debajo de 60 €.",
    short: "7 cenas para 4 personas",
  },
  "7-dias-100-euros-4-personas": {
    title: "Menú semanal para familia por 100 euros: comida y cena",
    h1: "comida y cena de 7 días para 4 por menos de 100 €",
    lead: "La semana completa para una familia de cuatro: catorce platos, 56 raciones y una compra estimada que no pasa de 100 €.",
    short: "Comida y cena, 7 días, 4 personas",
  },
}

/** Short labels of the two budget menus that already existed, for the ladder table. */
const BUDGET_SHORT_FIXED = "{nights} cenas para {people} personas"

const BUDGET_PAGE_ES = {
  faqTill: "¿Los {budget} son lo que voy a pagar en caja?",
  faqTillA:
    "Es una estimación, no un precio garantizado. Esta semana, lo que cuestan las raciones del menú suma {total} y el ticket con envases enteros sale por {ticket}, las dos cifras por debajo de {budget}. Los básicos de despensa que usa el menú (aceite, sal, especias) no entran en el ticket: comprarlos todos de cero serían {staples} más. Lo que pagues dependerá de tu tienda y de la semana.",
  faqOne: "¿Por qué cocinar para una persona sale más caro por ración?",
  faqOneA:
    "Por los envases. La receta pide 80 g de arroz y el paquete es de un kilo. Esta semana las raciones de este menú cuestan {total}, pero el ticket sube a {ticket} porque hay que comprar envases enteros, y lo que sobra ({leftover}) se queda en tu despensa para la semana siguiente.",
  faqFamily: "¿Las raciones son de adulto?",
  faqFamilyA:
    "Sí. Las cantidades están calculadas para {people} raciones de adulto por plato. En la app puedes ajustar cuántos sois y cuánto coméis, y las cantidades y el coste se recalculan.",
  faqLunch: "¿La comida y la cena comparten lista de la compra?",
  faqLunchA:
    "Sí. Los {n} platos de la semana van en una sola lista, con las cantidades sumadas. Si dos platos llevan cebolla, la cebolla sale una vez con el total.",
}

const BUDGET_HUB_ES = {
  title: "Menú semanal económico: {n} menús baratos por presupuesto",
  description:
    "Menús semanales baratos ya montados, de {min} a {max}, para 1, 2 o 4 personas. Con sus platos, la lista de la compra y el ticket estimado de esta semana.",
  h1: "menú semanal económico",
  lead: "{n} menús baratos ya montados, de {min} a {max} a la semana, para una, dos o cuatro personas. Cada uno con sus platos, su lista de la compra y una estimación de lo que cuesta llenar el carro.",
  tableTitle: "Todos los menús económicos de esta semana",
  cols: { menu: "Menú", what: "Qué incluye", cap: "Tope", servings: "Coste en raciones", ticket: "Ticket estimado", per: "Por ración" },
  tableNote:
    "Cifras de la semana del {range}, calculadas con precios habituales de supermercado en España. No son los precios de una cadena concreta. Los menús cambian cada lunes y solo se publican los que caben en su tope.",
  readTitle: "Cómo leer las dos cifras",
  read: [
    "El coste en raciones es lo que vale la comida que acaba en el plato: los 140 g de arroz que pide la receta, no el paquete entero.",
    "El ticket estimado es lo que cuesta llenar el carro: las cantidades de toda la semana, sumadas y redondeadas hacia arriba a envases enteros. Los básicos de despensa (aceite, sal, especias) no entran, porque no se compran cada semana.",
    "En estos menús el tope vale para las dos. Un menú solo aparece aquí si esa semana tanto las raciones como el ticket quedan por debajo.",
  ],
  pickTitle: "Cuál elegir",
  pick: [
    "Si solo quieres resolver las cenas de lunes a viernes, mira los menús de 5 cenas. Son los de tope más bajo.",
    "Si cocinas a mediodía y por la noche, mira los de comida y cena: todos los platos de la semana van en una sola lista de la compra.",
    "Si vives solo, fíjate en el ticket y no en las raciones. Para una persona es donde más se suelen separar las dos cifras.",
  ],
  faq: [
    {
      q: "¿Cuál es el menú semanal más barato de esta semana?",
      a: "Esta semana el ticket más bajo es el de «{cheapName}»: {cheapTicket} estimados con envases enteros. El más barato por ración es «{perName}», a {perPrice} de media.",
    },
    {
      q: "¿Estos menús sirven si compro en otro supermercado?",
      a: "Sí. Las recetas usan productos corrientes y la lista va agrupada por pasillos, así que sirve en cualquier tienda. Lo que cambia es el precio: estas cifras son estimaciones con precios habituales en España, no los de una cadena.",
    },
    {
      q: "¿Puedo hacer un menú con otro presupuesto o para otras personas?",
      a: "En la web los menús son fijos. En la app de Pick pones tu presupuesto semanal, cuántos sois, tu dieta y tus alergias, y te monta la semana a medida. Es de pago: {yearly} al año con 3 días de prueba gratis para nuevos suscriptores, o {weekly} a la semana sin prueba.",
    },
  ],
}

// ── supermarket pages ───────────────────────────────────────────────────────
// One opening line per chain, about the shopper and never about the chain:
// nothing here states a fact about a supermarket. The rest of each intro is
// built from that page's own menu.

const STORE_OPENING_ES: Record<string, string> = {
  mercadona: "Si la compra de la semana la haces en Mercadona, aquí tienes las cenas decididas antes de coger el carro.",
  carrefour: "Un menú para entrar en Carrefour con la lista cerrada y no decidir la cena delante de la estantería.",
  lidl: "Cinco cenas para dos, pensadas para quien compra en Lidl y quiere resolver la semana en una sola visita.",
  aldi: "Para quien hace la compra en Aldi: las cenas de lunes a viernes ya elegidas y una lista que se recorre de un tirón.",
  dia: "Si tu súper de siempre es Dia, este menú te da hechas las dos cosas que más cuestan: decidir qué cenar y apuntar qué falta.",
  eroski: "Las cenas de la semana para quien compra en Eroski, con todo lo que hace falta en una sola lista.",
  alcampo: "Un menú para la compra grande de la semana en Alcampo: cinco cenas para dos y la lista ya sumada.",
  "el-corte-ingles": "Si compras en el supermercado de El Corte Inglés, aquí tienes cinco cenas para dos y la lista completa para no dar vueltas.",
  consum: "Para quien compra en Consum: las cenas de lunes a viernes ya decididas, con sus cantidades para dos.",
  caprabo: "Un menú semanal para quien baja a Caprabo a hacer la compra: cinco cenas, una lista, nada que improvisar.",
  bonpreu: "Si haces la compra en Bonpreu, estas son cinco cenas para dos con la lista ordenada para ir pasillo a pasillo.",
  gadis: "Las cenas de la semana para quien compra en Gadis: cinco platos para dos y lo que hay que apuntar.",
  bm: "Para quien hace la compra en BM: un menú de cinco cenas con la lista ya hecha y un coste estimado.",
  condis: "Si tu compra de la semana es en Condis, aquí van cinco cenas para dos y una lista corta para no olvidar nada.",
  spar: "Un menú para quien compra en Spar: las cenas de lunes a viernes resueltas y la lista en el orden de los pasillos.",
}

const STORE_ES = {
  introMenu: "Esta semana tocan {dishes}.",
  introList:
    "La lista tiene {lines} productos sin contar los básicos de despensa, y el pasillo donde más vas a parar es {aisle}, con {aisleCount}. El ticket estimado para dos personas es de {ticket}, calculado con precios habituales en España y no con los de {store}.",
  faqPrices: "¿Los precios de este menú son los de {store}?",
  faqPricesA:
    "No. Son estimaciones hechas con una tabla de precios habituales de supermercado en España, la misma para todas las cadenas. Pick no consulta los precios de {store} ni está afiliada a {store}. El ticket de esta semana ({ticket} para dos) es una referencia, no lo que marcará la caja.",
  faqShop: "¿Puedo hacer este menú comprando solo en {store}?",
  faqShopA:
    "Lo normal es que sí: el menú usa productos corrientes, como {ingredients}, y la lista va agrupada por pasillos para que sirva con cualquier distribución de tienda. No comprobamos el surtido de ninguna cadena, así que puede que algún producto venga en otro formato o haya que cambiarlo por uno parecido.",
  faqPeople: "¿Cuánto cuesta este menú semanal para 1, 2 o 4 personas?",
  faqPeopleA:
    "Con los platos de esta semana, el ticket estimado es de {t1} para una persona, {t2} para dos y {t4} para cuatro. No se multiplica sin más porque se compran envases enteros. En raciones, lo que cuesta solo la comida que se usa, son {s1}, {s2} y {s4}.",
}

// ── fact pages ──────────────────────────────────────────────────────────────

const FACT_NAV_ES = {
  about: "Qué es Pick",
  pricing: "Precios",
  cost: "Cómo calculamos el coste",
}

const PRECIOS_ES = {
  title: "Precio de Pick en España: {yearly} al año o {weekly}/semana",
  description:
    "Pick cuesta {yearly} al año con 3 días de prueba gratis para nuevos suscriptores, o {weekly} a la semana sin prueba. Qué incluye, cómo cancelar y qué no tiene.",
  eyebrow: "Precios en España",
  h1: "cuánto cuesta pick",
  lead: "Pick es una app de pago para iPhone. En España cuesta {yearly} al año, con 3 días de prueba gratis si es tu primera suscripción, o {weekly} a la semana sin prueba. No hay versión gratuita.",
  updated: "Precios leídos del App Store el {date}. Si el App Store te muestra otro precio, el que vale es el del App Store.",
  plansTitle: "Los dos planes",
  cols: { plan: "Plan", price: "Precio", trial: "Prueba gratis", equals: "A cuánto sale" },
  yearly: { name: "Anual", price: "{yearly} al año", trial: "3 días, solo nuevos suscriptores", equals: "Unos {perWeek} por semana" },
  weekly: { name: "Semanal", price: "{weekly} a la semana", trial: "No tiene", equals: "{perYear} si lo mantienes 52 semanas" },
  plansNote: "Los dos planes dan acceso a lo mismo. Solo cambian el periodo de cobro y la prueba. No hay plan mensual ni pago único.",
  blocks: [
    {
      h2: "Cómo funciona la prueba de 3 días",
      ol: [
        "Hoy: empiezas la prueba con el plan anual. Tienes tu semana planificada, tu lista de la compra y el recetario entero.",
        "Día 2: si activaste las notificaciones, Pick te avisa de que la prueba está a punto de acabar.",
        "Día 3: empieza la suscripción y Apple te cobra {yearly}. Si cancelas antes, no pagas nada.",
      ],
      p: [
        "La prueba es para quien se suscribe a Pick por primera vez. Para que no se convierta en suscripción hay que cancelarla al menos 24 horas antes de que termine.",
      ],
    },
    {
      h2: "Cómo se paga y cómo se cancela",
      p: [
        "La suscripción la gestiona Apple. Se cobra en tu cuenta del App Store y se renueva sola al final de cada periodo, hasta que la canceles.",
        "Para cancelar: Ajustes del iPhone, tu nombre, Suscripciones, Pick, Cancelar suscripción. Borrar la app no cancela la suscripción. Si cancelas, sigues teniendo acceso hasta que acabe el periodo que ya has pagado.",
        "Los reembolsos también los decide Apple, desde reportaproblem.apple.com. Pick no puede devolver un cobro del App Store por su cuenta.",
      ],
    },
    {
      h2: "Qué incluye",
      ul: [
        "El menú de la semana: una comida al día o comida y cena, los días que cocinas.",
        "Un menú ajustado a tu presupuesto semanal, a cuántos sois y a cuánto coméis.",
        "Filtros de dieta (vegetariana, vegana, pescetariana) y de ocho alérgenos. El filtro de alergias es orientativo: revisa siempre las etiquetas.",
        "El recetario completo de España: {n} recetas con todos sus pasos, tiempo, coste estimado y macros por ración.",
        "Cambiar cualquier plato con un toque, fijar los que te gustan y descartar los que no.",
        "Una sola lista de la compra: cantidades sumadas, envases enteros, por pasillos y con coste estimado.",
        "Sin cuenta ni registro. El plan y las recetas funcionan sin conexión.",
      ],
    },
    {
      h2: "Qué no incluye",
      ul: [
        "No hay versión gratuita. Sin prueba o suscripción activa no se puede usar la app.",
        "Solo existe para iPhone, con iOS 17 o posterior. No hay versión para Android.",
        "No hace el pedido al supermercado ni envía la lista a ninguna tienda online.",
        "No usa los precios de una cadena concreta: los costes son estimaciones.",
        "No tiene modo cocina con temporizadores, ni escáner de nevera, ni importación de tus propias recetas.",
        "No se puede compartir con «En familia» de Apple.",
      ],
    },
  ] as Block[],
  faqTitle: "Preguntas sobre el precio",
  faq: [
    { q: "¿Pick es gratis?", a: "No. Pick es de suscripción: {yearly} al año con 3 días de prueba gratis para nuevos suscriptores, o {weekly} a la semana sin prueba. No hay versión gratuita." },
    { q: "¿Me cobran algo al descargar la app?", a: "No. Descargar Pick del App Store no cuesta nada, pero para usarla hay que empezar la prueba de 3 días del plan anual o suscribirse." },
    { q: "¿Cuánto cuesta Pick al mes?", a: "No hay plan mensual. El plan anual cuesta {yearly}, que repartido son unos {perMonth} al mes. El otro plan es semanal: {weekly} cada semana." },
    { q: "¿Cómo cancelo la prueba o la suscripción?", a: "En el iPhone: Ajustes, tu nombre, Suscripciones, Pick, Cancelar. Hazlo al menos 24 horas antes de que acabe la prueba o el periodo para que no se renueve." },
    { q: "¿El precio es el mismo en otros países?", a: "No siempre. En España y el resto de países del euro donde está Pick son {yearly} al año y {weekly} a la semana. En otros países el precio va en su moneda. El precio que vale es el que te muestra el App Store." },
    { q: "¿Qué plan conviene más?", a: "Depende de cuánto la vayas a usar. El anual sale a unos {perWeek} por semana y es el único con prueba. El semanal cuesta {weekly} cada semana y sirve para probarla un tiempo corto sin comprometerte un año." },
  ] as Faq[],
}

const COSTE_ES = {
  title: "Cómo calcula Pick el coste de un menú semanal",
  description:
    "De dónde salen los costes de Pick: una tabla propia de precios habituales en España, cantidades sumadas, envases enteros y básicos de despensa aparte. Son estimaciones.",
  eyebrow: "Método",
  h1: "cómo calculamos el coste",
  lead: "Cada precio que ves en Pick es una estimación. Aquí explicamos de dónde sale, qué incluye, qué deja fuera y por qué tu ticket no será idéntico.",
  updated: "Tabla de precios revisada en {revised}. Página actualizada el {date}.",
  shortTitle: "La versión corta",
  short: [
    "Pick no usa los precios en directo de ningún supermercado. Usa una tabla propia de precios habituales en España, escrita a mano, con {products} productos y el envase en que se vende cada uno.",
    "Cada receta lleva un coste estimado por ración.",
    "La lista de la compra suma las cantidades de toda la semana, las redondea hacia arriba a envases enteros y pone precio a cada envase. Eso es el ticket estimado.",
    "Los básicos de despensa (aceite, sal, especias) salen en la lista, pero no entran en el total.",
    "Elegir un supermercado u otro no cambia ninguna cifra.",
    "La tabla actual es de {revised}. No se actualiza sola.",
  ],
  twoTitle: "Dos cifras distintas: lo que te comes y lo que pagas",
  two: [
    "El coste por ración es lo que valen las cantidades que usa una ración del plato. Es una estimación que se hace receta a receta al escribirla. En el recetario de España hay {n} recetas, de {min} a {max} por ración, con una media de {avg}.",
    "El ticket estimado es lo que cuesta llenar el carro. La receta pide 140 g de arroz, pero el supermercado vende el paquete de un kilo. El ticket cuenta el paquete.",
    "Las dos cifras se calculan por separado y no coinciden, ni tienen por qué. Para una persona el ticket suele quedar bastante por encima de las raciones, porque sobra mucho envase. Para cuatro los envases se aprovechan mejor y el ticket puede quedar incluso por debajo.",
  ],
  exampleTitle: "Un ejemplo con el menú de esta semana",
  example:
    "El menú de la semana del {range} son cinco cenas: {dishes}. Estas son sus dos cifras según para cuántos se cocine.",
  exampleCols: { people: "Personas", servings: "Coste en raciones", ticket: "Ticket estimado", staples: "Básicos aparte", leftover: "Se queda en casa" },
  exampleNote:
    "«Se queda en casa» es el valor de lo que sobra en los envases del ticket. «Básicos aparte» es lo que costaría comprar de cero todos los básicos de despensa que usa el menú.",
  stepsTitle: "Cómo se calcula el ticket, paso a paso",
  steps: [
    "Se suman las cantidades de cada ingrediente en todos los platos de la semana, multiplicadas por las personas. Si tres recetas llevan ajo, el ajo sale una vez.",
    "Cada cantidad se pasa a la unidad en que se vende el producto. Una cucharada de arroz, por ejemplo, cuenta como 15 g.",
    "Se divide entre el tamaño del envase y se redondea siempre hacia arriba. Medio bote de garbanzos no se vende.",
    "Se multiplica el número de envases por el precio habitual de un envase.",
    "Los productos marcados como básicos de despensa se suman aparte y no entran en el total.",
  ],
  tableTitle: "Cómo es la tabla de precios",
  table:
    "La tabla tiene una fila por producto: el pasillo, si es un básico, el tamaño del envase y el precio habitual de ese envase. Algunas filas, tal cual están:",
  tableCols: { product: "Producto", pack: "Envase", price: "Precio habitual" },
  tableSample: { es: ["Arroz redondo", "Huevos", "Garbanzos cocidos", "Patata", "Pechuga de pollo", "Tomate triturado"] },
  stapleSample: { es: ["Aceite de oliva", "Sal gruesa", "Pimienta negra", "Azúcar", "Harina de trigo", "Vinagre de vino", "Pimentón dulce", "Comino molido", "Salsa de soja", "Miel"] },
  staplesTitle: "Qué cuenta como básico de despensa",
  staplesBody:
    "{staples} de los {products} productos están marcados como básicos: cosas que se compran de vez en cuando y duran semanas. Entre ellos: {names}. Aparecen en la lista para que no falte nada, pero fuera del total, porque sumarlos inflaría la compra de cada semana con cosas que no vas a comprar.",
  notTitle: "Lo que esta estimación no es",
  not: [
    "No son los precios de Mercadona, Carrefour, Lidl ni de ninguna otra cadena. La tabla es la misma elijas el supermercado que elijas.",
    "No es un precio en directo. No tiene en cuenta ofertas, marcas, formatos distintos ni diferencias entre ciudades.",
    "No sabe lo que ya tienes en casa. Si te queda arroz de la semana pasada, tu ticket será más bajo.",
    "No es una promesa de ahorro. Pick no garantiza que vayas a gastar una cantidad concreta.",
  ],
  errorTitle: "Cuánto puede desviarse",
  error: [
    "No tenemos una medición propia del error, así que no damos un porcentaje. La tabla busca que el total esté en el orden de magnitud correcto, no acertar el céntimo.",
    "Úsalo para comparar menús entre sí y para saber si una semana va a ser de 30 € o de 60 €. Para saber lo que vas a pagar exactamente, lo único que vale es el ticket de tu tienda.",
  ],
  webTitle: "En los menús de esta web",
  web: [
    "Cada menú semanal de la web enseña el total en raciones y, debajo, el ticket estimado con envases enteros.",
    "En los menús con presupuesto, el tope vale para las dos cifras. Si una semana un menú no cabe en su tope, no se publica.",
    "Las páginas por supermercado usan la misma tabla que todas las demás. El nombre de la cadena no cambia ningún precio.",
  ],
  faqTitle: "Preguntas sobre los costes",
  faq: [
    { q: "¿Pick usa los precios reales de Mercadona, Carrefour o Lidl?", a: "No. Pick usa una tabla propia de precios habituales de supermercado en España, con {products} productos, revisada en {revised}. No consulta los precios de ninguna cadena y no está afiliada a ninguna." },
    { q: "¿Por qué mi ticket real no coincide con el de Pick?", a: "Porque es una estimación. Cambian los precios de tu tienda, las ofertas, las marcas y los formatos, y Pick no sabe lo que ya tienes en casa. Sirve para saber el orden de magnitud de la compra, no el importe exacto." },
    { q: "¿El coste de la semana incluye el aceite y la sal?", a: "No. Los básicos de despensa, como el aceite, la sal y las especias, aparecen en la lista de la compra pero se suman aparte. Hay {staples} productos marcados como básicos." },
    { q: "¿Por qué el ticket para una persona no es la mitad que para dos?", a: "Porque se compran envases enteros. Para el menú de esta semana, el ticket estimado es de {t1} para una persona y de {t2} para dos, aunque en raciones el coste sí se dobla: {s1} y {s2}." },
    { q: "¿Cada cuánto se actualizan los precios?", a: "La tabla se revisa a mano y lleva fecha. La versión actual es de {revised}. Los precios no se actualizan en directo." },
    { q: "¿Cambia el coste si elijo otro supermercado en la app?", a: "No. El supermercado que eliges no cambia los precios. Todas las cadenas usan la misma tabla de precios habituales." },
  ] as Faq[],
}

const QUE_ES = {
  title: "Qué es Pick: qué hace la app y qué no hace",
  description:
    "Pick es una app para iPhone que planifica las comidas y cenas de la semana según tu presupuesto y hace la lista de la compra con coste estimado. Ficha completa.",
  eyebrow: "Ficha de la app",
  h1: "qué es pick",
  lead: "Pick es una app para iPhone que planifica tus comidas y cenas de la semana según tu presupuesto y te hace una sola lista de la compra con un coste estimado. Esta es la ficha completa, con lo que hace y lo que no.",
  updated: "Ficha actualizada el {date}.",
  factsTitle: "Datos básicos",
  facts: [
    ["Nombre", "Pick"],
    ["Qué es", "Planificador de menús semanales con lista de la compra"],
    ["Plataforma", "iPhone, con iOS 17 o posterior. No hay versión para Android"],
    ["Precio en España", "{yearly} al año con 3 días de prueba gratis para nuevos suscriptores, o {weekly} a la semana sin prueba. No hay versión gratuita"],
    ["Países", "España, Estados Unidos, Reino Unido, Australia, Alemania, Italia, Países Bajos y Bélgica"],
    ["Recetas en España", "{n} recetas propias del recetario español, con sus medidas"],
    ["Cuenta", "No hace falta. No hay registro; el plan se guarda en el iPhone"],
    ["Sin conexión", "El plan y las recetas funcionan sin internet"],
    ["Empresa", "TREMPIDO SL, Barcelona"],
    ["Contacto", "{email}"],
  ] as [string, string][],
  blocks: [
    {
      h2: "Qué hace",
      ul: [
        "Planifica una comida al día, o comida y cena, para los días de la semana que cocinas.",
        "Monta la semana para que quepa en el presupuesto semanal que tú pones.",
        "Tiene en cuenta cuántos sois y cuánto coméis, la dieta (vegetariana, vegana o pescetariana), ocho alérgenos, las proteínas que te gustan y los electrodomésticos que tienes.",
        "Evita repetir el mismo ingrediente principal en la semana y reparte los tipos de plato.",
        "Deja cambiar cualquier plato con un toque, fijar platos y marcar «no es para mí».",
        "Hace una sola lista de la compra: ingredientes sumados, envases enteros, por pasillos y con coste estimado.",
        "Enseña el tiempo, el coste estimado y los macros por ración de cada receta.",
      ],
    },
    {
      h2: "Qué no hace",
      ul: [
        "No hace el pedido al supermercado ni envía el carro a una tienda online.",
        "No usa los precios de ninguna cadena. Los costes son estimaciones con precios habituales en España.",
        "No tiene modo cocina con temporizadores.",
        "No escanea la nevera ni importa tus propias recetas.",
        "No planifica sobras ni tiene listas compartidas en directo.",
        "No tiene programas keto ni bajos en hidratos.",
        "No tiene versión para Android ni se comparte con «En familia».",
        "No tiene versión gratuita.",
      ],
    },
  ] as Block[],
  compareTitle: "Qué hay en la web y qué hay en la app",
  compareCols: { what: "Qué", web: "En esta web", app: "En la app" },
  compare: [
    ["Menús semanales", "{plans} menús de ejemplo ya montados, que cambian cada lunes", "Tu menú, hecho con tu presupuesto, tu dieta y los que sois en casa"],
    ["Recetas", "Una muestra de {sample} recetas, con ingredientes y el primer paso", "Las {n} recetas, con todos los pasos"],
    ["Lista de la compra", "La del menú de ejemplo, por pasillos", "La de tu menú, en envases enteros y con coste por producto"],
    ["Cambiar platos", "No. Los menús son fijos", "Sí, con un toque"],
    ["Coste estimado", "Sí, de cada menú y de cada receta", "Sí, de tu semana, comparado con tu presupuesto"],
    ["Dietas y alergias", "Menús vegetariano, vegano y pescetariano de ejemplo", "Filtros de dieta y de ocho alérgenos sobre todo el recetario"],
    ["Sin conexión", "No", "Sí, el plan y las recetas"],
    ["Precio", "Se consulta sin pagar ni registrarse", "Suscripción: {yearly} al año o {weekly} a la semana"],
  ] as [string, string, string][],
  forTitle: "Para quién es",
  forYes: [
    "Para quien quiere la semana decidida y le importa lo que cuesta.",
    "Para quien hace la compra en persona, en su supermercado de siempre, con una lista ordenada por pasillos.",
    "Para quien no quiere crear otra cuenta.",
  ],
  forNoTitle: "Para quién no es",
  forNo: [
    "Para quien necesita Android.",
    "Para quien quiere que la lista se convierta sola en un pedido online.",
    "Para quien quiere planificar con sus propias recetas.",
  ],
  faqTitle: "Preguntas frecuentes",
  faq: [
    { q: "¿Qué es Pick?", a: "Pick es una app para iPhone que planifica las comidas y cenas de la semana según tu presupuesto, tu dieta y los que sois en casa, y hace una sola lista de la compra con un coste estimado. La publica TREMPIDO SL, de Barcelona." },
    { q: "¿Pick es gratis?", a: "No. Es de suscripción: {yearly} al año con 3 días de prueba gratis para nuevos suscriptores, o {weekly} a la semana sin prueba." },
    { q: "¿Pick funciona en Android?", a: "No. Pick solo existe para iPhone, con iOS 17 o posterior." },
    { q: "¿Pick hace la compra por mí?", a: "No. Pick hace la lista de la compra y estima lo que cuesta. La compra la haces tú donde quieras." },
    { q: "¿Las recetas de Pick son españolas?", a: "El recetario de España tiene {n} recetas escritas para España, con sus medidas y sus ingredientes. Cada país donde está Pick tiene su propio recetario." },
    { q: "¿Las fotos de los platos son reales?", a: "No. Las fotos de los platos están generadas con IA para enseñar cómo queda cada receta." },
  ] as Faq[],
}

const NOT_FOUND_ES = {
  title: "Esta página no existe",
  lead: "Puede que el enlace esté mal escrito o que esa receta solo esté en la app. Desde aquí llegas a todo lo demás.",
}

// ── the contract ────────────────────────────────────────────────────────────

/** "a, b y c" */
const listEs = (items: string[], or = false) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${or ? "o" : "y"} ${items[items.length - 1]}`

/** The slugs the Spanish ladder was published with: kind of week, amount, household. */
function budgetSlug(p: BudgetShape) {
  const kind = p.both ? (p.nights === 7 ? "7-dias" : "comida-y-cena") : p.nights === 7 ? "7-cenas" : "economico"
  const who = p.people === 1 ? "-una-persona" : p.people === 2 ? "" : `-${p.people}-personas`
  return `${kind}-${p.budget}-euros${who}`
}

export const es: PagesContent = {
  format: {
    weekRange: weekRangeEs,
    month: monthEs,
    date: (iso) => {
      const [y, m, d] = iso.split("-").map(Number)
      return `${d} de ${monthEs(`${y}-${m}`)}`
    },
    list: listEs,
    dish: (name) => name.charAt(0).toLowerCase() + name.slice(1),
    ingredient: (name) => name.charAt(0).toLowerCase() + name.slice(1),
    pack: (pack, unit) => (unit === "g" && pack >= 1000 ? `${pack / 1000} kg` : unit === "ud" ? `${pack} unidades` : `${pack} ${unit}`),
  },
  plan: PLAN_ES,
  budget: {
    hubSlug: "economico",
    slug: budgetSlug,
    // Written one by one for Spain; a ladder row without a text here has no page.
    text: (p): BudgetText | null => BUDGET_ES[budgetSlug(p)] ?? null,
    shortFixed: BUDGET_SHORT_FIXED,
    page: BUDGET_PAGE_ES,
    hub: BUDGET_HUB_ES,
  },
  store: {
    opening: (s) => STORE_OPENING_ES[s.slug],
    ...STORE_ES,
  },
  facts: {
    slugs: { pricing: "precios", cost: "como-calculamos-el-coste", about: "que-es-pick" },
    nav: FACT_NAV_ES,
    ct: { pricing: "precios", cost: "coste", about: "que-es" },
    moreTitle: "Sigue leyendo",
    pricing: PRECIOS_ES,
    cost: COSTE_ES,
    about: QUE_ES,
  },
  notFound: NOT_FOUND_ES,
}
