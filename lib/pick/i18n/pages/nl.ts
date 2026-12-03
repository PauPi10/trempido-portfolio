// Dutch copy of the extra pages (see ./types.ts for the contract). It serves
// two editions, the Netherlands (/nl) and Flanders (/be), so nothing here names
// a currency, an amount, a chain or a country: those arrive as {placeholders}
// from the edition's data. The wording is kept neutral between the two
// ("afdeling" rather than "schap" or "rayon", "kassabon", "avondeten", no
// "winkelwagen" or "winkelkar").
//
// No recipe data here, so the footer can import the module.

import type { Loc } from "../../site"
import type { BudgetShape, BudgetText, BudgetVars, PagesContent } from "./types"

const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"]

/** "30 november t/m 6 december 2026": Monday to Sunday of the week `d` is in. */
function weekRange(d = new Date()) {
  const mon = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  mon.setUTCDate(mon.getUTCDate() - ((mon.getUTCDay() + 6) % 7))
  const sun = new Date(mon)
  sun.setUTCDate(mon.getUTCDate() + 6)
  const m1 = MONTHS[mon.getUTCMonth()], m2 = MONTHS[sun.getUTCMonth()]
  const y1 = mon.getUTCFullYear(), y2 = sun.getUTCFullYear()
  const from = y1 !== y2 ? `${mon.getUTCDate()} ${m1} ${y1}` : m1 !== m2 ? `${mon.getUTCDate()} ${m1}` : `${mon.getUTCDate()}`
  return `${from} t/m ${sun.getUTCDate()} ${m2} ${y2}`
}

const month = (ym: string) => {
  const [y, m] = ym.split("-").map(Number)
  return `${MONTHS[m - 1]} ${y}`
}

