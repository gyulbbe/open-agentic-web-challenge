// "Dopiero od marca" and "bis Ende Mai": the month that a text names, in the languages that this
// site knows. Nobody has to list the names. The browser has them.

import { saysNot } from "./not.js";
import { evenly } from "./spelling.js";

const LANGUAGES = "en de fr es pt it nl pl ro tr sv da nb fi cs sk hr sl sr hu lt lv sq cy uk ru bg el he ar fa ur hi bn pa gu ta te ko ja zh vi th am so fil".split(" ");
const LETTER = "[\\p{L}\\p{M}]";

/** "Vor Oktober" ends in September, and "nicht vor Oktober" begins in October. */
const EARLIER = /(?<!\p{L})(?:before|vor|avant|antes|prima|przed|voor|önce|före|før|ennen|před|pred|prije|pre|înainte|перед|преди|πριν|לפני|قبل|पहले|trước)(?!\p{L})|월 ?전|月[以之]?前/iu;

/** Words before or behind a day that make it the first one, and those that make it the last one. */
const FROM = /(?<!\p{L})(?:from|after|since|earliest|frühestens|au plus tôt|op zijn vroegst|najwcześniej|nejdříve|najskôr|en erken|tidigast|tidligst|aikaisintaan|legkorábban|най-рано|найраніше|ab|nach|à partir|dès|après|desde|a partir|después|depois|dal|dall|dopo|vanaf|na|od|po|din|de la|după|från|efter|fra|etter|alates|pärast|no|pēc|nuo|po|nga|pas|o|ji|с|со|з|із|від|після|от|после|след|από|μετά|من|بعد|از|سے|کے بعد|से|के बाद|থেকে|পর|ਤੋਂ|ਬਾਅਦ|થી|પછી|laga bilaabo|từ|sau|mula)(?!\p{L})|(?:dan|den|tan|ten)(?:\s|$)(?!önce)|sonra|(?<!\bha)(?:sta|stä|lta|ltä)(?:\s|$)|jälkeen|tól|től|után|부터|이후|から|以降|从|從|起|以后|以後|之后|ตั้งแต่|หลัง|இலிருந்து|முதல்|నుండి|తర్వాత|(?:^|\s)[מב](?=\p{L})|(?:^|\s)ከ/iu;
const UNTIL = /(?<!\p{L})(?:until|till|by|before|latest|spätestens|au plus tard|a más tardar|al più tardi|uiterlijk|nejpozději|najneskôr|najkasnije|najpozneje|en geç|viimeistään|legkésőbb|най-късно|найпізніше|bis|vor|jusqu|avant|d'ici|hasta|antes|até|entro|fino|prima|tot|voor|do|przed|najpóźniej|până|înainte|till|före|senast|til|før|senest|innen|kuni|enne|līdz|pirms|iki|deri|para|tan|heta|до|перед|преди|μέχρι|έως|πριν|עד|לפני|حتى|قبل|تا|پیش|تک|پہلے|तक|पहले|পর্যন্ত|মধ্যে|আগে|ਤੱਕ|ਪਹਿਲਾਂ|સુધી|પહેલાં|trước|đến|muộn nhất|ilaa|hanggang|bago)(?!\p{L})|kadar|önce|mennessä|asti|saakka|ennen|(?:ig|előtt)(?:\s|$)|까지|전에|이전|まで|前|到|之前|以前|ก่อน|ถึง|வரை|முன்|వరకు|ముందు|እስከ|በፊት/iu;
/** "from" or "until" when a text says only one of them about a day, otherwise "". "Not before April" is from April, and any other "not" leaves it open. */
export function fromOrUntil(text) {
  // Albanian "deri në" is "until" and holds no "not".
  const said = evenly(text).replace(/(?<=(?<!\p{L})deri) n[eë](?!\p{L})/giu, "");
  const [from, until] = [FROM.test(said), UNTIL.exec(said)];
  if (from === Boolean(until)) return "";
  if (from || saysNot(said.slice(0, until.index).trim().split(/\s+/).at(-1))) return "from";
  return saysNot(said) ? "" : "until";
}

let known;
/** The names of all months, as they stand alone, beside a day and beside a year ("marzec" and "marca"), each with its number, and a pattern for them. */
function months() {
  if (known) return known;
  const numbers = new Map();
  for (const language of LANGUAGES) for (const beside of [{}, { day: "numeric" }, { year: "numeric" }]) {
    const format = new Intl.DateTimeFormat(`${language}-u-ca-gregory-nu-latn`, { ...beside, month: "long", timeZone: "UTC" });
    for (let month = 1; month <= 12; month += 1) {
      // Behind a word like "from", a Greek month loses its last letter.
      const name = format.formatToParts(Date.UTC(2027, month - 1, 1)).find(({ type }) => type === "month").value.normalize("NFC").toLowerCase().replace(/(?<=[α-ω])ς$/u, "");
      // "Listopad" is October in Zagreb and November in Prague. Such a name tells nothing.
      if (/\p{L}/u.test(name)) numbers.set(name, numbers.has(name) && numbers.get(name) !== month ? 0 : month);
    }
  }
  const names = [...numbers].filter(([, month]) => month).map(([name]) => name).sort((a, b) => b.length - a.length);
  // Many languages add an ending: "maaliskuusta". Behind a short name the word has to end, except where nobody writes spaces: "三月以后".
  const written = names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + (name === "march" || (name.length < 4 && !/\p{Script=Han}/u.test(name)) ? `(?:(?!${LETTER})|(?<=maj)(?=(?:u|em|it)(?!${LETTER})))` : ""));
  known = { numbers, pattern: new RegExp(`(?<!(?!\\p{Script=Han})${LETTER})(${written.join("|")})|(\\d{1,2}) ?[月월]`, "giu") };
  return known;
}

