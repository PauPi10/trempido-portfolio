// Italian copy of the extra pages (see ./types.ts for the contract): the
// budget ladder of weekly menus and its index, the per-supermarket texts and
// the three fact pages (prices, how costs are estimated, what Pick is).
//
// Amounts, prices, counts and the country name arrive as {placeholders} or
// arguments. Sentences are written so the bare value drops in: "sotto i
// {amount}", "in {country}", "per chi fa la spesa da {store}".
//
// Two Italian traps handled here instead of in the strings:
// - the week range carries its own preposition ("dal 30 novembre al 6
//   dicembre 2026", "dall'8 al 14 marzo 2027"), so strings say "settimana
//   {range}" and never "settimana dal {range}";
// - dates are never preceded by an article in the strings ("il 8" would be
//   wrong, it is "l'8"): they follow a colon or "in data".
//
// No recipe data here, so the footer can import the module.

import type { Block, BudgetShape, BudgetText, BudgetVars, Faq, PagesContent } from "./types"

// ── dates ───────────────────────────────────────────────────────────────────

const MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"]

/** The day as Italian writes it: the first of the month is "1º". */
const day = (d: number) => (d === 1 ? "1º" : String(d))
/** "dal 30", "dall'8", "dall'11", "dal 1º" */
const from = (d: number) => (d === 8 || d === 11 ? `dall'${d}` : `dal ${day(d)}`)
/** "al 6", "all'8", "all'11", "al 1º" */
const to = (d: number) => (d === 8 || d === 11 ? `all'${d}` : `al ${day(d)}`)

/** "dal 30 novembre al 6 dicembre 2026": Monday to Sunday of the week `d` is in, preposition included. */
function weekRangeIt(d = new Date()) {
  const mon = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  mon.setUTCDate(mon.getUTCDate() - ((mon.getUTCDay() + 6) % 7))
  const sun = new Date(mon)
  sun.setUTCDate(mon.getUTCDate() + 6)
  const m1 = MONTHS[mon.getUTCMonth()], m2 = MONTHS[sun.getUTCMonth()]
  const y1 = mon.getUTCFullYear(), y2 = sun.getUTCFullYear()
  const start = y1 !== y2 ? `${from(mon.getUTCDate())} ${m1} ${y1}` : m1 !== m2 ? `${from(mon.getUTCDate())} ${m1}` : from(mon.getUTCDate())
  return `${start} ${to(sun.getUTCDate())} ${m2} ${y2}`
}

/** "novembre 2026" from "2026-11". */
const monthIt = (ym: string) => {
  const [y, m] = ym.split("-").map(Number)
  return `${MONTHS[m - 1]} ${y}`
}

