// Short interface strings added with the second design pass: the words on the
// app screens the pages reproduce (greeting, ticket, trial timeline). Kept in
// one small table per language, next to the main dictionaries.

import type { Lang } from "../site"

export type Extra = {
  greeting: string
  chef: string
  today: string
  rest: string
  approx: string
  of: string
  shop: string
  toBuy: string
  ticketHead: string
  ticketTotal: string
  ticketNote: string
  thanks: string
  mood: string
  tl: [string, string][]
  heroTag: string
  /** Recipe gating: what stays in the app. */
  inApp: string
  moreInApp: string
  sampleNote: string
  lockedTitle: string
  lockedBody: string
  stepsLeft: string
}

export const EXTRA: Record<Lang, Extra> = {
  en: {
    greeting: "Good evening", chef: "Chef!", today: "Today", rest: "the rest of the week", approx: "Est. cost", of: "of {price}",
    shop: "Shopping", toBuy: "{n} to buy", ticketHead: "Weekly plan · {people}", ticketTotal: "Total", ticketNote: "Estimated prices · may vary in store",
    thanks: "thanks for cooking at home", mood: "what are you in the mood for?",
    tl: [
      ["Today", "Your full week, your shopping list and the whole recipe book, unlocked."],
      ["Day 2", "A reminder that your trial is about to end, if you allowed notifications."],
      ["Day 3", "Your subscription starts at {yearly} a year. Cancel before then and you pay nothing."],
    ],
    heroTag: "week planned",
    inApp: "In the app", moreInApp: "+{n} more recipes in the app",
    sampleNote: "A taste: {n} of the {total} recipes. The rest, and every step of every method, are in the app.",
    lockedTitle: "Finish this recipe in the app",
    lockedBody: "Every step, the quantities scaled to your household and the ingredients already on your shopping list.",
    stepsLeft: "Steps left: {n}",
  },
  es: {
    greeting: "Buenas noches", chef: "¡Chef!", today: "Hoy", rest: "el resto de la semana", approx: "Coste aprox.", of: "de {price}",
    shop: "Compra", toBuy: "{n} por comprar", ticketHead: "Plan semanal · {people}", ticketTotal: "Total", ticketNote: "Precios orientativos · pueden variar en tienda",
    thanks: "gracias por cocinar en casa", mood: "¿de qué tienes ganas?",
    tl: [
      ["Hoy", "Tu plan completo, tu lista de la compra y todo el recetario, desbloqueados."],
      ["Día 2", "Un aviso de que tu prueba está a punto de acabar, si activaste las notificaciones."],
      ["Día 3", "Tu suscripción empieza por {yearly} al año. Si cancelas antes, no pagas nada."],
    ],
    heroTag: "semana resuelta",
    inApp: "En la app", moreInApp: "+{n} recetas más en la app",
    sampleNote: "Estas son {n} de las {total} recetas. Las demás, y todos los pasos, están en la app.",
    lockedTitle: "Termina esta receta en la app",
    lockedBody: "Todos los pasos, las cantidades ajustadas a los que sois en casa y los ingredientes ya apuntados en tu lista de la compra.",
    stepsLeft: "Pasos que faltan: {n}",
  },
  de: {
    greeting: "Guten Abend", chef: "Chef!", today: "Heute", rest: "der Rest der Woche", approx: "Kosten ca.", of: "von {price}",
    shop: "Einkauf", toBuy: "{n} zu kaufen", ticketHead: "Wochenplan · {people}", ticketTotal: "Summe", ticketNote: "Richtpreise · können im Laden abweichen",
    thanks: "danke fürs Selberkochen", mood: "worauf hast du Lust?",
    tl: [
      ["Heute", "Dein ganzer Plan, deine Einkaufsliste und das komplette Rezeptbuch, freigeschaltet."],
      ["Tag 2", "Eine Erinnerung, dass deine Probezeit bald endet, wenn du Mitteilungen erlaubt hast."],
      ["Tag 3", "Dein Abo startet für {yearly} im Jahr. Kündigst du vorher, zahlst du nichts."],
    ],
    heroTag: "Woche geplant",
    inApp: "In der App", moreInApp: "+{n} weitere Rezepte in der App",
    sampleNote: "Das sind {n} von {total} Rezepten. Alle anderen und jeden einzelnen Schritt gibt es in der App.",
    lockedTitle: "Koch das Rezept in der App zu Ende",
    lockedBody: "Mit jedem Schritt, den Mengen passend zu deinem Haushalt und allen Zutaten gleich auf deiner Einkaufsliste.",
    stepsLeft: "Weitere Schritte: {n}",
  },
  it: {
    greeting: "Buonasera", chef: "Chef!", today: "Oggi", rest: "il resto della settimana", approx: "Costo stimato", of: "di {price}",
    shop: "Spesa", toBuy: "{n} da comprare", ticketHead: "Menu settimanale · {people}", ticketTotal: "Totale", ticketNote: "Prezzi indicativi · possono variare in negozio",
    thanks: "grazie di cucinare a casa", mood: "di cosa hai voglia?",
    tl: [
      ["Oggi", "Il tuo menu completo, la lista della spesa e tutto il ricettario, sbloccati."],
      ["Giorno 2", "Un avviso che la prova sta per finire, se hai attivato le notifiche."],
      ["Giorno 3", "L'abbonamento parte a {yearly} all'anno. Se disdici prima, non paghi nulla."],
    ],
    heroTag: "settimana pronta",
    inApp: "Nell'app", moreInApp: "+{n} ricette in più nell'app",
    sampleNote: "Queste sono {n} delle {total} ricette. Le altre, e tutti i passaggi, sono nell'app.",
    lockedTitle: "Finisci la ricetta nell'app",
    lockedBody: "Tutti i passaggi, le dosi adattate a quanti siete e gli ingredienti già nella lista della spesa.",
    stepsLeft: "Passaggi mancanti: {n}",
  },
  nl: {
    greeting: "Goedenavond", chef: "Chef!", today: "Vandaag", rest: "de rest van de week", approx: "Kosten ca.", of: "van {price}",
    shop: "Boodschappen", toBuy: "nog {n} te kopen", ticketHead: "Weekmenu · {people}", ticketTotal: "Totaal", ticketNote: "Richtprijzen · kunnen in de winkel afwijken",
    thanks: "bedankt dat je thuis kookt", mood: "waar heb je zin in?",
    tl: [
      ["Vandaag", "Je volledige weekmenu, je boodschappenlijst en alle recepten, ontgrendeld."],
      ["Dag 2", "Een herinnering dat je proefperiode bijna afloopt, als je meldingen aan hebt staan."],
      ["Dag 3", "Je abonnement start voor {yearly} per jaar. Zeg je eerder op, dan betaal je niets."],
    ],
    heroTag: "week gepland",
    inApp: "In de app", moreInApp: "Nog {n} recepten in de app",
    sampleNote: "Dit zijn {n} van de {total} recepten. De rest, en elke stap, vind je in de app.",
    lockedTitle: "Maak dit recept af in de app",
    lockedBody: "Elke stap, de hoeveelheden op maat van je huishouden en de ingrediënten meteen op je boodschappenlijst.",
    stepsLeft: "Resterende stappen: {n}",
  },
  fr: {
    greeting: "Bonsoir", chef: "Chef !", today: "Aujourd'hui", rest: "le reste de la semaine", approx: "Coût approx.", of: "sur {price}",
    shop: "Courses", toBuy: "{n} à acheter", ticketHead: "Menu de la semaine · {people}", ticketTotal: "Total", ticketNote: "Prix indicatifs · peuvent varier en magasin",
    thanks: "merci de cuisiner à la maison", mood: "de quoi as-tu envie ?",
    tl: [
      ["Aujourd'hui", "Ton menu complet, ta liste de courses et toutes les recettes, débloqués."],
      ["Jour 2", "Un rappel avant la fin de ton essai, si tu as autorisé les notifications."],
      ["Jour 3", "Ton abonnement démarre à {yearly} par an. Si tu résilies avant, tu ne paies rien."],
    ],
    heroTag: "semaine réglée",
    inApp: "Dans l'app", moreInApp: "+{n} recettes en plus dans l'app",
    sampleNote: "Voici {n} des {total} recettes. Les autres, et toutes les étapes, sont dans l'app.",
    lockedTitle: "Termine cette recette dans l'app",
    lockedBody: "Toutes les étapes, les quantités adaptées à ton ménage et les ingrédients déjà dans ta liste de courses.",
    stepsLeft: "Étapes restantes : {n}",
  },
}
