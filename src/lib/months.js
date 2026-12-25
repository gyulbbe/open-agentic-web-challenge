// "Dopiero od marca" and "bis Ende Mai": the month that a text names, in the languages that this
// site knows. Nobody has to list the names. The browser has them.

const LANGUAGES = "en de fr es pt it nl pl ro tr sv da nb fi cs sk hr sl sr hu lt lv sq cy uk ru bg el he ar fa ur hi bn pa gu ta te ko ja zh vi th am so fil".split(" ");
const LETTER = "[\\p{L}\\p{M}]";

/** "Vor Oktober" ends in September, and "nicht vor Oktober" begins in October. */
const EARLIER = /(?<!\p{L})(?:before|vor|avant|antes|prima|przed|voor|önce|före|før|ennen|před|pred|prije|pre|înainte|перед|преди|πριν|לפני|قبل|पहले|trước)(?!\p{L})|월 ?전|月[以之]?前/iu;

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
  const written = names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + (name.length < 4 && !/\p{Script=Han}/u.test(name) ? `(?!${LETTER})` : ""));
  known = { numbers, pattern: new RegExp(`(?<!(?!\\p{Script=Han})${LETTER})(${written.join("|")})|(\\d{1,2}) ?[月월]`, "giu") };
  return known;
}

/**
 * The day that a text with a month in it means, as YYYY-MM-DD, or undefined. Without a day it is
 * the first of the month, or its last one for somebody who can move `until` then. The town lives
 * in 2027.
 */
export function monthDay(text, until = false, year = 2027) {
  const said = String(text).normalize("NFC");
  if (until && EARLIER.test(said)) return undefined;
  const { numbers, pattern } = months();
  const found = [...said.matchAll(pattern)].map((hit) => ({ hit, month: hit[1] ? numbers.get(hit[1].toLowerCase()) : Number(hit[2]) })).filter(({ month }) => month >= 1 && month <= 12);
  if (!found.length) return undefined;
  const { hit, month } = found.at(until ? -1 : 0);
  const [before, after] = [said.slice(0, hit.index), said.slice(hit.index + hit[0].length)];
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Number(/(?<!\d)(\d{1,2})(?:\.º?|º|er|st|nd|rd|th|-?го|-?ro)? ?(?:de |di |of )?$/u.exec(before)?.[1] ?? /^ ?(\d{1,2}) ?[日일]/u.exec(after)?.[1]);
  return `${year}-${String(month).padStart(2, "0")}-${String(day >= 1 && day <= last ? day : until ? last : 1).padStart(2, "0")}`;
}