/** "a, b e c"; with `or`, "a, b o c". */
const listIt = (items: string[], or = false) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${or ? "o" : "e"} ${items[items.length - 1]}`

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
const num = (n: number) => String(n).replace(".", ",")

// ── weekly plans: shared lines ──────────────────────────────────────────────

const PLAN_IT = {
  weekOf: "Settimana {range}",
  weekLead: "Il menu della settimana {range}: cinque cene per due persone, con lo scontrino stimato e la lista della spesa completa.",
  ticketHead: "Scontrino stimato",
  servingsLabel: "Solo quello che finisce nel piatto, a porzioni:",
  ticketRest: "Basi di dispensa a parte ({staples}).",
  how: "Come calcoliamo il costo",
  scaleTitle: "Lo stesso menu, a seconda di quanti siete",
  scaleTicket: "scontrino stimato",
  scaleServings: "{price} a porzioni",
  scaleNote:
    "In grande, lo scontrino stimato: conta le confezioni intere, per questo per una persona non è la metà che per due. Sotto, quanto costa solo il cibo che usi davvero, a porzioni.",
  factLinks: "Per saperne di più su Pick",
}

// ── the budget ladder ───────────────────────────────────────────────────────
// One set of texts per kind of week (dinners or lunch and dinner, 5 or 7
// days) and household, written so the amount drops in after "sotto i".

const WORDS: Record<number, string> = { 1: "una", 2: "due", 3: "tre", 4: "quattro", 5: "cinque", 6: "sei", 7: "sette", 10: "dieci", 14: "quattordici" }
const word = (n: number) => WORDS[n] ?? String(n)
const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** "1 persona", "4 persone" */
const peopleShort = (n: number) => (n === 1 ? "1 persona" : `${n} persone`)
/** Inside a sentence: "una persona", "due persone", "una famiglia di quattro", "6 persone". */
const who = (n: number) => (n === 1 ? "una persona" : n === 2 ? "due persone" : n === 4 ? "una famiglia di quattro" : `${n} persone`)

/** Kind of week, amount, household. The five dinners for two are the fixed plans ("economico-25-euro"). */
function budgetSlug(p: BudgetShape) {
  const kind = p.both ? (p.nights === 7 ? "7-giorni" : "pranzo-e-cena") : p.nights === 7 ? "7-cene" : "economico"
  const tail = p.people === 1 ? "-per-una-persona" : p.people === 2 ? "" : `-per-${p.people}-persone`
  return `${kind}-${p.budget}-euro${tail}`
}

function budgetText(p: BudgetShape, v: BudgetVars): BudgetText {
  const one = p.people === 1
  const two = p.people === 2
  const family = p.people >= 4
  // dinners only, Monday to Friday
  if (!p.both && p.nights === 5) {
    if (one) {
      return {
        title: `Menu settimanale per una persona sotto i ${v.amount}`,
        h1: `menu settimanale per una persona sotto i ${v.amount}`,
        lead: `Cinque cene per chi cucina solo per sé, con uno scontrino stimato che resta sotto i ${v.amount}. Cucinare per uno costa di più a porzione perché le confezioni sono pensate per più persone: questo menu è scelto per sfruttarle bene.`,
        short: "5 cene per 1 persona",
      }
    }
    return {
      title: family ? `Menu settimanale economico per ${p.people} persone sotto i ${v.amount}` : `Menu settimanale per ${p.people} sotto i ${v.amount}`,
      h1: `menu settimanale per ${p.people} persone sotto i ${v.amount}`,
      lead: `Cinque cene per ${who(p.people)} con un tetto di ${v.amount}. Sono ${v.servings} porzioni, quindi la media deve restare sotto ${v.perServing} a porzione.`,
      short: `5 cene per ${peopleShort(p.people)}`,
    }
  }
  // dinners only, the whole week
  if (!p.both) {
    return {
      title: family
        ? `Menu settimanale per famiglia: ${p.nights} cene per ${p.people} sotto i ${v.amount}`
        : `Menu settimanale sotto i ${v.amount}: ${p.nights} cene per ${one ? "una persona" : p.people}`,
      h1: `${word(p.nights)} cene per ${two ? "due" : peopleShort(p.people).replace(/^1 /, "una ")} sotto i ${v.amount}`,
      lead: `Una cena diversa ogni sera, dal lunedì alla domenica, per ${who(p.people)}. La spesa stimata di tutta la settimana resta sotto i ${v.amount}.`,
      short: `${p.nights} cene per ${peopleShort(p.people)}`,
    }
  }
  // lunch and dinner, Monday to Friday
  if (p.nights === 5) {
    return {
      title: one
        ? `Pranzo e cena per una persona sotto i ${v.amount} a settimana`
        : `Menu settimanale pranzo e cena per ${p.people} sotto i ${v.amount}`,
      h1: `pranzo e cena per ${one ? "una persona" : two ? "due" : `${p.people} persone`} sotto i ${v.amount}`,
      lead: `Dal lunedì al venerdì, pranzo e cena per ${who(p.people)}: ${word(v.dishes)} piatti, un'unica lista della spesa e uno scontrino stimato sotto i ${v.amount}.`,
      short: `Pranzo e cena, 5 giorni, ${peopleShort(p.people)}`,
    }
  }
  // lunch and dinner, the whole week
  return {
    title: family
      ? `Menu settimanale per famiglia sotto i ${v.amount}: pranzo e cena`
      : `Menu di ${p.nights} giorni sotto i ${v.amount}: pranzo e cena per ${one ? "uno" : p.people}`,
    h1: `menu di ${p.nights} giorni per ${one ? "una persona" : two ? "due" : `${p.people} persone`} sotto i ${v.amount}`,
    lead: `Tutta la settimana, pranzo e cena, per ${who(p.people)}. ${capFirst(word(v.dishes))} piatti, ${v.servings} porzioni, un'unica lista della spesa e uno scontrino stimato che resta sotto i ${v.amount}.`,
    short: `Pranzo e cena, ${p.nights} giorni, ${peopleShort(p.people)}`,
  }
}

const BUDGET_PAGE_IT = {
  faqTill: "Alla cassa pagherò davvero meno di {budget}?",
  faqTillA:
    "È una stima, non un prezzo garantito. Questa settimana le porzioni del menu costano in tutto {total} e lo scontrino a confezioni intere arriva a {ticket}: tutte e due le cifre restano sotto i {budget}. Le basi di dispensa che il menu usa (olio, sale, spezie) non entrano nello scontrino: comprarle tutte da zero costerebbe altri {staples}. Quello che paghi dipende dal tuo negozio e dalla settimana.",
  faqOne: "Perché cucinare per una persona costa di più a porzione?",
  faqOneA:
    "Per via delle confezioni. La ricetta chiede 80 g di riso e il pacco è da un chilo. Questa settimana le porzioni di questo menu costano {total}, ma lo scontrino sale a {ticket} perché si comprano confezioni intere. Quello che avanza ({leftover}) resta in dispensa per la settimana dopo.",
  faqFamily: "Le porzioni sono da adulto?",
  faqFamilyA:
    "Sì. Le dosi sono calcolate per {people} porzioni da adulto per ogni piatto. Nell'app indichi quanti siete e quanto mangiate, e dosi e costo si ricalcolano.",
  faqLunch: "Pranzo e cena finiscono nella stessa lista della spesa?",
  faqLunchA:
    "Sì. I {n} piatti della settimana stanno in un'unica lista, con le quantità già sommate. Se due piatti hanno la cipolla, la cipolla compare una volta sola, con il totale.",
}

