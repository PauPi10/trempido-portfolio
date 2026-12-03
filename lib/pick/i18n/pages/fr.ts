// Textes français des pages « en plus » (contrat dans ./types.ts) : l'échelle
// des menus par budget et son index, les textes propres à chaque supermarché,
// la semaine datée, le ticket et les trois pages de faits (prix, méthode de
// calcul, fiche de l'app). Le français sert l'édition belge francophone
// (/be-fr) : tutoiement, « midi » et « soir » (jamais « dîner » ni
// « déjeuner », qui ne désignent pas le même repas en Belgique et en France).
//
// Aucun montant, aucune devise, aucun nombre de recettes et aucun nom de pays
// dans les textes : ils arrivent par les {placeholders} ou par les arguments.
// Le pays arrive nu (« Belgique ») : on écrit « en {country} », « pour la
// {country} ». Espaces insécables avant ? : ! ; et à l'intérieur des « ».
//
// Les slugs ne changent plus une fois l'édition en ligne.
//
// Pas de données de recettes ici : le pied de page importe ce module.

import type { BudgetShape, BudgetText, BudgetVars, PagesContent } from "./types"

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
const day = (n: number) => (n === 1 ? "1er" : String(n))

/** « 30 novembre au 6 décembre 2026 » : du lundi au dimanche de la semaine de `d`. Se lit après « du ». */
function weekRange(d = new Date()) {
  const mon = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  mon.setUTCDate(mon.getUTCDate() - ((mon.getUTCDay() + 6) % 7))
  const sun = new Date(mon)
  sun.setUTCDate(mon.getUTCDate() + 6)
  const m1 = MONTHS[mon.getUTCMonth()], m2 = MONTHS[sun.getUTCMonth()]
  const y1 = mon.getUTCFullYear(), y2 = sun.getUTCFullYear()
  const d1 = day(mon.getUTCDate())
  const from = y1 !== y2 ? `${d1} ${m1} ${y1}` : m1 !== m2 ? `${d1} ${m1}` : d1
  return `${from} au ${day(sun.getUTCDate())} ${m2} ${y2}`
}

const month = (ym: string) => {
  const [y, m] = ym.split("-").map(Number)
  return `${MONTHS[m - 1]} ${y}`
}

