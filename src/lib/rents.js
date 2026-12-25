// Many landlords ask for the rent by the week, and their tenants say it that way: "£98 a week".
// A card holds rents by the month, so that sum is done here. A small model files 98.

import { plainDigits } from "./numbers.js";

/** What a rent a week makes in a month: 52 weeks in 12 months. */
export const byMonth = (amount) => Math.round((amount * 52) / 12);

const WEEK = "week|wk\\b|weekly|p\\.?/?w\\b|woche|wöchentlich|semaine|semana|settimana|tydzień|tygodni|týden|týdně|hafta|тиждень|тижд|недел|щотижня|أسبوع|اسبوع|هفته|हफ़्त|हफ्त|सप्ताह|সপ্তাহ|ہفت|주일|주에|週|周|viikko|viikossa|vecka|\\buken?\\b|\\bugen?\\b|săptămân|hetente|εβδομάδα|tuần";
const MONTH = "month|pcm|p\\.?/?m\\b|monat|mois|\\bmes\\b|mês|mensual|mensal|mensuel|mensil|\\bmese\\b|miesi|měsí|\\bay(?:da|lık)?\\b|месяц|місяц|شهر|ماه|महीन|माह|달|월|月|kuukau|månad|måned|lună|hónap|havonta|μήνα|tháng|maand";
/** "£98 a week", "98 Pfund in der Woche": the unit stands right behind the amount. */
const BEHIND = new RegExp(`^[^\\d.,;:!?\\n]{0,32}?(?:(?<week>${WEEK})|(?<month>${MONTH}))\\p{L}*`.normalize("NFC"), "iu");
/** "£430, and I could move in a week" does not say how often the rent is paid. */
const WHEN = /\b(?:in|next|this|last|within|days|nights|shifts|hours|times) (?:a |the |one |per )?weeks?\b/i;
/** "My weekly rent is £98", "loyer hebdomadaire : 98". */
const BEFORE = new RegExp(`(?:\\bweekly|\\brent (?:(?:a|per|each|every) week|p\\.?/?w\\.?)|wochenmiete|wöchentlich\\p{L}*|hebdomadaire|semana(?:l|is)|settimanal\\p{L}*|tygodniow\\p{L}*|týdenn\\p{L}*|haftalık|haftada|недельн\\p{L}*|тижнев\\p{L}*|щотиж\\p{L}*|أسبوعي\\p{L}*|هفتگی|هفته(?:\u200c?ای)?|ہفت\\p{L}*(?: وار)?|साप्ताहिक|हफ़्ते|हफ्ते|सप्ताह|সাপ্তাহিক|সপ্তাহে|viikkovuokr\\p{L}*|veckohyr\\p{L}*|săptămânal\\p{L}*|heti|εβδομαδιαί\\p{L}*|주당|매주|일주일에|每周|每週|一周|一週|毎週|週)[^\\d.,;!?\\n]{0,24}$`.normalize("NFC"), "iu");

/** The amounts in a text that could be a rent, such as 428.5 in "£428.50 a month", and where each one ends. */
const amountsIn = (text) => [...plainDigits(text).matchAll(/(?<![\d.,])\d{1,2}[ ,.'’]\d{3}(?!\d)(?:[.,]\d{1,2}(?!\d))?|(?<![\d.,])\d{2,}(?:[.,]\d{1,2}(?!\d))?/g)].map((one) => {
  const plain = one[0].replace(/^(\d{1,2})[ ,.'’](?=\d{3})/, "$1").replace(",", ".");
  return { amount: Number(plain), start: one.index, end: one.index + one[0].length };
});

/** How often an amount is paid, by the words around it: "week", "month" or "". `end` is where those words end. */
function unitOf({ start, end }, text) {
  const behind = BEHIND.exec(text.slice(end));
  if (behind && !WHEN.test(behind[0])) return { unit: behind.groups.week ? "week" : "month", end: end + behind[0].length };
  return { unit: BEFORE.test(text.slice(Math.max(0, start - 48), start)) ? "week" : "", end };
}

/** True when a text tells a rent by the week. */
export const isWeekly = (text) => { const said = text.normalize("NFC"); return amountsIn(said).some((one) => unitOf(one, said).unit === "week"); };

/** " (£98 a week)" for the £425 a month that came out of these words, and otherwise nothing. */
export function inWeeks(rent, words) {
  const week = amountsIn(words).find(({ amount }) => byMonth(amount) === rent)?.amount;
  return week ? ` (£${Number.isInteger(week) ? week : week.toFixed(2)} a week)` : "";
}

/**
 * The rent that somebody's words tell, by the month.
 *
 * @param {number|undefined} value what the reader filed
 * @param {string} words the words it filed with it, which stand in the source
 * @param {string} source everything that this person has written, normalized to NFC
 * @returns {{value:number, quote:string}|null|undefined} the rent and the words with their "a
 *   week", null when the value is none of the amounts in the words, or undefined when there is none
 */
export function rentAMonth(value, words, source) {
  const amounts = amountsIn(words);
  if (!amounts.length) return undefined;
  const told = amounts.find(({ amount }) => Math.round(amount) === value || Math.floor(amount) === value) ?? (amounts.length === 1 ? amounts[0] : null);
  if (!told) return null;
  // The unit may stand behind the words that were filed: "£98" out of "£98 a week".
  const all = amountsIn(source).map((one) => ({ ...one, ...unitOf(one, source), after: one.end }));
  const places = [];
  for (let at = source.indexOf(words); at >= 0; at = source.indexOf(words, at + 1)) places.push(...all.filter((one) => one.start === at + told.start));
  const here = places.findLast((one) => one.unit) ?? places.at(-1) ?? { amount: told.amount, unit: "" };
  // Somebody who pays by the week leaves the unit out the second time: "£98 a week, up to £130".
  const weekly = Math.max(0, ...all.filter((one) => one.unit === "week").map((one) => one.amount));
  const isWeek = here.unit === "week" || (!here.unit && here.amount < 2 * weekly);
  const from = here.start === undefined ? -1 : here.start - told.start;
  const quote = here.unit === "week" && from >= 0 ? source.slice(from, Math.max(from + words.length, here.end)) : words;
  return { value: isWeek ? byMonth(here.amount) : Math.round(here.amount), quote };
}