const BUDGET_HUB_IT = {
  title: "Menu settimanale economico: {n} menu già pronti per budget",
  description:
    "Menu settimanali economici già pronti, da {min} a {max}, per {households} persone. Ognuno con i suoi piatti, la lista della spesa e lo scontrino stimato.",
  h1: "menu settimanale economico",
  lead: "{n} menu economici già pronti, da {min} a {max} a settimana, per {households} persone. Ognuno con i suoi piatti, la sua lista della spesa e una stima di quanto costa riempire il carrello.",
  tableTitle: "Tutti i menu economici di questa settimana",
  cols: { menu: "Menu", what: "Cosa comprende", cap: "Tetto", servings: "Costo a porzioni", ticket: "Scontrino stimato", per: "A porzione" },
  tableNote:
    "Cifre della settimana {range}, calcolate con prezzi tipici dei supermercati in {country}. Non sono i prezzi di una catena precisa. I menu cambiano ogni lunedì e vengono pubblicati solo quelli che stanno dentro il loro tetto.",
  readTitle: "Come leggere le due cifre",
  read: [
    "Il costo a porzioni è quanto vale il cibo che finisce nel piatto: gli 80 g di riso che chiede la ricetta, non il pacco intero.",
    "Lo scontrino stimato è quanto costa riempire il carrello: le quantità di tutta la settimana, sommate e arrotondate per eccesso a confezioni intere. Le basi di dispensa (olio, sale, spezie) restano fuori, perché non si comprano ogni settimana.",
    "In questi menu il tetto vale per tutte e due. Un menu compare qui solo se, quella settimana, sia le porzioni sia lo scontrino restano sotto.",
  ],
  pickTitle: "Quale scegliere",
  pick: [
    "Se ti basta sistemare le cene dal lunedì al venerdì, guarda i menu da 5 cene. Sono quelli con il tetto più basso.",
    "Se cucini sia a pranzo sia a cena, guarda i menu pranzo e cena: tutti i piatti della settimana finiscono in un'unica lista della spesa.",
    "Se vivi da solo, guarda lo scontrino più che le porzioni. Per una persona è dove le due cifre si allontanano di più.",
  ],
  faq: [
    {
      q: "Qual è il menu settimanale più economico di questa settimana?",
      a: "Questa settimana lo scontrino più basso è quello di «{cheapName}»: {cheapTicket} stimati, a confezioni intere. Il più economico a porzione è «{perName}», con una media di {perPrice}.",
    },
    {
      q: "Questi menu vanno bene anche se faccio la spesa in un altro supermercato?",
      a: "Sì. Le ricette usano prodotti di tutti i giorni e la lista è divisa per reparto, quindi funziona in qualsiasi negozio. Quello che cambia è il prezzo: queste cifre sono stime fatte con prezzi tipici in {country}, non i prezzi di una catena.",
    },
    {
      q: "Posso avere un menu con un altro budget o per un altro numero di persone?",
      a: "Sul sito i menu sono fissi. Nell'app Pick imposti il tuo budget settimanale, quanti siete, la tua dieta e le tue allergie, e la settimana viene costruita su misura. L'app è a pagamento: {yearly} all'anno con 3 giorni di prova gratuita per i nuovi abbonati, oppure {weekly} a settimana senza prova.",
    },
  ] as Faq[],
}

// ── supermarket pages ───────────────────────────────────────────────────────
// One opening line per chain, about the shopper and never about the chain:
// nothing here states a fact about a supermarket. Written one by one because
// Italian picks the preposition by ear ("all'Esselunga", "alla Coop", "da
// Lidl"); a chain without a line here gets the neutral fallback with "da".

const STORE_OPENING_IT: Record<string, string> = {
  conad: "Se la spesa della settimana la fai alla Conad, qui trovi le cene già decise prima ancora di prendere il carrello.",
  esselunga: "Un menu per entrare all'Esselunga con la lista già chiusa, senza decidere la cena davanti allo scaffale.",
  coop: "Cinque cene per due, pensate per chi fa la spesa alla Coop e vuole sistemare la settimana con un giro solo.",
  carrefour: "Per chi fa la spesa al Carrefour: le cene dal lunedì al venerdì già scelte e una lista da percorrere tutta d'un fiato.",
  lidl: "Se il tuo supermercato di sempre è Lidl, questo menu fa per te le due cose più faticose: decidere cosa cucinare e segnare cosa manca.",
  eurospin: "Le cene della settimana per chi fa la spesa all'Eurospin, con tutto quello che serve in un'unica lista.",
  pam: "Un menu per la spesa grossa della settimana al Pam: cinque cene per due e la lista con le quantità già sommate.",
  despar: "Se fai la spesa da Despar, qui ci sono cinque cene per due e la lista completa, per non girare a vuoto tra le corsie.",
  aldi: "Per chi fa la spesa da Aldi: le cene dal lunedì al venerdì già decise, con le dosi per due.",
  md: "Un menu settimanale per chi va da MD a fare la spesa: cinque cene, una lista, niente da improvvisare.",
  penny: "Se fai la spesa al PENNY, queste sono cinque cene per due con la lista ordinata per andare reparto dopo reparto.",
  bennet: "Le cene della settimana per chi fa la spesa al Bennet: cinque piatti per due e quello che c'è da segnare.",
  iper: "Per chi riempie il carrello all'Iper: un menu di cinque cene con la lista già fatta e un costo stimato.",
  todis: "Se la tua spesa della settimana è da Todis, ecco cinque cene per due e una lista corta per non dimenticare niente.",
  tigros: "Un menu per chi fa la spesa al Tigros: le cene dal lunedì al venerdì sistemate e la lista nell'ordine dei reparti.",
}