/** "Mai" is "more" in Romanian and "never" in Italian: "mai sus", "non ho mai avuto". */
const NO_MAY = /(?<!\p{L})(?:non [^.,;!?\n]{0,24}mai|mai(?= (?:sus|jos|mult|mulți|multe|mare|mari|mic|mică|mici|pu[țt]in|bun|bună|bine|ieftin|ieftină|scump|aproape|departe|devreme|t[âa]rziu|nou|nouă|lini[șs]tit|spațios|e|am|avem|sunt|stau|st[ăa]m|pot|putem|poate|vreau|vrem|merge|urc|[îi]nc[ăa]pem|rezist|suport|degrabă|pi[ùu])(?!\p{L})))/giu;

/** The numbers of the months that a text names, one after the other, and where they stand. */
function monthsIn(said) {
  const { numbers, pattern } = months();
  return [...said.replace(NO_MAY, (words) => "-".repeat(words.length)).matchAll(pattern)].map((hit) => ({ hit, month: hit[1] ? numbers.get(hit[1].toLowerCase()) : Number(hit[2]) })).filter(({ month }) => month >= 1 && month <= 12);
}
/** True for "until the end of May" and "from 1 to 20 May": all days that such a text names lie in one month. */
export const namesOneMonth = (text) => new Set(monthsIn(evenly(text)).map(({ month }) => month)).size === 1;

/** "Vor Oktober": the last day before the month or the day that a text names, or undefined. */
export function dayBefore(text) {
  const day = EARLIER.test(evenly(text)) ? monthDay(text) : undefined;
  return day && new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
}

/**
 * The day that a text with a month in it means, as YYYY-MM-DD, or undefined. Without a day it is
 * the first of the month, or its last one for somebody who can move `until` then. The town lives
 * in 2027.
 */
export function monthDay(text, until = false, year = 2027) {
  const said = evenly(text);
  if (until && EARLIER.test(said)) return undefined;
  const found = monthsIn(said);
  if (!found.length) return undefined;
  const { hit, month } = found.at(until ? -1 : 0);
  const [before, after] = [said.slice(0, hit.index), said.slice(hit.index + hit[0].length)];
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Number(/(?<!\d)(\d{1,2})(?:\.º?|º|er|st|nd|rd|th|-?го|-?ro)? ?(?:de |di |of )?$/u.exec(before)?.[1] ?? /^ ?(\d{1,2})(?: ?[日일]|(?!\d)(?=\.?(?:[\s\p{P}]*$|[,;)]| ?d\.|[-–]\p{L})))/u.exec(after)?.[1]);
  return `${year}-${String(month).padStart(2, "0")}-${String(day >= 1 && day <= last ? day : until ? last : 1).padStart(2, "0")}`;
}