const list = (items: string[], or = false) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${or ? "of" : "en"} ${items[items.length - 1]}`

// Dutch keeps the capital of a name derived from a place or a person
// ("Thaise curry", "Gentse waterzooi"), so a dish or an ingredient only loses
// its capital inside a sentence when its first word is not one of these.
const PROPER =
  /^(Amerikaanse?|Ardeense?|Aziatische?|Belgische?|Caesarsalade|Chimay|Chinese|Franse?|Gentse?|Goudse?|Griekse?|Groningse?|Gruyère|Herve|Hollandse?|Indiase?|Indonesische?|Italiaanse?|Japanse?|Leerdammer|Luikse?|Madeirasaus|Maredsous|Marokkaanse?|Mediterrane|Mexicaanse?|Parmigiano|Passendale|Philly|Provençaalse?|Reblochon|Spaanse?|Surinaamse?|Tabasco|Thaise?|Toulouse-worst|Turkse?|Vietnamese|Vlaamse?|Worcestershiresaus)$/

function inSentence(name: string) {
  const first = name.split(/\s/)[0]
  if (PROPER.test(first)) return name
  if (name.startsWith("IJ")) return `ij${name.slice(2)}`
  // Only plain letters: names such as "İmam bayıldı" keep their spelling.
  return /^[A-ZÀ-Þ]/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name
}

const dec = (n: number) => String(n).replace(".", ",")

// ── the budget ladder ───────────────────────────────────────────────────────
// One set of texts per kind of week (dinners or lunch and dinner, 5 or 7
// days), written so the household and the amount drop in: the two editions
// have different amounts on some rows.

const WORDS: Record<number, string> = { 1: "één", 2: "twee", 3: "drie", 4: "vier", 5: "vijf", 6: "zes", 7: "zeven", 10: "tien", 14: "veertien" }
const word = (n: number) => WORDS[n] ?? String(n)
/** "één persoon", "twee personen", "een gezin van vier" */
const who = (n: number) => (n === 1 ? "één persoon" : n === 4 ? "een gezin van vier" : `${word(n)} personen`)
const peopleShort = (n: number) => (n === 1 ? "1 persoon" : `${n} personen`)

function budgetSlug(p: BudgetShape) {
  const family = p.people === 4
  const tail = p.people === 1 ? "-1-persoon" : p.people === 2 || family ? "" : `-${p.people}-personen`
  const head = family ? "gezin-" : ""
  if (p.both) return `${head}${p.nights === 7 ? "7-dagen" : "lunch-en-avondeten"}-${p.budget}-euro${tail}`
  if (p.nights === 7) return `${head}7-avonden-${p.budget}-euro${tail}`
  // Five dinners: "goedkoop-NN-euro" is taken by the two fixed plans for two.
  if (p.people === 1) return `voor-1-persoon-${p.budget}-euro`
  return family ? `gezin-${p.budget}-euro` : `${p.people}-personen-${p.budget}-euro`
}

function budgetText(p: BudgetShape, v: BudgetVars): BudgetText {
  const family = p.people >= 4
  const n = p.people
  if (!p.both && p.nights === 5) {
    if (n === 1) {
      return {
        title: `Goedkoop weekmenu voor 1 persoon onder ${v.amount}`,
        h1: `weekmenu voor 1 persoon onder ${v.amount}`,
        lead: `Vijf avondmaaltijden voor één persoon, met een geschatte kassabon die onder ${v.amount} blijft. Koken voor jezelf is per portie duurder omdat verpakkingen op meer eters zijn berekend. Dit weekmenu is daarom zo gekozen dat je ze goed opmaakt.`,
        short: "5 avondmaaltijden voor 1 persoon",
      }
    }
    return {
      title: family ? `Goedkoop weekmenu voor een gezin van ${n} onder ${v.amount}` : `Goedkoop weekmenu voor ${n} personen onder ${v.amount}`,
      h1: family ? `weekmenu voor een gezin van ${n} onder ${v.amount}` : `weekmenu voor ${n} personen onder ${v.amount}`,
      lead: `Vijf avondmaaltijden voor ${who(n)}, met een budget van ${v.amount}. Dat zijn ${v.servings} porties, dus gemiddeld mag een portie niet meer kosten dan ${v.perServing}.`,
      short: `5 avondmaaltijden voor ${peopleShort(n)}`,
    }
  }
  if (!p.both) {
    return {
      title: family ? `Weekmenu gezin: ${p.nights} avondmaaltijden voor ${n} onder ${v.amount}` : `Weekmenu voor ${n}: ${p.nights} avondmaaltijden onder ${v.amount}`,
      h1: `${word(p.nights)} avondmaaltijden voor ${n === 1 ? "één" : n} onder ${v.amount}`,
      lead: `Elke avond iets anders op tafel, van maandag tot en met zondag, voor ${who(n)}. De geschatte boodschappen voor de hele week blijven onder ${v.amount}.`,
      short: `${p.nights} avondmaaltijden voor ${peopleShort(n)}`,
    }
  }
  if (p.nights === 5) {
    return {
      title: `Weekmenu met lunch en avondeten voor ${n === 1 ? "1 persoon" : n} onder ${v.amount}`,
      h1: `lunch en avondeten voor ${n === 1 ? "1 persoon" : n} onder ${v.amount}`,
      lead: `Van maandag tot en met vrijdag, lunch en avondeten voor ${who(n)}: ${word(v.dishes)} gerechten, één boodschappenlijst en een geschatte kassabon onder ${v.amount}.`,
      short: `Lunch en avondeten, 5 dagen, ${peopleShort(n)}`,
    }
  }
  return {
    title: family ? `Weekmenu gezin, ${p.nights} dagen onder ${v.amount}: lunch en avondeten` : `Weekmenu ${p.nights} dagen voor ${n} onder ${v.amount}: lunch en avondeten`,
    h1: `weekmenu van ${p.nights} dagen voor ${n === 1 ? "1 persoon" : n} onder ${v.amount}`,
    lead: `De hele week, lunch en avondeten, voor ${who(n)}: ${word(v.dishes)} gerechten, ${v.servings} porties, één boodschappenlijst en een geschatte kassabon onder ${v.amount}.`,
    short: `Lunch en avondeten, ${p.nights} dagen, ${peopleShort(n)}`,
  }
}

// ── supermarket pages ───────────────────────────────────────────────────────
// A pool of opening lines about the shopper, never about the chain. Each
// edition deals them out from a different starting point, so a chain that
// exists in both countries (Albert Heijn, Jumbo, Lidl, Aldi, Spar) does not
// open with the same sentence twice.

const OPENINGS = [
  "Doe je je weekboodschappen bij {store}? Dan staat hier al vast wat je eet, nog voor je van huis vertrekt.",
  "Een week avondeten voor wie bij {store} winkelt, zodat de lijst klaar is voordat je de deur uitgaat.",
  "Voor wie zijn boodschappen bij {store} haalt: het avondeten van de week is al gekozen en past op één lijst.",
  "Is {store} je vaste supermarkt? Dit weekmenu neemt je de twee vervelendste klusjes uit handen: bedenken wat je kookt en opschrijven wat er nog ontbreekt.",
  "Het avondeten van de week voor wie naar {store} gaat, met alles wat je nodig hebt op één lijst.",
  "Een weekmenu voor de grote boodschappenronde bij {store}: de gerechten gekozen en de hoeveelheden al opgeteld.",
  "Winkel je bij {store}? Hier vind je een week avondeten en de volledige lijst, zodat je niets hoeft te verzinnen.",
  "Voor wie boodschappen doet bij {store}: het avondeten van de week ligt vast en de hoeveelheden zijn uitgerekend.",
  "Een weekmenu voor iedereen die voor de boodschappen naar {store} gaat: de gerechten, één lijst en niets te improviseren.",
  "Haal je je boodschappen bij {store}? Dit is het avondeten van de week, met de lijst gesorteerd per afdeling.",
  "Avondeten voor de hele week, voor wie bij {store} winkelt: de gerechten en wat je moet opschrijven.",
  "Voor de vaste klant van {store}: een week avondeten met een kant-en-klare lijst en een geschatte prijs.",
  "Ga je elke week naar {store}? Hier is een week avondeten en een korte lijst, zodat je niets vergeet.",
  "Een weekmenu voor wie bij {store} winkelt: het avondeten van de week geregeld en de lijst ingedeeld per afdeling.",
  "Deze week naar {store}? Dit kook je, en dit is de ene lijst waar alles op staat.",
  "Een week avondeten voor je boodschappen bij {store}, zo gekozen dat één keer boodschappen doen genoeg is.",
]
const OPENING_START: Partial<Record<Loc, number>> = { nl: 0, be: 7 }
// Chains people order from rather than walk into: the pool talks about leaving home.
const OPENING_BY_SLUG: Record<string, string> = {
  picnic: "Bestel je je boodschappen bij {store}? Dit is het avondeten van de week, met alles op één lijst en de hoeveelheden al opgeteld.",
  crisp: "Voor wie de boodschappen bij {store} bestelt: een week avondeten, één lijst en een geschatte prijs.",
}

// ── the contract ────────────────────────────────────────────────────────────

export const nl: PagesContent = {
  format: {
    weekRange,
    month,
    date: (iso) => {
      const [y, m, d] = iso.split("-").map(Number)
      return `${d} ${month(`${y}-${m}`)}`
    },
    list,
    dish: inSentence,
    ingredient: inSentence,
    pack: (pack, unit) => {
      if (unit === "g" && pack >= 1000) return `${dec(pack / 1000)} kg`
      if (unit === "ml" && pack >= 1000) return `${dec(pack / 1000)} l`
      if (unit === "stuk") return pack === 1 ? "per stuk" : `${pack} stuks`
      if (unit === "teen") return pack === 1 ? "1 teen" : `${pack} tenen`
      return `${pack} ${unit}`
    },
  },

  plan: {
    weekOf: "Week van {range}",
    weekLead: "Het weekmenu van {range}: vijf avondmaaltijden voor twee personen, met de geschatte kosten en de volledige boodschappenlijst.",
    ticketHead: "Geschatte kassabon",
    servingsLabel: "Alleen wat je opeet, per portie gerekend:",
    ticketRest: "Basisproducten apart geteld ({staples}).",
    how: "Zo berekenen we de kosten",
    scaleTitle: "Hetzelfde weekmenu voor meer of minder eters",
    scaleTicket: "geschatte kassabon",
    scaleServings: "{price} in porties",
    scaleNote:
      "Het grote bedrag is de geschatte kassabon. Die telt hele verpakkingen, en daarom betaal je in je eentje niet de helft van wat je met z'n tweeën betaalt. Daaronder staat wat alleen het eten kost dat je echt gebruikt, per portie gerekend.",
    factLinks: "Meer over Pick",
  },

  budget: {
    hubSlug: "goedkoop",
    slug: budgetSlug,
    text: budgetText,
    shortFixed: "{nights} avondmaaltijden voor {people} personen",
    page: {
      faqTill: "Is {budget} ook wat ik aan de kassa betaal?",
      faqTillA:
        "Het is een schatting, geen gegarandeerde prijs. Deze week kosten de porties van dit weekmenu samen {total} en komt de kassabon, in hele verpakkingen, op {ticket}. Allebei blijven ze onder {budget}. De basisproducten die het menu gebruikt (olie, zout, kruiden) zitten daar niet in: als je ze allemaal nieuw moet kopen, komt er {staples} bij. Wat je echt betaalt, hangt af van je winkel en van de week.",
      faqOne: "Waarom is koken voor één persoon duurder per portie?",
      faqOneA:
        "Door de verpakkingen. Een recept vraagt een beetje rijst en de winkel verkoopt een heel pak. Deze week kosten de porties van dit weekmenu {total}, maar de kassabon loopt op tot {ticket} omdat je hele verpakkingen koopt. Wat overblijft ({leftover}) staat in je keukenkast voor de week erna.",
      faqFamily: "Zijn dit porties voor volwassenen?",
      faqFamilyA:
        "Ja. De hoeveelheden zijn berekend op {people} volwassen porties per gerecht. In de app geef je aan met hoeveel jullie zijn en hoeveel jullie eten, en dan worden de hoeveelheden en de kosten opnieuw uitgerekend.",
      faqLunch: "Staan lunch en avondeten op dezelfde boodschappenlijst?",
      faqLunchA:
        "Ja. De {n} gerechten van de week staan op één lijst, met de hoeveelheden opgeteld. Zit er in twee gerechten ui, dan staat ui er één keer op, met het totaal.",
    },
    hub: {
      title: "Goedkoop weekmenu: {n} weekmenu's per budget",
      description:
        "Kant-en-klare goedkope weekmenu's van {min} tot {max}, voor {households} personen. Met gerechten, boodschappenlijst en geschatte kassabon van deze week.",
      h1: "goedkoop weekmenu",
      lead: "{n} goedkope weekmenu's die klaarstaan, van {min} tot {max} per week, voor {households} personen. Bij elk menu vind je de gerechten, de boodschappenlijst en een schatting van wat de boodschappen kosten.",
      tableTitle: "Alle goedkope weekmenu's van deze week",
      cols: { menu: "Weekmenu", what: "Wat erin zit", cap: "Budget", servings: "Kosten in porties", ticket: "Geschatte kassabon", per: "Per portie" },
      tableNote:
        "Bedragen voor de week van {range}, berekend met gangbare supermarktprijzen in {country}. Het zijn niet de prijzen van een bepaalde keten. De weekmenu's veranderen elke maandag, en een menu staat hier alleen als het binnen zijn budget past.",
      readTitle: "Zo lees je de twee bedragen",
      read: [
        "De kosten in porties zijn wat het eten op je bord waard is: de rijst die het recept gebruikt, niet het hele pak.",
        "De geschatte kassabon is wat de boodschappen kosten: de hoeveelheden van de hele week, opgeteld en naar boven afgerond op hele verpakkingen. Basisproducten (olie, zout, kruiden) tellen niet mee, want die koop je niet elke week.",
        "Bij deze weekmenu's geldt het budget voor allebei. Een menu staat hier alleen als die week zowel de porties als de kassabon eronder blijven.",
      ],
      pickTitle: "Welk weekmenu kies je?",
      pick: [
        "Wil je alleen het avondeten van maandag tot en met vrijdag geregeld hebben? Kijk dan naar de menu's met 5 avondmaaltijden. Die hebben het laagste budget.",
        "Kook je 's middags en 's avonds? Kijk dan naar de menu's met lunch en avondeten: alle gerechten van de week staan op één boodschappenlijst.",
        "Woon je alleen? Let dan op de kassabon en niet op de porties. Bij één persoon liggen die twee bedragen het verst uit elkaar.",
      ],
      faq: [
        {
          q: "Wat is deze week het goedkoopste weekmenu?",
          a: "Deze week heeft '{cheapName}' de laagste kassabon: geschat {cheapTicket} in hele verpakkingen. Per portie is '{perName}' het goedkoopst, met gemiddeld {perPrice}.",
        },
        {
          q: "Kan ik deze weekmenu's ook gebruiken als ik bij een andere supermarkt winkel?",
          a: "Ja. De recepten gebruiken gewone producten en de lijst is gegroepeerd per afdeling, dus je kunt er in elke winkel mee terecht. Wat verschilt, is de prijs: deze bedragen zijn schattingen op basis van gangbare prijzen in {country}, niet de prijzen van een keten.",
        },
        {
          q: "Kan ik een weekmenu krijgen voor een ander budget of een ander huishouden?",
          a: "Op de website liggen de weekmenu's vast. In de app van Pick stel je je weekbudget in, met hoeveel jullie zijn, je dieet en je allergieën, en dan stelt de app de week daarop samen. De app is betaald: {yearly} per jaar met een gratis proefperiode van 3 dagen voor nieuwe abonnees, of {weekly} per week zonder proefperiode.",
        },
      ],
    },
  },

  store: {
    opening: (s, index, loc) => {
      const line = OPENING_BY_SLUG[s.slug] ?? OPENINGS[(index + (OPENING_START[loc] ?? 0)) % OPENINGS.length]
      return line.replace("{store}", s.name)
    },
    introMenu: "Deze week op het menu: {dishes}.",
    introList:
      "Op de lijst staan {lines} producten, de basisproducten niet meegeteld. De langste rubriek is {aisle}, met {aisleCount}. De geschatte kassabon voor {people} is {ticket}, berekend met gangbare prijzen in {country} en niet met die van {store}.",
    faqPrices: "Zijn dit de prijzen van {store}?",
    faqPricesA:
      "Nee. Het zijn schattingen op basis van één tabel met gangbare supermarktprijzen in {country}, dezelfde tabel voor elke keten. Pick zoekt geen prijzen op bij {store} en is niet verbonden aan {store}. De kassabon van deze week ({ticket} voor {people}) is een richtbedrag, niet wat je aan de kassa betaalt.",
    faqShop: "Kan ik dit weekmenu koken met boodschappen van {store} alleen?",
    faqShopA:
      "Hoogstwaarschijnlijk wel. Het weekmenu gebruikt gewone producten, zoals {ingredients}, en de lijst is gegroepeerd per afdeling, zodat die bij elke winkelindeling past. We controleren het assortiment van geen enkele keten, dus het kan dat een product in een andere verpakking zit of dat je het door iets vergelijkbaars moet vervangen.",
    faqPeople: "Wat kost dit weekmenu voor 1, 2 of 4 personen?",
    faqPeopleA:
      "Met de gerechten van deze week is de geschatte kassabon {t1} voor één persoon, {t2} voor twee en {t4} voor vier. Dat is niet gewoon maal twee, omdat je hele verpakkingen koopt. In porties, dus alleen het eten dat je echt gebruikt, is het {s1}, {s2} en {s4}.",
  },

  facts: {
    slugs: { pricing: "prijzen", cost: "zo-berekenen-we-de-kosten", about: "wat-is-pick" },
    nav: { about: "Wat is Pick", pricing: "Prijzen", cost: "Zo berekenen we de kosten" },
    ct: { pricing: "prijzen", cost: "kosten", about: "wat-is-pick" },
    moreTitle: "Lees verder",

    pricing: {
      title: "Wat kost Pick in {country}? {yearly} per jaar of {weekly} per week",
      description:
        "Pick kost {yearly} per jaar met 3 dagen gratis proefperiode voor nieuwe abonnees, of {weekly} per week zonder proefperiode. Wat je krijgt en hoe je opzegt.",
      eyebrow: "Prijzen in {country}",
      h1: "wat kost pick",
      lead: "Pick is een betaalde app voor iPhone. In {country} kost de app {yearly} per jaar, met een gratis proefperiode van 3 dagen als het je eerste abonnement is, of {weekly} per week zonder proefperiode. Een gratis versie is er niet.",
      updated: "Prijzen zoals ze op {date} in de App Store stonden. Toont de App Store je een andere prijs, dan geldt de prijs van de App Store.",
      plansTitle: "De twee abonnementen",
      cols: { plan: "Abonnement", price: "Prijs", trial: "Gratis proefperiode", equals: "Waar dat op neerkomt" },
      yearly: { name: "Per jaar", price: "{yearly} per jaar", trial: "3 dagen, alleen voor nieuwe abonnees", equals: "Ongeveer {perWeek} per week" },
      weekly: { name: "Per week", price: "{weekly} per week", trial: "Geen", equals: "{perYear} als je het 52 weken aanhoudt" },
      plansNote: "Met beide abonnementen krijg je hetzelfde. Alleen de betaalperiode en de proefperiode verschillen. Er is geen maandabonnement en geen eenmalige aankoop.",
      blocks: [
        {
          h2: "Zo werkt de proefperiode van 3 dagen",
          ol: [
            "Vandaag: je start de proefperiode van het jaarabonnement. Je krijgt je weekmenu, je boodschappenlijst en het hele receptenboek.",
            "Dag 2: als je meldingen hebt toegestaan, laat Pick je weten dat je proefperiode bijna afloopt.",
            "Dag 3: het abonnement gaat in en Apple rekent {yearly} af. Zeg je op tijd op, dan betaal je niets.",
          ],
          p: [
            "De proefperiode is er voor wie voor het eerst een abonnement op Pick neemt. Wil je niet dat die overgaat in een abonnement, zeg dan minstens 24 uur voor het einde op. Het weekabonnement heeft geen proefperiode: dat wordt afgerekend zodra je het afsluit.",
          ],
        },
        {
          h2: "Betalen en opzeggen",
          p: [
            "Het abonnement wordt afgerekend en beheerd door Apple. De betaling loopt via je Apple-account en het abonnement wordt aan het einde van elke periode automatisch verlengd, tot je het opzegt.",
            "Opzeggen doe je zo: Instellingen op je iPhone, je naam, Abonnementen, Pick, Zeg abonnement op. Doe dat minstens 24 uur voor de verlengingsdatum. De app verwijderen zegt het abonnement niet op. Na het opzeggen houd je toegang tot het einde van de periode waarvoor je al betaald hebt.",
            "Ook terugbetalingen lopen via Apple, op reportaproblem.apple.com. Pick kan een betaling in de App Store niet zelf terugstorten.",
          ],
        },
        {
          h2: "Wat je krijgt",
          ul: [
            "Het weekmenu: lunch, of lunch en avondeten, voor de dagen waarop je kookt.",
            "Een menu op maat van je weekbudget, de grootte van je huishouden en hoeveel jullie eten.",
            "Dieetfilters (vegetarisch, vegan, pescotarisch) en filters voor acht allergenen. Het allergiefilter is een hulpmiddel: controleer altijd het etiket.",
            "Het hele receptenboek voor {country}: {n} recepten met elke stap, de bereidingstijd, de geschatte kosten en de voedingswaarden per portie.",
            "Elk gerecht wissel je met één tik, je zet vast wat je wilt houden en je geeft aan wat niets voor jou is.",
            "Eén boodschappenlijst: hoeveelheden opgeteld, hele verpakkingen, gegroepeerd per afdeling, met geschatte kosten.",
            "Geen account en geen registratie. Het weekmenu en de recepten werken offline.",
          ],
        },
        {
          h2: "Wat je niet krijgt",
          ul: [
            "Er is geen gratis versie. Zonder proefperiode of lopend abonnement kun je de app niet gebruiken.",
            "Pick is er alleen voor iPhone, met iOS 17 of nieuwer. Er is geen versie voor Android.",
            "De app plaatst geen bestelling bij een supermarkt en stuurt de lijst niet door naar een webwinkel.",
            "De app rekent niet met de prijzen van een bepaalde keten: de kosten zijn schattingen.",
            "Er is geen kookmodus met timers, geen koelkastscanner en je kunt geen eigen recepten importeren.",
            "Het abonnement kun je niet delen via 'Delen met gezin' van Apple.",
          ],
        },
      ],
      faqTitle: "Vragen over de prijs",
      faq: [
        { q: "Is Pick gratis?", a: "Nee. Pick werkt met een abonnement: {yearly} per jaar met een gratis proefperiode van 3 dagen voor nieuwe abonnees, of {weekly} per week zonder proefperiode. Een gratis versie is er niet." },
        { q: "Betaal ik iets als ik de app download?", a: "Nee. Pick downloaden uit de App Store kost niets, maar om de app te gebruiken start je de gratis proefperiode van 3 dagen van het jaarabonnement of neem je een abonnement." },
        { q: "Wat kost Pick per maand?", a: "Er is geen maandabonnement. Het jaarabonnement kost {yearly}, wat neerkomt op ongeveer {perMonth} per maand. Het andere abonnement loopt per week: {weekly} elke week." },
        { q: "Hoe zeg ik de proefperiode of het abonnement op?", a: "Op je iPhone: Instellingen, je naam, Abonnementen, Pick, Zeg abonnement op. Doe dat minstens 24 uur voor het einde van de proefperiode of van de periode, anders wordt het verlengd. De app verwijderen zegt het abonnement niet op." },
        { q: "Kan ik mijn geld terugkrijgen?", a: "Terugbetalingen van aankopen in de App Store worden door Apple afgehandeld. Je vraagt er een aan op reportaproblem.apple.com." },
        { q: "Is de prijs in andere landen hetzelfde?", a: "Niet altijd. In {country} is het {yearly} per jaar en {weekly} per week. Andere landen hebben een prijs in hun eigen munt. De prijs die geldt, is de prijs die de App Store je toont." },
        { q: "Welk abonnement is het voordeligst?", a: "Dat hangt af van hoelang je Pick gebruikt. Het jaarabonnement komt neer op ongeveer {perWeek} per week en is het enige met een proefperiode. Het weekabonnement kost {weekly} per week en is handig als je Pick kort wilt gebruiken zonder voor een jaar te betalen." },
      ],
    },

    cost: {
      title: "Zo berekent Pick wat een weekmenu kost",
      description:
        "Waar de bedragen van Pick vandaan komen: een eigen tabel met gangbare prijzen in {country}, hoeveelheden opgeteld, hele verpakkingen, basisproducten apart.",
      eyebrow: "Methode",
      h1: "zo berekenen we de kosten",
      lead: "Elke prijs die je in Pick ziet, is een schatting. Op deze pagina lees je waar die vandaan komt, wat erin zit, wat er niet in zit en waarom je kassabon er nooit precies mee overeenkomt.",
      updated: "Prijstabel voor het laatst herzien in {revised}. Pagina bijgewerkt op {date}.",
      shortTitle: "De korte versie",
      short: [
        "Pick gebruikt niet de actuele prijzen van een supermarkt. De app rekent met een eigen tabel met gangbare prijzen in {country}, met de hand samengesteld, met {products} producten en de verpakking waarin elk product verkocht wordt.",
        "Elk recept heeft een geschatte prijs per portie.",
        "De boodschappenlijst telt de hoeveelheden van de hele week op, rondt ze naar boven af op hele verpakkingen en zet bij elke verpakking een prijs. Dat is de geschatte kassabon.",
        "Basisproducten (olie, zout, kruiden) staan wel op de lijst, maar niet in het totaal.",
        "Of je de ene of de andere supermarkt kiest, verandert geen enkel bedrag.",
        "De huidige tabel is van {revised}. Die wordt niet automatisch bijgewerkt.",
      ],
      twoTitle: "Twee verschillende bedragen: wat je eet en wat je betaalt",
      two: [
        "De prijs per portie is wat de hoeveelheden in één portie van een gerecht waard zijn. Die schatting wordt per recept gemaakt, op het moment dat het recept geschreven wordt. Het receptenboek voor {country} telt {n} recepten, van {min} tot {max} per portie, met een gemiddelde van {avg}.",
        "De geschatte kassabon is wat de boodschappen kosten. Een recept vraagt een beetje rijst, maar de winkel verkoopt een heel pak. De kassabon telt het pak.",
        "De twee bedragen worden apart berekend en ze komen niet overeen. Dat hoeft ook niet. Voor één persoon ligt de kassabon meestal flink boven de kosten in porties, omdat er van elke verpakking veel overblijft. Hoe meer mensen er mee-eten, hoe beter elke verpakking opgaat en hoe dichter de twee bedragen bij elkaar komen.",
      ],
      exampleTitle: "Een voorbeeld met het weekmenu van deze week",
      example: "Het weekmenu van {range} bestaat uit {count} avondmaaltijden: {dishes}. Dit zijn de twee bedragen, afhankelijk van het aantal personen waarvoor je kookt.",
      exampleCols: { people: "Personen", servings: "Kosten in porties", ticket: "Geschatte kassabon", staples: "Basisproducten apart", leftover: "Blijft in huis" },
      exampleNote:
        "'Blijft in huis' is de waarde van wat er overblijft in de verpakkingen die je gekocht hebt. 'Basisproducten apart' is wat het zou kosten om alle basisproducten die het menu gebruikt nieuw te kopen. Alle gerechten en de lijst staan in",
      stepsTitle: "Zo wordt de kassabon berekend, stap voor stap",
      steps: [
        "De hoeveelheden van elk ingrediënt worden opgeteld over alle gerechten van de week en vermenigvuldigd met het aantal personen. Zit er in drie recepten knoflook, dan staat knoflook er één keer op.",
        "Elke hoeveelheid wordt omgerekend naar de eenheid waarin het product verkocht wordt. Een eetlepel rijst telt bijvoorbeeld mee in grammen.",
        "Dat wordt gedeeld door de inhoud van de verpakking en altijd naar boven afgerond. Een half blik kikkererwten is nergens te koop.",
        "Het aantal verpakkingen wordt vermenigvuldigd met de gangbare prijs van één verpakking.",
        "Producten die als basisproduct zijn aangeduid, worden apart opgeteld en blijven buiten het totaal.",
      ],
      tableTitle: "Zo ziet de prijstabel eruit",
      table: "De tabel heeft één rij per product: de afdeling, of het een basisproduct is, de inhoud van de verpakking en de gangbare prijs van die verpakking. Een paar rijen, precies zoals ze erin staan:",
      tableCols: { product: "Product", pack: "Verpakking", price: "Gangbare prijs" },
      tableSample: {
        nl: ["Kipfilet", "Eieren", "Rundergehakt", "Ui", "Basmatirijst", "Tomatenblokjes"],
        be: ["Kipfilet", "Eieren", "Rundsgehakt", "Witloof", "Vastkokende aardappelen", "Passata"],
      },
      stapleSample: {
        nl: ["Olijfolie", "Zonnebloemolie", "Suiker", "Mosterd", "Sojasaus", "Ketjap manis", "Sambal oelek", "Paprikapoeder", "Kerriepoeder", "Nootmuskaat"],
        be: ["Olijfolie", "Zonnebloemolie", "Zout", "Zwarte peper", "Kristalsuiker", "Bloem", "Fijne mosterd", "Paprikapoeder", "Kerriepoeder", "Nootmuskaat"],
      },
      staplesTitle: "Wat telt als basisproduct?",
      staplesBody:
        "{staples} van de {products} producten zijn aangeduid als basisproduct: dingen die je af en toe koopt en waar je weken mee doet. Onder meer: {names}. Ze staan op de lijst zodat er niets ontbreekt, maar buiten het totaal, want anders zouden de boodschappen van elke week duurder lijken door dingen die je niet gaat kopen.",
      notTitle: "Wat deze schatting niet is",
      not: [
        "Het zijn niet de prijzen van {store1}, {store2}, {store3} of een andere keten. De tabel is dezelfde, welke supermarkt je ook kiest.",
        "Het is geen actuele prijs. Aanbiedingen, merken, andere verpakkingen en verschillen tussen steden zitten er niet in.",
        "De schatting weet niet wat je al in huis hebt. Heb je nog rijst van vorige week, dan valt je kassabon lager uit.",
        "Het is geen belofte dat je bespaart. Pick garandeert niet dat je een bepaald bedrag uitgeeft.",
      ],
      errorTitle: "Hoe ver kan het ernaast zitten?",
      error: [
        "We hebben de afwijking zelf niet gemeten, dus noemen we geen percentage. De tabel moet het totaal in de juiste orde van grootte brengen, niet tot op de cent kloppen.",
        "Gebruik de schatting om weekmenu's met elkaar te vergelijken en om te weten of een week dichter bij {lo} of bij {hi} uitkomt. Wil je precies weten wat je betaalt, dan telt alleen de kassabon van je eigen winkel.",
      ],
      webTitle: "Bij de weekmenu's op deze website",
      web: [
        "Elk weekmenu op de website toont de geschatte kassabon in hele verpakkingen en daaronder het totaal in porties.",
        "Bij de weekmenu's met een budget geldt dat budget voor beide bedragen. Past een menu een week niet binnen zijn budget, dan staat het er die week niet.",
        "De pagina's per supermarkt gebruiken dezelfde tabel als alle andere pagina's. De naam van de keten verandert geen enkele prijs.",
      ],
      faqTitle: "Vragen over de kosten",
      faq: [
        { q: "Gebruikt Pick de echte prijzen van {store1}, {store2} of {store3}?", a: "Nee. Pick gebruikt een eigen tabel met gangbare supermarktprijzen in {country}, met {products} producten, voor het laatst herzien in {revised}. De app zoekt geen prijzen op bij een keten en is aan geen enkele keten verbonden." },
        { q: "Waarom komt mijn kassabon niet overeen met het bedrag van Pick?", a: "Omdat het een schatting is. De prijzen in je winkel, aanbiedingen, merken en verpakkingen verschillen, en Pick weet niet wat je al in huis hebt. Je weet er ongeveer mee wat de boodschappen gaan kosten, niet het precieze bedrag." },
        { q: "Zitten olie en zout in de kosten van de week?", a: "Nee. Basisproducten zoals olie, zout en kruiden staan op de boodschappenlijst, maar worden apart opgeteld. {staples} producten zijn aangeduid als basisproduct." },
        { q: "Waarom is de kassabon voor één persoon niet de helft van die voor twee?", a: "Omdat je hele verpakkingen koopt. Voor het weekmenu van deze week is de geschatte kassabon {t1} voor één persoon en {t2} voor twee, terwijl de kosten in porties wel verdubbelen: {s1} en {s2}." },
        { q: "Hoe vaak worden de prijzen bijgewerkt?", a: "De tabel wordt met de hand herzien en heeft een datum. De huidige versie is van {revised}. De prijzen worden niet live bijgewerkt." },
        { q: "Veranderen de kosten als ik in de app een andere supermarkt kies?", a: "Nee. De supermarkt die je kiest, verandert de prijzen niet. Voor elke keten geldt dezelfde tabel met gangbare prijzen." },
      ],
    },

    about: {
      title: "Wat is Pick? Wat de app doet en wat niet",
      description:
        "Pick is een iPhone-app die je lunch en avondeten voor de week plant rond je budget en de boodschappenlijst maakt, met geschatte kosten. Alle feiten.",
      eyebrow: "De app in het kort",
      h1: "wat is pick",
      lead: "Pick is een iPhone-app die je lunch en avondeten voor de week plant rond je budget en één boodschappenlijst maakt met geschatte kosten. Hier staan alle feiten op een rij: wat de app doet en wat niet.",
      updated: "Bijgewerkt op {date}.",
      factsTitle: "De basis",
      facts: [
        ["Naam", "Pick"],
        ["Wat het is", "Een weekplanner voor je maaltijden, met boodschappenlijst"],
        ["Platform", "iPhone, met iOS 17 of nieuwer. Er is geen versie voor Android"],
        ["Prijs in {country}", "{yearly} per jaar met een gratis proefperiode van 3 dagen voor nieuwe abonnees, of {weekly} per week zonder proefperiode. Een gratis versie is er niet"],
        ["Landen", "Nederland, België, Duitsland, Spanje, Italië, het Verenigd Koninkrijk, de Verenigde Staten en Australië"],
        ["Recepten in {country}", "{n} recepten in het receptenboek dat voor {country} geschreven is, met eigen maten"],
        ["Supermarkten", "{stores} ketens om uit te kiezen in de app. De keuze verandert de geschatte prijzen niet"],
        ["Account", "Niet nodig. Je registreert je nergens; het weekmenu wordt op je iPhone bewaard"],
        ["Offline", "Het weekmenu en de recepten werken zonder verbinding"],
        ["Bedrijf", "TREMPIDO SL, Barcelona, Spanje"],
        ["Contact", "{email}"],
      ],
      blocks: [
        {
          h2: "Wat de app doet",
          ul: [
            "Plant lunch, of lunch en avondeten, voor de dagen van de week waarop je kookt.",
            "Stelt de week zo samen dat die binnen het weekbudget past dat je zelf instelt.",
            "Houdt rekening met de grootte van je huishouden en hoeveel jullie eten, je dieet (vegetarisch, vegan of pescotarisch), acht allergenen, het vlees en de vis die je lekker vindt en de keukenapparaten die je hebt.",
            "Vermijdt dat hetzelfde hoofdingrediënt twee keer in een week terugkomt en wisselt de soorten gerechten af.",
            "Laat je elk gerecht met één tik wisselen, gerechten vastzetten en aangeven wat 'niets voor mij' is.",
            "Maakt één boodschappenlijst: ingrediënten opgeteld, hele verpakkingen, gegroepeerd per afdeling, met geschatte kosten.",
            "Toont bij elk recept de bereidingstijd, de geschatte kosten en de voedingswaarden per portie.",
          ],
        },
        {
          h2: "Wat de app niet doet",
          ul: [
            "Plaatst geen bestelling bij een supermarkt en stuurt geen mandje door naar een webwinkel.",
            "Gebruikt de prijzen van geen enkele keten. De kosten zijn schattingen op basis van gangbare prijzen in {country}.",
            "Heeft geen kookmodus met timers.",
            "Scant je koelkast niet en importeert geen eigen recepten.",
            "Plant geen restjes in en heeft geen gedeelde lijsten die live meelopen.",
            "Heeft geen keto- of koolhydraatarme programma's.",
            "Heeft geen versie voor Android, en het abonnement kun je niet delen via 'Delen met gezin'.",
            "Heeft geen gratis versie.",
          ],
        },
      ],
      compareTitle: "Wat staat op de website en wat zit in de app?",
      compareCols: { what: "Wat", web: "Op deze website", app: "In de app" },
      compare: [
        ["Weekmenu's", "{plans} kant-en-klare voorbeeldmenu's die elke maandag veranderen", "Je eigen weekmenu, op maat van je budget, je dieet en je huishouden"],
        ["Recepten", "Een voorproefje van {sample} recepten, met de ingrediënten en de eerste stap", "Alle {n} recepten, met elke stap"],
        ["Boodschappenlijst", "De lijst van het voorbeeldmenu, per afdeling", "De lijst van jouw weekmenu, in hele verpakkingen, met een prijs per product"],
        ["Gerechten wisselen", "Nee. De weekmenu's liggen vast", "Ja, met één tik"],
        ["Geschatte kosten", "Ja, van elk weekmenu en elk recept", "Ja, van jouw week, naast je budget gelegd"],
        ["Diëten en allergieën", "Voorbeeldmenu's: vegetarisch, vegan en pescotarisch", "Dieetfilters en filters voor acht allergenen op het hele receptenboek"],
        ["Offline", "Nee", "Ja, het weekmenu en de recepten"],
        ["Prijs", "Vrij te lezen, zonder betalen en zonder registratie", "Abonnement: {yearly} per jaar of {weekly} per week"],
      ],
      forTitle: "Voor wie is Pick?",
      forYes: [
        "Voor wie de week geregeld wil hebben en wil weten wat die kost.",
        "Voor wie zelf naar de winkel gaat, naar de vaste supermarkt, met een lijst die per afdeling is gesorteerd.",
        "Voor wie niet nog een account wil aanmaken.",
      ],
      forNoTitle: "Voor wie is Pick niet?",
      forNo: [
        "Voor wie Android nodig heeft.",
        "Voor wie wil dat de lijst vanzelf een online bestelling wordt.",
        "Voor wie met eigen recepten wil plannen.",
      ],
      faqTitle: "Veelgestelde vragen",
      faq: [
        { q: "Wat is Pick?", a: "Pick is een iPhone-app die je lunch en avondeten voor de week plant rond je budget, je dieet en je huishouden, en één boodschappenlijst maakt met geschatte kosten. De app wordt uitgegeven door TREMPIDO SL uit Barcelona." },
        { q: "Is Pick gratis?", a: "Nee. Pick werkt met een abonnement: {yearly} per jaar met een gratis proefperiode van 3 dagen voor nieuwe abonnees, of {weekly} per week zonder proefperiode." },
        { q: "Werkt Pick op Android?", a: "Nee. Pick is er alleen voor iPhone, met iOS 17 of nieuwer." },
        { q: "Doet Pick de boodschappen voor mij?", a: "Nee. Pick maakt de boodschappenlijst en schat wat die kost. De boodschappen doe je zelf, waar je maar wilt." },
        { q: "Zijn de recepten van Pick geschreven voor {country}?", a: "Het receptenboek voor {country} telt {n} recepten die ervoor geschreven zijn, met eigen maten en ingrediënten. Elk land waar Pick beschikbaar is, heeft zijn eigen receptenboek." },
        { q: "Zijn de foto's van de gerechten echt?", a: "Nee. De foto's van de gerechten zijn met AI gemaakt, om te tonen hoe elk recept eruitziet." },
      ],
    },
  },

  notFound: {
    title: "Deze pagina bestaat niet",
    lead: "Misschien zit er een tikfout in de link, of staat dat recept alleen in de app. Vanaf hier kom je bij al het andere.",
  },
}