const STORE_IT = {
  introMenu: "Questa settimana in tavola: {dishes}.",
  introList:
    "La lista ha {lines} prodotti, senza contare le basi di dispensa, e la sezione più lunga è «{aisle}», con {aisleCount}. Lo scontrino stimato per {people} è di {ticket}, calcolato con prezzi tipici in {country} e non con quelli di {store}.",
  faqPrices: "I prezzi di questo menu sono quelli di {store}?",
  faqPricesA:
    "No. Sono stime fatte con una tabella di prezzi tipici dei supermercati in {country}, la stessa per tutte le catene. Pick non consulta i prezzi di {store} e non è affiliata a {store}. Lo scontrino di questa settimana ({ticket} per {people}) è un riferimento, non quello che leggerai alla cassa.",
  faqShop: "Posso cucinare questo menu comprando tutto da {store}?",
  faqShopA:
    "Di norma sì: il menu usa prodotti di tutti i giorni, come {ingredients}, e la lista è divisa per reparto, così va bene con qualsiasi disposizione del negozio. Non verifichiamo l'assortimento di nessuna catena, quindi può capitare che un prodotto sia in un formato diverso o vada sostituito con uno simile.",
  faqPeople: "Quanto costa questo menu settimanale per 1, 2 o 4 persone?",
  faqPeopleA:
    "Con i piatti di questa settimana, lo scontrino stimato è di {t1} per una persona, {t2} per due e {t4} per quattro. Non basta moltiplicare, perché si comprano confezioni intere. A porzioni, cioè contando solo il cibo che usi, sono {s1}, {s2} e {s4}.",
}

// ── fact pages ──────────────────────────────────────────────────────────────