const list = (items: string[], or = false) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${or ? "ou" : "et"} ${items[items.length - 1]}`

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
const num = (n: number) => String(n).replace(".", ",")

// ── l'échelle des budgets ───────────────────────────────────────────────────
// Un jeu de textes par type de semaine (le soir seulement ou midi et soir, 5
// ou 7 jours), écrit pour que le ménage et le montant viennent s'y glisser.

const WORDS: Record<number, string> = { 1: "un", 2: "deux", 3: "trois", 4: "quatre", 5: "cinq", 6: "six", 7: "sept", 10: "dix", 14: "quatorze" }
const word = (n: number) => WORDS[n] ?? String(n)
/** « une personne », « deux personnes », « une famille de quatre » */
const who = (n: number) => (n === 1 ? "une personne" : n === 4 ? "une famille de quatre" : `${word(n)} personnes`)
const peopleShort = (n: number) => (n === 1 ? "1 personne" : `${n} personnes`)

function budgetSlug(p: BudgetShape) {
  const kind = p.both ? (p.nights === 7 ? "7-jours" : "midi-et-soir") : p.nights === 7 ? "7-soirs" : "pas-cher"
  const tail = p.people === 1 ? "-une-personne" : p.people === 2 ? "" : `-${p.people}-personnes`
  return `${kind}-${p.budget}-euros${tail}`
}

function budgetText(p: BudgetShape, v: BudgetVars): BudgetText {
  const w = who(p.people)
  const family = p.people >= 4
  // « 40 € » ne doit pas se couper entre le nombre et le symbole.
  const a = v.amount.replace(/ /g, "\u00a0")
  const per = v.perServing.replace(/ /g, "\u00a0")
  if (!p.both && p.nights === 5) {
    if (p.people === 1) {
      return {
        title: `Menu de la semaine pour 1 personne à moins de ${a}`,
        h1: `menu de la semaine pour une personne à moins de ${a}`,
        lead: `Cinq repas du soir en solo, avec un ticket estimé sous ${a}. Les paquets sont prévus pour plusieurs : ce menu est choisi pour bien les utiliser.`,
        short: "5 repas du soir pour 1 personne",
      }
    }
    return {
      title: family ? `Menu semaine pas cher pour famille de ${p.people} : moins de ${a}` : `Menu de la semaine pour ${p.people} à moins de ${a}`,
      h1: family ? `menu de la semaine pour ${p.people} personnes à moins de ${a}` : `menu de la semaine pour ${word(p.people)} à moins de ${a}`,
      lead: `Cinq repas du soir pour ${w}, avec un plafond de ${a}. Ça fait ${v.servings} portions, donc la moyenne doit rester sous ${per} par portion.`,
      short: `5 repas du soir pour ${peopleShort(p.people)}`,
    }
  }
  if (!p.both) {
    return {
      title: family ? `Menu semaine famille : ${p.nights} repas du soir, moins de ${a}` : `Menu semaine pour ${p.people} : ${p.nights} repas du soir, moins de ${a}`,
      h1: family ? `${word(p.nights)} repas du soir pour ${p.people} personnes à moins de ${a}` : `${word(p.nights)} repas du soir pour ${word(p.people)} à moins de ${a}`,
      lead: `Un plat différent chaque soir, du lundi au dimanche, pour ${w}. Les courses estimées restent sous ${a}.`,
      short: `${p.nights} repas du soir pour ${peopleShort(p.people)}`,
    }
  }
  if (p.nights === 5) {
    return {
      title: `Menu midi et soir pour ${peopleShort(p.people)} à moins de ${a}`,
      h1: family ? `midi et soir pour ${p.people} personnes à moins de ${a}` : `midi et soir pour ${w} à moins de ${a}`,
      lead: `Du lundi au vendredi, le midi et le soir, pour ${w} : ${word(v.dishes)} plats, une seule liste de courses et un ticket estimé sous ${a}.`,
      short: `Midi et soir, 5 jours, ${peopleShort(p.people)}`,
    }
  }
  return {
    title: family ? `Menu ${p.nights} jours pour famille de ${p.people} à moins de ${a}` : `Menu ${p.nights} jours pour ${p.people}, midi et soir, moins de ${a}`,
    h1: family ? `menu de ${p.nights} jours pour ${p.people} personnes à moins de ${a}` : `menu de ${p.nights} jours pour ${word(p.people)} à moins de ${a}`,
    lead: `Toute la semaine, midi et soir, pour ${w} : ${word(v.dishes)} plats, ${v.servings} portions, une seule liste de courses et un ticket estimé sous ${a}.`,
    short: `Midi et soir, ${p.nights} jours, ${peopleShort(p.people)}`,
  }
}

// ── pages par supermarché ───────────────────────────────────────────────────
// Une phrase d'ouverture par enseigne, qui parle de la personne qui fait ses
// courses et jamais de l'enseigne : rien ici n'affirme quoi que ce soit sur
// un supermarché. La suite de chaque intro vient du menu de la page.

const STORE_OPENING: Record<string, string> = {
  delhaize: "Si tu fais tes courses de la semaine chez Delhaize, voici tes repas du soir décidés avant même de prendre un caddie.",
  colruyt: "Un menu pour entrer chez Colruyt avec la liste déjà faite, au lieu de décider du repas du soir au milieu des rayons.",
  carrefour: "Cinq repas du soir pour deux, pensés pour celles et ceux qui vont chez Carrefour et veulent régler la semaine en un seul passage.",
  aldi: "Pour qui fait ses courses chez Aldi : les repas du lundi au vendredi déjà choisis, et une liste qu'on parcourt d'une traite.",
  lidl: "Si ton magasin habituel est Lidl, ce menu fait à ta place les deux choses les plus pénibles : décider quoi manger et noter ce qui manque.",
  "albert-heijn": "Les repas du soir de la semaine pour qui fait ses courses chez Albert Heijn, avec tout ce qu'il faut sur une seule liste.",
  okay: "Un menu pour les courses de la semaine chez OKay : cinq repas du soir pour deux et les quantités déjà additionnées.",
  intermarche: "Si tu vas chez Intermarché, voici cinq repas du soir pour deux et la liste complète, pour ne pas tourner en rond dans le magasin.",
  spar: "Pour qui passe chez Spar faire ses courses : les repas du lundi au vendredi sont décidés, avec les quantités pour deux.",
  jumbo: "Un menu de la semaine pour qui remplit son caddie chez Jumbo : cinq repas du soir, une liste, rien à improviser.",
  cora: "Si tu fais tes grosses courses chez Cora, voici cinq repas du soir pour deux, avec une liste à suivre rayon par rayon.",
  match: "Les repas du soir de la semaine pour qui fait ses courses chez Match : cinq plats pour deux et tout ce qu'il faut noter.",
  alvo: "Pour qui va chez Alvo : un menu de cinq repas du soir, la liste de courses déjà faite et un coût estimé.",
  "louis-delhaize": "Si tu fais tes courses chez Louis Delhaize, voici cinq repas du soir pour deux et une liste courte pour ne rien oublier.",
}

// ── le contrat ──────────────────────────────────────────────────────────────

export const fr: PagesContent = {
  format: {
    weekRange,
    month,
    date: (iso) => {
      const [y, m, d] = iso.split("-").map(Number)
      return `${day(d)} ${month(`${y}-${m}`)}`
    },
    list,
    dish: lowerFirst,
    ingredient: lowerFirst,
    pack: (pack, unit) => {
      if (unit === "g" && pack >= 1000) return `${num(pack / 1000)} kg`
      if (unit === "ml" && pack >= 1000) return `${num(pack / 1000)} l`
      if (unit === "pièce") return pack === 1 ? "1 pièce" : `${pack} pièces`
      if (unit === "gousse") return pack === 1 ? "1 gousse" : `${pack} gousses`
      return `${pack} ${unit}`
    },
  },

  plan: {
    weekOf: "Semaine du {range}",
    weekLead: "Menu de la semaine du {range} : cinq repas du soir pour deux, avec le coût estimé et la liste de courses.",
    ticketHead: "Ticket estimé",
    servingsLabel: "Rien que ce qui finit dans l'assiette :",
    ticketRest: "Basiques du placard comptés à part ({staples}).",
    how: "Comment on calcule le coût",
    scaleTitle: "Le même menu selon le nombre de personnes",
    scaleTicket: "ticket estimé",
    scaleServings: "{price} dans l'assiette",
    scaleNote:
      "En grand, le ticket estimé : il compte des paquets entiers, c'est pour ça qu'une personne seule ne paie pas la moitié de ce que paient deux. En dessous, ce que coûte uniquement la nourriture qui finit dans l'assiette.",
    factLinks: "En savoir plus sur Pick",
  },

  budget: {
    hubSlug: "pas-cher",
    slug: budgetSlug,
    text: budgetText,
    shortFixed: "{nights} repas du soir pour {people} personnes",
    page: {
      faqTill: "Est-ce que je vais vraiment payer {budget} à la caisse ?",
      faqTillA:
        "C'est une estimation, pas un prix garanti. Cette semaine, les portions de ce menu reviennent à {total} et le ticket, en paquets entiers, à {ticket}. Les deux montants restent sous {budget}. Les basiques du placard utilisés par le menu (huile, sel, épices) ne sont pas dans ce total : les racheter tous d'un coup ajouterait {staples}. Ce que tu paies dépend de ton magasin et de la semaine.",
      faqOne: "Pourquoi cuisiner pour une personne coûte-t-il plus cher à la portion ?",
      faqOneA:
        "À cause des paquets. La recette demande un peu de riz et le magasin le vend au kilo. Cette semaine, les portions de ce menu coûtent {total}, mais le ticket monte à {ticket} parce qu'on achète des paquets entiers. Ce qui reste ({leftover}) attend dans ton placard pour la semaine suivante.",
      faqFamily: "Ce sont des portions d'adulte ?",
      faqFamilyA:
        "Oui. Les quantités sont calculées pour {people} portions d'adulte par plat. Dans l'app, tu indiques combien vous êtes et si vous mangez peu ou beaucoup : les quantités et le coût sont recalculés.",
      faqLunch: "Le midi et le soir partagent-ils la même liste de courses ?",
      faqLunchA:
        "Oui. Les {n} plats de la semaine vont sur une seule liste, avec les quantités additionnées. Si deux plats demandent de l'oignon, l'oignon n'apparaît qu'une fois, avec le total.",
    },
    hub: {
      title: "Menu de la semaine pas cher : {n} menus par budget",
      description:
        "Des menus de la semaine pas chers, tout faits, de {min} à {max}, pour {households} personnes, avec les plats, la liste de courses et le ticket estimé.",
      h1: "menu de la semaine pas cher",
      lead: "{n} menus pas chers, prêts à cuisiner, de {min} à {max} par semaine, pour {households} personnes. Chacun avec ses plats, sa liste de courses et une estimation de ce que coûte le caddie.",
      tableTitle: "Tous les menus pas chers de cette semaine",
      cols: { menu: "Menu", what: "Ce qu'il couvre", cap: "Plafond", servings: "Coût des portions", ticket: "Ticket estimé", per: "Par portion" },
      tableNote:
        "Chiffres de la semaine du {range}, calculés avec des prix habituels de supermarché en {country}. Ce ne sont pas les prix d'une enseigne en particulier. Les menus changent chaque lundi et un menu n'est publié que s'il tient sous son plafond.",
      readTitle: "Comment lire les deux chiffres",
      read: [
        "Le coût des portions, c'est ce que vaut la nourriture qui arrive dans l'assiette : le riz que la recette utilise, pas le paquet entier.",
        "Le ticket estimé, c'est ce que coûte le caddie : les quantités de toute la semaine, additionnées puis arrondies au paquet entier supérieur. Les basiques du placard (huile, sel, épices) n'y sont pas, parce qu'on ne les rachète pas chaque semaine.",
        "Dans ces menus, le plafond vaut pour les deux. Un menu n'apparaît ici que si, cette semaine-là, les portions et le ticket passent tous les deux en dessous.",
      ],
      pickTitle: "Lequel choisir",
      pick: [
        "Si tu veux juste régler les repas du soir du lundi au vendredi, regarde les menus de 5 repas. Ce sont ceux qui ont les plafonds les plus bas.",
        "Si tu cuisines le midi et le soir, regarde les menus midi et soir : tous les plats de la semaine vont sur une seule liste de courses.",
        "Si tu vis seul, regarde le ticket plutôt que les portions. C'est pour une personne que les deux chiffres s'écartent le plus.",
      ],
      faq: [
        {
          q: "Quel est le menu de la semaine le moins cher cette semaine ?",
          a: "Cette semaine, le ticket le plus bas est celui de « {cheapName} » : {cheapTicket} estimés, en paquets entiers. Le moins cher à la portion est « {perName} », à {perPrice} en moyenne.",
        },
        {
          q: "Ces menus marchent-ils si je fais mes courses dans un autre supermarché ?",
          a: "Oui. Les recettes utilisent des produits courants et la liste est classée par rayon, donc elle marche dans n'importe quel magasin. Ce qui change, c'est le prix : ces chiffres sont des estimations faites avec des prix habituels en {country}, pas les prix d'une enseigne.",
        },
        {
          q: "Peut-on avoir un menu pour un autre budget ou un autre ménage ?",
          a: "Sur le site, les menus sont fixes. Dans l'app Pick, tu indiques ton budget de la semaine, combien vous êtes, ton régime et tes allergies, et elle compose la semaine sur mesure. L'app est payante : {yearly} par an avec 3 jours d'essai gratuit pour les nouveaux abonnés, ou {weekly} par semaine sans essai.",
        },
      ],
    },
  },

  store: {
    opening: (s) => STORE_OPENING[s.slug],
    introMenu: "Au menu cette semaine : {dishes}.",
    introList:
      "La liste compte {lines} produits, sans les basiques du placard, et le rayon où tu passeras le plus de temps est « {aisle} », avec {aisleCount}. Le ticket estimé pour {people} est de {ticket}, calculé avec des prix habituels en {country} et pas avec ceux de {store}.",
    faqPrices: "Les prix de ce menu sont-ils ceux de {store} ?",
    faqPricesA:
      "Non. Ce sont des estimations faites avec un seul tableau de prix habituels de supermarché en {country}, le même pour toutes les enseignes. Pick ne consulte pas les prix de {store} et n'est pas affilié à {store}. Le ticket de cette semaine ({ticket} pour {people}) est un repère, pas le montant que tu verras à la caisse.",
    faqShop: "Peut-on cuisiner ce menu en n'allant que chez {store} ?",
    faqShopA:
      "En principe, oui. Le menu utilise des produits courants, comme {ingredients}, et la liste est classée par rayon pour marcher dans n'importe quel magasin. On ne vérifie l'assortiment d'aucune enseigne : il se peut donc qu'un produit existe dans un autre format ou qu'il faille le remplacer par quelque chose de proche.",
    faqPeople: "Combien coûte ce menu de la semaine pour 1, 2 ou 4 personnes ?",
    faqPeopleA:
      "Avec les plats de cette semaine, le ticket estimé est de {t1} pour une personne, {t2} pour deux et {t4} pour quatre. Ça ne se multiplie pas simplement, parce qu'on achète des paquets entiers. En ne comptant que la nourriture utilisée, ça donne {s1}, {s2} et {s4}.",
  },

  facts: {
    slugs: { pricing: "prix", cost: "comment-on-calcule-le-cout", about: "c-est-quoi-pick" },
    nav: { about: "C'est quoi Pick", pricing: "Prix", cost: "Comment on calcule le coût" },
    ct: { pricing: "prix", cost: "cout", about: "c-est-quoi" },
    moreTitle: "À lire aussi",

    pricing: {
      title: "Prix de Pick en {country} : {yearly} par an ou {weekly}/semaine",
      description:
        "Pick coûte {yearly} par an avec 3 jours d'essai gratuit pour les nouveaux abonnés, ou {weekly} par semaine sans essai. Ce qui est inclus et comment résilier.",
      eyebrow: "Prix en {country}",
      h1: "combien coûte pick",
      lead: "Pick est une app payante pour iPhone. En {country}, elle coûte {yearly} par an, avec 3 jours d'essai gratuit si c'est ton premier abonnement, ou {weekly} par semaine sans essai. Il n'y a pas de version gratuite.",
      updated: "Prix relevés sur l'App Store le {date}. Si l'App Store t'affiche un autre prix, c'est celui de l'App Store qui compte.",
      plansTitle: "Les deux formules",
      cols: { plan: "Formule", price: "Prix", trial: "Essai gratuit", equals: "Ce que ça représente" },
      yearly: { name: "Annuelle", price: "{yearly} par an", trial: "3 jours, nouveaux abonnés uniquement", equals: "Environ {perWeek} par semaine" },
      weekly: { name: "Hebdomadaire", price: "{weekly} par semaine", trial: "Aucun", equals: "{perYear} si tu la gardes 52 semaines" },
      plansNote: "Les deux formules donnent accès à la même chose. Seuls la période de facturation et l'essai changent. Il n'y a ni formule mensuelle ni achat unique.",
      blocks: [
        {
          h2: "Comment se passe l'essai de 3 jours",
          ol: [
            "Aujourd'hui : tu lances l'essai avec la formule annuelle. Tu as ta semaine planifiée, ta liste de courses et tout le livre de recettes.",
            "Pendant les 3 jours : tu peux résilier à tout moment dans les réglages de ton compte Apple, et tu ne paies rien.",
            "Jour 3 : l'abonnement commence et Apple te facture {yearly}.",
          ],
          p: [
            "L'essai est réservé aux personnes qui s'abonnent à Pick pour la première fois. Pour qu'il ne se transforme pas en abonnement, résilie au moins 24 heures avant la fin. La formule hebdomadaire n'a pas d'essai : elle est facturée dès l'abonnement.",
          ],
        },
        {
          h2: "Comment on paie et comment on résilie",
          p: [
            "L'abonnement est facturé et géré par Apple. Il est prélevé sur ton compte Apple et se renouvelle tout seul à la fin de chaque période, jusqu'à ce que tu résilies.",
            "Pour résilier : Réglages de l'iPhone, ton nom, Abonnements, Pick, Annuler l'abonnement. Fais-le au moins 24 heures avant la date de renouvellement. Supprimer l'app ne résilie pas l'abonnement. Après la résiliation, tu gardes l'accès jusqu'à la fin de la période déjà payée.",
            "Les remboursements passent aussi par Apple, sur reportaproblem.apple.com. Pick ne peut pas rembourser lui-même un paiement fait sur l'App Store.",
          ],
        },
        {
          h2: "Ce qui est inclus",
          ul: [
            "Le menu de la semaine : le midi, ou le midi et le soir, les jours où tu cuisines.",
            "Un menu construit autour de ton budget de la semaine, du nombre de personnes à table et de votre appétit.",
            "Des filtres de régime (végétarien, vegan, pescétarien) et de huit allergènes. Le filtre allergènes est indicatif : vérifie toujours les étiquettes.",
            "Tout le livre de recettes pour la {country} : {n} recettes avec toutes leurs étapes, le temps, le coût estimé et les macros par portion.",
            "Remplacer n'importe quel plat d'un geste, garder ceux qui te plaisent et écarter ceux qui ne sont pas pour toi.",
            "Une seule liste de courses : quantités additionnées, paquets entiers, classée par rayon, avec un coût estimé.",
            "Ni compte ni inscription. Le menu et les recettes fonctionnent hors ligne.",
          ],
        },
        {
          h2: "Ce qui n'est pas inclus",
          ul: [
            "Il n'y a pas de version gratuite. Sans essai ou abonnement en cours, l'app ne peut pas être utilisée.",
            "L'app n'existe que sur iPhone, avec iOS 17 ou plus récent. Il n'y a pas de version Android.",
            "Elle ne passe pas commande au supermarché et n'envoie la liste à aucun magasin en ligne.",
            "Elle n'utilise pas les prix d'une enseigne en particulier : les coûts sont des estimations.",
            "Elle n'a ni mode cuisine avec minuteurs, ni scan du frigo, ni import de tes propres recettes.",
            "L'abonnement ne peut pas être partagé via le Partage familial d'Apple.",
          ],
        },
      ],
      faqTitle: "Questions sur le prix",
      faq: [
        { q: "Pick est-il gratuit ?", a: "Non. Pick est un abonnement : {yearly} par an avec 3 jours d'essai gratuit pour les nouveaux abonnés, ou {weekly} par semaine sans essai. Il n'y a pas de version gratuite." },
        { q: "Est-ce que je paie quelque chose en téléchargeant l'app ?", a: "Non. Télécharger Pick sur l'App Store ne coûte rien, mais pour l'utiliser il faut lancer l'essai gratuit de 3 jours de la formule annuelle ou s'abonner." },
        { q: "Combien coûte Pick par mois ?", a: "Il n'y a pas de formule mensuelle. La formule annuelle coûte {yearly}, ce qui revient à environ {perMonth} par mois. L'autre formule est hebdomadaire : {weekly} chaque semaine." },
        { q: "Comment résilier l'essai ou l'abonnement ?", a: "Sur ton iPhone : Réglages, ton nom, Abonnements, Pick, Annuler l'abonnement. Fais-le au moins 24 heures avant la fin de l'essai ou de la période pour qu'il ne se renouvelle pas. Supprimer l'app ne résilie rien." },
        { q: "Peut-on se faire rembourser ?", a: "Les remboursements des achats faits sur l'App Store sont gérés par Apple. La demande se fait sur reportaproblem.apple.com." },
        { q: "Le prix est-il le même dans les autres pays ?", a: "Pas toujours. En {country}, c'est {yearly} par an et {weekly} par semaine. Ailleurs, le prix est affiché dans la monnaie du pays. Le prix qui compte est celui que te montre l'App Store." },
        { q: "Quelle formule choisir ?", a: "Ça dépend du temps pendant lequel tu comptes l'utiliser. La formule annuelle revient à environ {perWeek} par semaine et c'est la seule avec un essai. La formule hebdomadaire coûte {weekly} chaque semaine et convient pour utiliser Pick peu de temps sans payer une année." },
      ],
    },

    cost: {
      title: "Comment Pick calcule le coût d'un menu de la semaine",
      description:
        "D'où viennent les coûts de Pick : un tableau de prix habituels en {country}, des quantités additionnées, des paquets entiers. Ce sont des estimations.",
      eyebrow: "Méthode",
      h1: "comment on calcule le coût",
      lead: "Chaque prix que tu vois dans Pick est une estimation. Cette page explique d'où il vient, ce qu'il comprend, ce qu'il laisse de côté et pourquoi ton ticket de caisse ne sera pas identique.",
      updated: "Tableau de prix revu en {revised}. Page mise à jour le {date}.",
      shortTitle: "En bref",
      short: [
        "Pick n'utilise les prix en temps réel d'aucun supermarché. Il utilise son propre tableau de prix habituels en {country}, rédigé à la main, avec {products} produits et le paquet dans lequel chacun est vendu.",
        "Chaque recette a un coût estimé par portion.",
        "La liste de courses additionne les quantités de toute la semaine, les arrondit au paquet entier supérieur et donne un prix à chaque paquet. C'est le ticket estimé.",
        "Les basiques du placard (huile, sel, épices) sont sur la liste, mais pas dans le total.",
        "Choisir un supermarché plutôt qu'un autre ne change aucun chiffre.",
        "Le tableau actuel date de {revised}. Il ne se met pas à jour tout seul.",
      ],
      twoTitle: "Deux chiffres différents : ce que tu manges et ce que tu paies",
      two: [
        "Le coût par portion, c'est ce que valent les quantités utilisées pour une portion du plat. Il est estimé recette par recette, au moment où la recette est écrite. Le livre pour la {country} compte {n} recettes, de {min} à {max} par portion, avec une moyenne de {avg}.",
        "Le ticket estimé, c'est ce que coûte le caddie. La recette demande un peu de riz, mais le magasin le vend au paquet. Le ticket compte le paquet.",
        "Les deux chiffres sont calculés séparément et ne coïncident pas, et c'est normal. Pour une personne, le ticket se situe souvent bien au-dessus du coût des portions, parce qu'une bonne partie de chaque paquet reste. Plus vous êtes nombreux à table, mieux les paquets sont utilisés et plus les deux chiffres se rapprochent.",
      ],
      exampleTitle: "Un exemple avec le menu de cette semaine",
      example: "Le menu de la semaine du {range} compte {count} repas du soir : {dishes}. Voici ses deux chiffres selon le nombre de personnes à table.",
      exampleCols: { people: "Personnes", servings: "Coût des portions", ticket: "Ticket estimé", staples: "Basiques à part", leftover: "Reste à la maison" },
      exampleNote:
        "« Reste à la maison », c'est la valeur de ce qui reste dans les paquets achetés. « Basiques à part », c'est ce que coûterait le rachat de tous les basiques du placard utilisés par le menu. Le détail des plats :",
      stepsTitle: "Le calcul du ticket, étape par étape",
      steps: [
        "On additionne les quantités de chaque ingrédient dans tous les plats de la semaine, multipliées par le nombre de personnes. Si trois recettes demandent de l'ail, l'ail n'apparaît qu'une fois.",
        "Chaque quantité est convertie dans l'unité de vente du produit. Une cuillère à soupe de riz, par exemple, est comptée en grammes.",
        "On divise par la taille du paquet et on arrondit toujours vers le haut. Personne ne vend une demi-boîte de pois chiches.",
        "On multiplie le nombre de paquets par le prix habituel d'un paquet.",
        "Les produits marqués comme basiques du placard sont additionnés à part et restent hors du total.",
      ],
      tableTitle: "À quoi ressemble le tableau de prix",
      table: "Le tableau a une ligne par produit : le rayon, s'il s'agit d'un basique, la taille du paquet et le prix habituel de ce paquet. Quelques lignes, telles quelles :",
      tableCols: { product: "Produit", pack: "Paquet", price: "Prix habituel" },
      tableSample: { "be-fr": ["Pommes de terre fermes", "Œufs", "Chicons", "Filet de poulet", "Haché porc et bœuf", "Spaghetti"] },
      stapleSample: { "be-fr": ["Huile d'olive", "Sel", "Poivre noir", "Farine", "Sucre cristallisé", "Moutarde fine", "Vinaigre de vin blanc", "Noix de muscade", "Bouillon de légumes", "Sauce soja"] },
      staplesTitle: "Ce qui compte comme basique du placard",
      staplesBody:
        "{staples} des {products} produits sont marqués comme basiques : des choses qu'on achète de temps en temps et qui durent des semaines. Parmi eux : {names}. Ils sont sur la liste pour qu'il ne manque rien, mais hors du total, parce que les compter gonflerait les courses de chaque semaine avec des produits que tu ne vas pas racheter.",
      notTitle: "Ce que cette estimation n'est pas",
      not: [
        "Ce ne sont pas les prix de {store1}, de {store2}, de {store3} ni d'aucune autre enseigne. Le tableau est le même quel que soit le supermarché choisi.",
        "Ce n'est pas un prix en temps réel. Il ne tient compte ni des promotions, ni des marques, ni des autres formats, ni des différences d'une ville à l'autre.",
        "Il ne sait pas ce que tu as déjà chez toi. S'il te reste du riz de la semaine dernière, ton ticket sera plus bas.",
        "Ce n'est pas une promesse d'économies. Pick ne garantit pas que tu dépenseras un montant précis.",
      ],
      errorTitle: "De combien ça peut s'écarter",
      error: [
        "On n'a pas de mesure à nous de l'écart, donc on ne donne pas de pourcentage. Le tableau cherche à situer le total dans le bon ordre de grandeur, pas à tomber juste au centime.",
        "Sers-t'en pour comparer les menus entre eux et pour savoir si une semaine sera plutôt à {lo} ou à {hi}. Pour savoir exactement ce que tu vas payer, seul le ticket de ton magasin compte.",
      ],
      webTitle: "Dans les menus de ce site",
      web: [
        "Chaque menu de la semaine du site affiche le ticket estimé en paquets entiers et, en dessous, le coût des portions.",
        "Dans les menus avec budget, le plafond vaut pour les deux chiffres. Si un menu ne tient pas sous son plafond une semaine, il n'est pas publié cette semaine-là.",
        "Les pages par supermarché utilisent le même tableau que toutes les autres. Le nom de l'enseigne ne change aucun prix.",
      ],
      faqTitle: "Questions sur les coûts",
      faq: [
        { q: "Pick utilise-t-il les vrais prix de {store1}, {store2} ou {store3} ?", a: "Non. Pick utilise son propre tableau de prix habituels de supermarché en {country}, avec {products} produits, revu en {revised}. Il ne consulte les prix d'aucune enseigne et n'est affilié à aucune." },
        { q: "Pourquoi mon ticket de caisse ne correspond-il pas à celui de Pick ?", a: "Parce que c'est une estimation. Les prix de ton magasin, les promotions, les marques et les formats varient, et Pick ne sait pas ce que tu as déjà chez toi. Il donne l'ordre de grandeur des courses, pas le montant exact." },
        { q: "Le coût de la semaine comprend-il l'huile et le sel ?", a: "Non. Les basiques du placard, comme l'huile, le sel et les épices, sont sur la liste de courses mais additionnés à part. {staples} produits sont marqués comme basiques." },
        { q: "Pourquoi le ticket pour une personne n'est-il pas la moitié de celui pour deux ?", a: "Parce qu'on achète des paquets entiers. Pour le menu de cette semaine, le ticket estimé est de {t1} pour une personne et de {t2} pour deux, alors que le coût des portions, lui, double bien : {s1} et {s2}." },
        { q: "Tous les combien les prix sont-ils mis à jour ?", a: "Le tableau est revu à la main et il est daté. La version actuelle date de {revised}. Les prix ne sont pas mis à jour en temps réel." },
        { q: "Le coût change-t-il si je choisis un autre supermarché dans l'app ?", a: "Non. Le supermarché choisi ne change pas les prix. Toutes les enseignes utilisent le même tableau de prix habituels." },
      ],
    },

    about: {
      title: "C'est quoi Pick : ce que l'app fait et ne fait pas",
      description:
        "Pick est une app iPhone qui planifie tes repas de midi et du soir selon ton budget et rédige la liste de courses avec un coût estimé. La fiche complète.",
      eyebrow: "Fiche de l'app",
      h1: "c'est quoi pick",
      lead: "Pick est une app iPhone qui planifie tes repas de midi et du soir pour la semaine selon ton budget, puis rédige une seule liste de courses avec un coût estimé. Voici la fiche complète : ce qu'elle fait et ce qu'elle ne fait pas.",
      updated: "Fiche mise à jour le {date}.",
      factsTitle: "L'essentiel",
      facts: [
        ["Nom", "Pick"],
        ["Ce que c'est", "Un planificateur de repas pour la semaine, avec liste de courses"],
        ["Plateforme", "iPhone, avec iOS 17 ou plus récent. Il n'y a pas de version Android"],
        ["Prix en {country}", "{yearly} par an avec 3 jours d'essai gratuit pour les nouveaux abonnés, ou {weekly} par semaine sans essai. Il n'y a pas de version gratuite"],
        ["Pays", "Belgique, Pays-Bas, Allemagne, Italie, Espagne, Royaume-Uni, États-Unis et Australie"],
        ["Recettes en {country}", "{n} recettes dans le livre écrit pour la {country}, avec ses unités"],
        ["Supermarchés", "{stores} enseignes au choix dans l'app. Ce choix ne change pas les prix estimés"],
        ["Compte", "Aucun. Pas d'inscription : le menu est enregistré sur l'iPhone"],
        ["Hors ligne", "Le menu et les recettes fonctionnent sans connexion"],
        ["Société", "TREMPIDO SL, Barcelone, Espagne"],
        ["Contact", "{email}"],
      ],
      blocks: [
        {
          h2: "Ce qu'elle fait",
          ul: [
            "Elle planifie le midi, ou le midi et le soir, pour les jours de la semaine où tu cuisines.",
            "Elle compose la semaine pour qu'elle tienne dans le budget que tu fixes.",
            "Elle tient compte du nombre de personnes à table et de votre appétit, du régime (végétarien, vegan ou pescétarien), de huit allergènes, des protéines que tu aimes et des appareils que tu as.",
            "Elle évite de répéter le même ingrédient principal dans la semaine et répartit les types de plats.",
            "Elle permet de remplacer n'importe quel plat d'un geste, de garder des plats et de marquer « pas pour moi ».",
            "Elle rédige une seule liste de courses : ingrédients additionnés, paquets entiers, classée par rayon, avec un coût estimé.",
            "Elle affiche le temps, le coût estimé et les macros par portion de chaque recette.",
          ],
        },
        {
          h2: "Ce qu'elle ne fait pas",
          ul: [
            "Elle ne passe pas commande au supermarché et n'envoie pas de panier à un magasin en ligne.",
            "Elle n'utilise les prix d'aucune enseigne. Les coûts sont des estimations faites avec des prix habituels en {country}.",
            "Elle n'a pas de mode cuisine avec minuteurs.",
            "Elle ne scanne pas ton frigo et n'importe pas tes propres recettes.",
            "Elle ne planifie pas les restes et n'a pas de liste partagée en direct.",
            "Elle n'a pas de programme keto ou pauvre en glucides.",
            "Elle n'a pas de version Android, et l'abonnement ne se partage pas via le Partage familial.",
            "Elle n'a pas de version gratuite.",
          ],
        },
      ],
      compareTitle: "Ce qu'il y a sur le site et ce qu'il y a dans l'app",
      compareCols: { what: "Quoi", web: "Sur ce site", app: "Dans l'app" },
      compare: [
        ["Menus de la semaine", "{plans} menus d'exemple tout faits, qui changent chaque lundi", "Ton menu à toi, composé selon ton budget, ton régime et ton ménage"],
        ["Recettes", "Un aperçu de {sample} recettes, avec les ingrédients et la première étape", "Les {n} recettes, avec toutes les étapes"],
        ["Liste de courses", "Celle du menu d'exemple, par rayon", "Celle de ton menu, en paquets entiers, avec un coût par produit"],
        ["Changer un plat", "Non. Les menus sont fixes", "Oui, d'un geste"],
        ["Coût estimé", "Oui, pour chaque menu et chaque recette", "Oui, pour ta semaine, comparé à ton budget"],
        ["Régimes et allergies", "Des menus d'exemple végétarien, vegan et pescétarien", "Des filtres de régime et de huit allergènes sur tout le livre"],
        ["Hors ligne", "Non", "Oui, le menu et les recettes"],
        ["Prix", "En lecture libre, sans payer ni s'inscrire", "Abonnement : {yearly} par an ou {weekly} par semaine"],
      ],
      forTitle: "Pour qui c'est fait",
      forYes: [
        "Pour qui veut une semaine décidée et fait attention à ce qu'elle coûte.",
        "Pour qui fait ses courses en magasin, dans son supermarché habituel, avec une liste classée par rayon.",
        "Pour qui ne veut pas créer un compte de plus.",
      ],
      forNoTitle: "Pour qui ce n'est pas fait",
      forNo: [
        "Pour qui a besoin d'Android.",
        "Pour qui veut que la liste se transforme toute seule en commande en ligne.",
        "Pour qui veut planifier avec ses propres recettes.",
      ],
      faqTitle: "Questions fréquentes",
      faq: [
        { q: "C'est quoi, Pick ?", a: "Pick est une app iPhone qui planifie les repas de midi et du soir de la semaine selon ton budget, ton régime et ton ménage, et rédige une seule liste de courses avec un coût estimé. Elle est éditée par TREMPIDO SL, à Barcelone." },
        { q: "Pick est-il gratuit ?", a: "Non. C'est un abonnement : {yearly} par an avec 3 jours d'essai gratuit pour les nouveaux abonnés, ou {weekly} par semaine sans essai." },
        { q: "Pick fonctionne-t-il sur Android ?", a: "Non. Pick n'existe que sur iPhone, avec iOS 17 ou plus récent." },
        { q: "Pick fait-il les courses à ma place ?", a: "Non. Pick rédige la liste de courses et estime ce qu'elle coûte. Les courses, tu les fais toi-même, où tu veux." },
        { q: "Les recettes de Pick sont-elles écrites pour la {country} ?", a: "Le livre pour la {country} compte {n} recettes écrites pour ce pays, avec ses unités et ses ingrédients. Chaque pays où Pick est disponible a son propre livre de recettes." },
        { q: "Les photos des plats sont-elles de vraies photos ?", a: "Non. Les photos des plats sont générées par IA, pour montrer à quoi ressemble chaque recette." },
      ],
    },
  },

  notFound: {
    title: "Cette page n'existe pas",
    lead: "Le lien est peut-être mal écrit, ou cette recette n'est disponible que dans l'app. D'ici, tu retrouves tout le reste.",
  },
}