const PREZZI_IT = {
  title: "Prezzi di Pick in {country}: {yearly} l'anno o {weekly}/settimana",
  description:
    "Pick costa {yearly} all'anno con 3 giorni di prova gratuita per i nuovi abbonati, o {weekly} a settimana senza prova. Cosa include e come si disdice.",
  eyebrow: "Prezzi in {country}",
  h1: "quanto costa pick",
  lead: "Pick è un'app a pagamento per iPhone. In {country} costa {yearly} all'anno, con 3 giorni di prova gratuita se è il tuo primo abbonamento, oppure {weekly} a settimana senza prova. Non esiste una versione gratuita.",
  updated: "Prezzi letti sull'App Store in data {date}. Se l'App Store ti mostra un prezzo diverso, vale quello dell'App Store.",
  plansTitle: "I due piani",
  cols: { plan: "Piano", price: "Prezzo", trial: "Prova gratuita", equals: "A quanto equivale" },
  yearly: { name: "Annuale", price: "{yearly} all'anno", trial: "3 giorni, solo nuovi abbonati", equals: "Circa {perWeek} a settimana" },
  weekly: { name: "Settimanale", price: "{weekly} a settimana", trial: "Non c'è", equals: "{perYear} se lo tieni per 52 settimane" },
  plansNote: "I due piani danno accesso alle stesse cose. Cambiano solo il periodo di addebito e la prova. Non c'è un piano mensile e non c'è un acquisto una tantum.",
  blocks: [
    {
      h2: "Come funziona la prova di 3 giorni",
      ol: [
        "Oggi: inizi la prova con il piano annuale. Hai la tua settimana organizzata, la tua lista della spesa e tutto il ricettario.",
        "Giorno 2: se hai attivato le notifiche, Pick ti avvisa che la prova sta per finire.",
        "Giorno 3: parte l'abbonamento e Apple ti addebita {yearly}. Se disdici prima, non paghi niente.",
      ],
      p: [
        "La prova è riservata a chi si abbona a Pick per la prima volta. Perché non si trasformi in abbonamento, va disdetta almeno 24 ore prima della scadenza. Il piano settimanale non ha prova: l'addebito parte subito.",
      ],
    },
    {
      h2: "Come si paga e come si disdice",
      p: [
        "L'abbonamento è gestito e addebitato da Apple, sul tuo account Apple. Si rinnova da solo alla fine di ogni periodo, finché non lo disdici.",
        "Per disdire: Impostazioni dell'iPhone, il tuo nome, Abbonamenti, Pick, Annulla abbonamento. Fallo almeno 24 ore prima del rinnovo. Eliminare l'app non annulla l'abbonamento. Dopo la disdetta continui ad avere accesso fino alla fine del periodo già pagato.",
        "Anche i rimborsi li gestisce Apple, da reportaproblem.apple.com. Pick non può rimborsare di sua iniziativa un addebito dell'App Store.",
      ],
    },
    {
      h2: "Cosa include",
      ul: [
        "Il menu della settimana: il pranzo, oppure pranzo e cena, per i giorni in cui cucini.",
        "Un menu costruito sul tuo budget settimanale, su quanti siete e su quanto mangiate.",
        "Filtri per dieta (vegetariana, vegana, pescetariana) e per otto allergeni. Il filtro allergie è indicativo: controlla sempre le etichette.",
        "Tutto il ricettario dell'edizione {country}: {n} ricette con ogni passaggio, il tempo, il costo stimato e i macro a porzione.",
        "Cambiare qualsiasi piatto con un tocco, bloccare quelli che ti piacciono e scartare quelli che non fanno per te.",
        "Un'unica lista della spesa: quantità sommate, confezioni intere, divisa per reparto e con il costo stimato.",
        "Nessun account e nessuna registrazione. Il menu e le ricette funzionano anche offline.",
      ],
    },
    {
      h2: "Cosa non include",
      ul: [
        "Non c'è una versione gratuita. Senza prova o abbonamento attivo l'app non si può usare.",
        "Esiste solo per iPhone, con iOS 17 o successivo. Non c'è una versione per Android.",
        "Non ordina la spesa al supermercato e non manda la lista a nessun negozio online.",
        "Non usa i prezzi di una catena precisa: i costi sono stime.",
        "Non ha una modalità cucina con i timer, non scansiona il frigo e non importa le tue ricette.",
        "L'abbonamento non si può condividere con «In famiglia» di Apple.",
      ],
    },
  ] as Block[],
  faqTitle: "Domande sul prezzo",
  faq: [
    { q: "Pick è gratis?", a: "No. Pick è in abbonamento: {yearly} all'anno con 3 giorni di prova gratuita per i nuovi abbonati, oppure {weekly} a settimana senza prova. Non esiste una versione gratuita." },
    { q: "Scaricare l'app costa qualcosa?", a: "No. Scaricare Pick dall'App Store non costa niente, ma per usarla devi iniziare la prova gratuita di 3 giorni del piano annuale oppure abbonarti." },
    { q: "Quanto costa Pick al mese?", a: "Non c'è un piano mensile. Il piano annuale costa {yearly}, cioè circa {perMonth} al mese. L'altro piano è settimanale: {weekly} ogni settimana." },
    { q: "Come disdico la prova o l'abbonamento?", a: "Dall'iPhone: Impostazioni, il tuo nome, Abbonamenti, Pick, Annulla abbonamento. Fallo almeno 24 ore prima che finisca la prova o il periodo, così non si rinnova. Eliminare l'app non basta." },
    { q: "Posso avere un rimborso?", a: "I rimborsi degli acquisti sull'App Store li gestisce Apple. Puoi chiederne uno da reportaproblem.apple.com." },
    { q: "Il prezzo è lo stesso negli altri paesi?", a: "Non sempre. In {country} sono {yearly} all'anno e {weekly} a settimana. Negli altri paesi il prezzo è nella valuta locale. Fa fede il prezzo che ti mostra l'App Store." },
    { q: "Quale piano conviene?", a: "Dipende da quanto pensi di usarla. L'annuale equivale a circa {perWeek} a settimana ed è l'unico con la prova. Il settimanale costa {weekly} ogni settimana e va bene per usarla per poco tempo senza impegnarti per un anno." },
  ] as Faq[],
}

const COSTO_IT = {
  title: "Come Pick calcola il costo di un menu settimanale",
  description:
    "Da dove vengono i costi di Pick: una tabella di prezzi tipici in {country}, quantità sommate, confezioni intere e basi di dispensa a parte. Sono stime.",
  eyebrow: "Metodo",
  h1: "come calcoliamo il costo",
  lead: "Ogni prezzo che vedi in Pick è una stima. Qui spieghiamo da dove viene, cosa comprende, cosa lascia fuori e perché il tuo scontrino non sarà identico.",
  updated: "Ultima revisione della tabella dei prezzi: {revised}. Pagina aggiornata in data {date}.",
  shortTitle: "In breve",
  short: [
    "Pick non usa i prezzi in tempo reale di nessun supermercato. Usa una sua tabella di prezzi tipici in {country}, compilata a mano, con {products} prodotti e la confezione in cui si vende ciascuno.",
    "Ogni ricetta ha un costo stimato a porzione.",
    "La lista della spesa somma le quantità di tutta la settimana, le arrotonda per eccesso a confezioni intere e dà un prezzo a ogni confezione. Questo è lo scontrino stimato.",
    "Le basi di dispensa (olio, sale, spezie) compaiono nella lista, ma non entrano nel totale.",
    "Scegliere un supermercato o un altro non cambia nessuna cifra.",
    "La tabella attuale è di {revised}. Non si aggiorna da sola.",
  ],
  twoTitle: "Due cifre diverse: quello che mangi e quello che paghi",
  two: [
    "Il costo a porzione è quanto valgono le quantità che servono per una porzione del piatto. È una stima fatta ricetta per ricetta, nel momento in cui viene scritta. Il ricettario dell'edizione {country} ha {n} ricette, da {min} a {max} a porzione, con una media di {avg}.",
    "Lo scontrino stimato è quanto costa riempire il carrello. La ricetta chiede 80 g di riso, ma il supermercato vende il pacco da un chilo. Lo scontrino conta il pacco.",
    "Le due cifre si calcolano separatamente e non coincidono, né devono. Per una persona lo scontrino di solito resta ben sopra le porzioni, perché di ogni confezione avanza parecchio. Più siete a tavola, meglio si sfruttano le confezioni e più le due cifre si avvicinano.",
  ],
  exampleTitle: "Un esempio con il menu di questa settimana",
  example: "Il menu della settimana {range} ha {count} cene: {dishes}. Ecco le sue due cifre a seconda di quante persone mangiano.",
  exampleCols: { people: "Persone", servings: "Costo a porzioni", ticket: "Scontrino stimato", staples: "Basi a parte", leftover: "Resta in casa" },
  exampleNote:
    "«Resta in casa» è il valore di quello che avanza nelle confezioni comprate. «Basi a parte» è quanto costerebbe comprare da zero tutte le basi di dispensa usate dal menu. I piatti e la lista completa sono qui:",
  stepsTitle: "Come si calcola lo scontrino, passo per passo",
  steps: [
    "Si sommano le quantità di ogni ingrediente in tutti i piatti della settimana, moltiplicate per il numero di persone. Se tre ricette hanno l'aglio, l'aglio compare una volta sola.",
    "Ogni quantità viene convertita nell'unità in cui si vende il prodotto. Un cucchiaio di riso, per esempio, conta come 15 g.",
    "Si divide per la dimensione della confezione e si arrotonda sempre per eccesso. Mezza scatola di ceci non la vende nessuno.",
    "Si moltiplica il numero di confezioni per il prezzo tipico di una confezione.",
    "I prodotti segnati come basi di dispensa si sommano a parte e restano fuori dal totale.",
  ],
  tableTitle: "Com'è fatta la tabella dei prezzi",
  table: "La tabella ha una riga per prodotto: il reparto, se è una base di dispensa, la dimensione della confezione e il prezzo tipico di quella confezione. Alcune righe, così come sono:",
  tableCols: { product: "Prodotto", pack: "Confezione", price: "Prezzo tipico" },
  tableSample: { it: ["Spaghetti", "Uova", "Ceci in scatola", "Patate", "Petto di pollo", "Passata di pomodoro"] },
  stapleSample: { it: ["Olio extravergine d'oliva", "Sale fino", "Pepe nero macinato", "Zucchero", "Farina 00", "Aceto di vino bianco", "Origano secco", "Peperoncino secco", "Dado vegetale", "Miele"] },
  staplesTitle: "Cosa conta come base di dispensa",
  staplesBody:
    "{staples} dei {products} prodotti sono segnati come basi: cose che si comprano ogni tanto e durano settimane. Tra queste: {names}. Compaiono nella lista perché non manchi niente, ma restano fuori dal totale: sommarle gonfierebbe la spesa di ogni settimana con cose che non comprerai.",
  notTitle: "Cosa questa stima non è",
  not: [
    "Non sono i prezzi di {store1}, {store2}, {store3} né di nessun'altra catena. La tabella è la stessa qualunque supermercato tu scelga.",
    "Non è un prezzo in tempo reale. Non tiene conto di offerte, marche, formati diversi o differenze tra una città e l'altra.",
    "Non sa cosa hai già in casa. Se ti è avanzato del riso dalla settimana scorsa, il tuo scontrino sarà più basso.",
    "Non è una promessa di risparmio. Pick non garantisce che spenderai una cifra precisa.",
  ],
  errorTitle: "Di quanto può sbagliare",
  error: [
    "Non abbiamo una nostra misura dell'errore, quindi non diamo una percentuale. La tabella punta a dare l'ordine di grandezza giusto, non a indovinare il centesimo.",
    "Usala per confrontare i menu tra loro e per capire se una settimana sarà più vicina ai {lo} o ai {hi}. Per sapere esattamente quanto pagherai conta solo lo scontrino del tuo negozio.",
  ],
  webTitle: "Nei menu di questo sito",
  web: [
    "Ogni menu settimanale del sito mostra lo scontrino stimato a confezioni intere e, sotto, il totale a porzioni.",
    "Nei menu con un budget, il tetto vale per tutte e due le cifre. Se una settimana un menu non sta dentro il suo tetto, quella settimana non viene pubblicato.",
    "Le pagine per supermercato usano la stessa tabella di tutte le altre. Il nome della catena non cambia nessun prezzo.",
  ],
  faqTitle: "Domande sui costi",
  faq: [
    { q: "Pick usa i prezzi veri di {store1}, {store2} o {store3}?", a: "No. Pick usa una sua tabella di prezzi tipici dei supermercati in {country}, con {products} prodotti. Ultima revisione: {revised}. Non consulta i prezzi di nessuna catena e non è affiliata a nessuna." },
    { q: "Perché il mio scontrino non coincide con quello di Pick?", a: "Perché è una stima. Cambiano i prezzi del tuo negozio, le offerte, le marche e i formati, e Pick non sa cosa hai già in casa. Serve a capire l'ordine di grandezza della spesa, non l'importo esatto." },
    { q: "Il costo della settimana comprende olio e sale?", a: "No. Le basi di dispensa, come olio, sale e spezie, compaiono nella lista della spesa ma si sommano a parte. I prodotti segnati come basi sono {staples}." },
    { q: "Perché lo scontrino per una persona non è la metà di quello per due?", a: "Perché si comprano confezioni intere. Per il menu di questa settimana lo scontrino stimato è di {t1} per una persona e di {t2} per due, mentre a porzioni il costo raddoppia davvero: {s1} e {s2}." },
    { q: "Ogni quanto si aggiornano i prezzi?", a: "La tabella viene rivista a mano e porta una data. La versione attuale è di {revised}. I prezzi non si aggiornano in tempo reale." },
    { q: "Il costo cambia se nell'app scelgo un altro supermercato?", a: "No. Il supermercato che scegli non cambia i prezzi. Tutte le catene usano la stessa tabella di prezzi tipici." },
  ] as Faq[],
}

const COS_E_IT = {
  title: "Cos'è Pick: cosa fa l'app e cosa non fa",
  description:
    "Pick è un'app per iPhone che organizza pranzi e cene della settimana in base al tuo budget e scrive la lista della spesa con il costo stimato. La scheda completa.",
  eyebrow: "Scheda dell'app",
  h1: "cos'è pick",
  lead: "Pick è un'app per iPhone che organizza i tuoi pranzi e le tue cene della settimana in base al tuo budget e ti scrive un'unica lista della spesa con il costo stimato. Questa è la scheda completa: cosa fa e cosa non fa.",
  updated: "Scheda aggiornata in data {date}.",
  factsTitle: "I dati essenziali",
  facts: [
    ["Nome", "Pick"],
    ["Cos'è", "Un pianificatore di menu settimanali con lista della spesa"],
    ["Piattaforma", "iPhone, con iOS 17 o successivo. Non c'è una versione per Android"],
    ["Prezzo in {country}", "{yearly} all'anno con 3 giorni di prova gratuita per i nuovi abbonati, oppure {weekly} a settimana senza prova. Non esiste una versione gratuita"],
    ["Paesi", "Italia, Stati Uniti, Regno Unito, Australia, Spagna, Germania, Paesi Bassi e Belgio"],
    ["Ricette in {country}", "{n} ricette nel ricettario di questa edizione, con le sue unità di misura"],
    ["Supermercati", "{stores} catene tra cui scegliere nell'app. La scelta non cambia i prezzi stimati"],
    ["Account", "Non serve. Non c'è registrazione; il menu resta salvato sull'iPhone"],
    ["Offline", "Il menu e le ricette funzionano senza connessione"],
    ["Azienda", "TREMPIDO SL, Barcellona, Spagna"],
    ["Contatto", "{email}"],
  ] as [string, string][],
  blocks: [
    {
      h2: "Cosa fa",
      ul: [
        "Organizza il pranzo, oppure pranzo e cena, per i giorni della settimana in cui cucini.",
        "Costruisce la settimana in modo che stia dentro il budget settimanale che decidi tu.",
        "Tiene conto di quanti siete e di quanto mangiate, della dieta (vegetariana, vegana o pescetariana), di otto allergeni, delle proteine che ti piacciono e degli elettrodomestici che hai.",
        "Evita di ripetere lo stesso ingrediente principale nella settimana e alterna i tipi di piatto.",
        "Ti fa cambiare qualsiasi piatto con un tocco, bloccare quelli che vuoi tenere e segnare «non fa per me».",
        "Scrive un'unica lista della spesa: ingredienti sommati, confezioni intere, divisa per reparto e con il costo stimato.",
        "Mostra il tempo, il costo stimato e i macro a porzione di ogni ricetta.",
      ],
    },
    {
      h2: "Cosa non fa",
      ul: [
        "Non ordina la spesa al supermercato e non manda il carrello a un negozio online.",
        "Non usa i prezzi di nessuna catena. I costi sono stime fatte con prezzi tipici in {country}.",
        "Non ha una modalità cucina con i timer.",
        "Non scansiona il frigo e non importa le tue ricette.",
        "Non pianifica gli avanzi e non ha liste condivise in tempo reale.",
        "Non ha programmi keto o low carb.",
        "Non ha una versione per Android e l'abbonamento non si condivide con «In famiglia».",
        "Non ha una versione gratuita.",
      ],
    },
  ] as Block[],
  compareTitle: "Cosa trovi sul sito e cosa nell'app",
  compareCols: { what: "Cosa", web: "Su questo sito", app: "Nell'app" },
  compare: [
    ["Menu settimanali", "{plans} menu di esempio già pronti, che cambiano ogni lunedì", "Il tuo menu, fatto sul tuo budget, sulla tua dieta e su quanti siete"],
    ["Ricette", "Un assaggio di {sample} ricette, con gli ingredienti e il primo passaggio", "Tutte le {n} ricette, con ogni passaggio"],
    ["Lista della spesa", "Quella del menu di esempio, divisa per reparto", "Quella del tuo menu, a confezioni intere e con il costo di ogni prodotto"],
    ["Cambiare i piatti", "No. I menu sono fissi", "Sì, con un tocco"],
    ["Costo stimato", "Sì, di ogni menu e di ogni ricetta", "Sì, della tua settimana, messo a confronto con il tuo budget"],
    ["Diete e allergie", "Menu di esempio vegetariano, vegano e pescetariano", "Filtri per dieta e per otto allergeni su tutto il ricettario"],
    ["Offline", "No", "Sì, il menu e le ricette"],
    ["Prezzo", "Si consulta senza pagare e senza registrarsi", "Abbonamento: {yearly} all'anno o {weekly} a settimana"],
  ] as [string, string, string][],
  forTitle: "Per chi è",
  forYes: [
    "Per chi vuole la settimana già decisa e bada a quanto spende.",
    "Per chi fa la spesa di persona, nel supermercato di sempre, con una lista ordinata per reparto.",
    "Per chi non ha voglia di creare l'ennesimo account.",
  ],
  forNoTitle: "Per chi non è",
  forNo: [
    "Per chi ha bisogno di Android.",
    "Per chi vuole che la lista diventi da sola un ordine online.",
    "Per chi vuole pianificare con le proprie ricette.",
  ],
  faqTitle: "Domande frequenti",
  faq: [
    { q: "Cos'è Pick?", a: "Pick è un'app per iPhone che organizza pranzi e cene della settimana in base al tuo budget, alla tua dieta e a quanti siete in casa, e scrive un'unica lista della spesa con il costo stimato. La pubblica TREMPIDO SL, di Barcellona." },
    { q: "Pick è gratis?", a: "No. È in abbonamento: {yearly} all'anno con 3 giorni di prova gratuita per i nuovi abbonati, oppure {weekly} a settimana senza prova." },
    { q: "Pick funziona su Android?", a: "No. Pick esiste solo per iPhone, con iOS 17 o successivo." },
    { q: "Pick fa la spesa al posto mio?", a: "No. Pick scrive la lista della spesa e stima quanto costa. La spesa la fai tu, dove preferisci." },
    { q: "Le ricette di Pick sono pensate per chi cucina in {country}?", a: "Sì. Il ricettario di questa edizione ha {n} ricette scritte apposta, con le sue unità di misura e i suoi ingredienti. Ogni paese in cui Pick è disponibile ha il proprio ricettario." },
    { q: "Le foto dei piatti sono vere?", a: "No. Le foto dei piatti sono generate con l'intelligenza artificiale, per mostrare come si presenta ogni ricetta." },
  ] as Faq[],
}

// ── the contract ────────────────────────────────────────────────────────────

export const it: PagesContent = {
  format: {
    weekRange: weekRangeIt,
    month: monthIt,
    date: (iso) => {
      const [y, m, d] = iso.split("-").map(Number)
      return `${day(d)} ${monthIt(`${y}-${m}`)}`
    },
    list: listIt,
    dish: lowerFirst,
    ingredient: lowerFirst,
    pack: (pack, unit) => {
      if (unit === "g" && pack >= 1000) return `${num(pack / 1000)} kg`
      if (unit === "ml" && pack >= 1000) return `${num(pack / 1000)} l`
      if (unit === "pz") return pack === 1 ? "1 pezzo" : `confezione da ${pack}`
      if (unit === "spicchio") return pack === 1 ? "1 spicchio" : `${pack} spicchi`
      return `${pack} ${unit}`
    },
  },
  plan: PLAN_IT,
  budget: {
    hubSlug: "economico",
    slug: budgetSlug,
    text: budgetText,
    shortFixed: "{nights} cene per {people} persone",
    page: BUDGET_PAGE_IT,
    hub: BUDGET_HUB_IT,
  },
  store: {
    opening: (s) =>
      STORE_OPENING_IT[s.slug] ?? `Se la spesa della settimana la fai da ${s.name}, qui trovi le cene già decise prima di uscire di casa.`,
    ...STORE_IT,
  },
  facts: {
    slugs: { pricing: "prezzi", cost: "come-calcoliamo-il-costo", about: "cos-e-pick" },
    nav: { about: "Cos'è Pick", pricing: "Prezzi", cost: "Come calcoliamo il costo" },
    ct: { pricing: "prezzi", cost: "costo", about: "cos-e" },
    moreTitle: "Continua a leggere",
    pricing: PREZZI_IT,
    cost: COSTO_IT,
    about: COS_E_IT,
  },
  notFound: {
    title: "Questa pagina non esiste",
    lead: "Forse il link è scritto male, oppure quella ricetta c'è solo nell'app. Da qui arrivi a tutto il resto.",
  },
}
