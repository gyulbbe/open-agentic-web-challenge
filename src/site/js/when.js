// "April", "in spring, ideally" and "from the 15th of May": what people answer when the page has
// said that their card has no dates. Anywhere else such a word alone says nothing of a move.

import { today } from "../lib/dates.js";
import { PlainEnglish } from "../lib/plain-english.js";

const JOIN = "(?:to|until|till|through|thru|and|or|-|–|—)";
/** The first and the last month of each. The town lives in 2027, so its next winter is the end of this one. */
const SEASONS = { spring: [3, 5], summer: [6, 8], autumn: [9, 11], fall: [9, 11], winter: [1, 2] };
const YEAR = 2027;
/** The school holidays around Easter. */
const EASTER = { first: "2027-03-22", last: "2027-04-05" };

/** What may stand around the time without changing it. */
const BESIDE = [
  "well", "hm+", "u[mh]+", "oh", "ok(?:ay)?", "yes", "yeah", "maybe", "perhaps", "possibly", "probably", "ideally", "preferably", "hopefully", "say", "let's say", "i'd say", "i think", "i guess", "i suppose", "about", "around", "roughly", "approximately", "some ?time", "any ?time", "in", "on", "during", "at", "this", "the", "coming", "of", "please", "thanks?(?: you)?", "if possible", "or so", "ish", "for (?:me|us)", "sharp", "more or less",
  "(?:i|we)(?:'d| would| could| can|'ll| will| want to| need to| plan to| hope to|'m hoping to|'re hoping to)?(?: like(?: to)?| love(?: to)?| prefer(?: to)?)?(?: move| go| swap| leave)?", "(?:it|that|the move|moving)(?: (?:could|can|would|should|might|will))?(?: be)?",
  "(?:would|will|could|can|might)(?: be)?(?: (?:good|best|fine|ideal|great|nice|perfect|ok(?:ay)?|suit|work|do|manage))?", "(?:is|be|are)(?: (?:good|best|fine|ideal|great|perfect|ok(?:ay)?|possible))?", "(?:suits?|works?)(?: best| well)?", "best", "good", "fine", "only",
].join("|");
const AROUND = `(?:(?:${BESIDE})\\b[ ,.;:!'’]*)*`;
const PART = "(?:(?:very )?(?:early|mid|middle(?: of)?|late|(?:start|beginning|end) of) (?:the )?)?";
const TIME = `${PART}(?:(\\d{4}-\\d\\d(?:-\\d\\d)?)|(${Object.keys(SEASONS).join("|")}|easter)(?: (?:of )?(20[23]\\d))?|(next month)|(next year))(?![\\w-])`;
const ONLY_WHEN = new RegExp(`^[^\\p{L}\\d]*${AROUND}(?:(from|between|after|starting|not before|not until|earliest|before|by|until|till|latest|no later than) (?:the )?)?${TIME}(?:,? ?${JOIN} ?(?:the )?${TIME})?(?: (onwards?|at the earliest|or later|at the latest))?[ ,.;:!'’]*${AROUND}[^\\p{L}\\d]*$`, "iu");
const IN_SOME = new RegExp(`^[^\\p{L}\\d]*${AROUND}(\\d{1,2}|an?|a few) (day|week|month)s?['’]?(?: (?:from now|time))?[ ,.;:!'’]*${AROUND}[^\\p{L}\\d]*$`, "iu");

const DAY = 86_400_000;
const pad = (number) => String(number).padStart(2, "0");
const lastOf = (year, month) => `${year}-${pad(month)}-${new Date(Date.UTC(year, month, 0)).getUTCDate()}`;

/** The first and the last day of one time that a text names: [day or month, season, its year, next month, next year]. */
function span([day, season, year = YEAR, nextMonth, nextYear], now) {
  if (day) return day.length > 7 ? { first: day, last: day } : { first: `${day}-01`, last: lastOf(+day.slice(0, 4), +day.slice(5)) };
  if (/easter/i.test(season)) return EASTER;
  if (season) { const [from, to] = SEASONS[season.toLowerCase()]; return { first: `${year}-${pad(from)}-01`, last: lastOf(+year, to) }; }
  const [thisYear, thisMonth] = now.split("-").map(Number);
  if (nextYear) return { first: `${thisYear + 1}-01-01`, last: `${thisYear + 1}-12-31` };
  return nextMonth ? span([thisMonth === 12 ? `${thisYear + 1}-01` : `${thisYear}-${pad(thisMonth + 1)}`], now) : undefined;
}

/** In plain English, where months are numbers. Between other words "may" and "march" are verbs, so only a capital makes them months there. */
const inPlain = (written) => new PlainEnglish(written.replace(/(?<=\b(?:in|by|from|until|till|before|after|of|during|early|mid|late)[ -])may\b|(?<!\b(?:i|we|you|they|he|she|it|that|this) )\b(?:may(?! (?:be|not|[Ii]|we|you|they|he|she|it)\b)|mar(?:ch)?(?! be\b))\b/g, (one) => one[0].toUpperCase() + one.slice(1))).text;

/**
 * The days that a message names, if it names nothing else: {move_from, move_to}, each only when
 * it says so. Null for every other message.
 *
 * @param {string} written the message, in English
 * @param {string} now the day that it is
 */
export function onlyWhen(written, now = today()) {
  const text = inPlain(written);
  const [, count, unit] = IN_SOME.exec(text) ?? [];
  if (count) {
    const some = /few/.test(count) ? 3 : Number(count) || 1;
    const day = new Date(`${now}T00:00:00Z`);
    if (/month/i.test(unit)) day.setUTCMonth(day.getUTCMonth() + some); else day.setUTCDate(day.getUTCDate() + some * (/week/i.test(unit) ? 7 : 1));
    return { move_from: day.toISOString().slice(0, 10) };
  }
  const hit = ONLY_WHEN.exec(text);
  if (!hit) return null;
  const [one, other] = [span(hit.slice(2, 7), now), span(hit.slice(7, 12), now)];
  if (other) return one.first > other.last ? null : { move_from: one.first, move_to: other.last };
  const way = `${hit[1] ?? ""} ${hit[12] ?? ""}`;
  // Who has to be out "by April" means before it is over, or before it begins. Its first day is right for both.
  if (/\b(?:by|before)\b/i.test(way) && !/\bnot\b/i.test(way)) return { move_to: one.first };
  if (/\b(?:until|till|latest|no later)\b/i.test(way) && !/\bnot\b/i.test(way)) return { move_to: one.last };
  if (/\bafter\b/i.test(way)) return { move_from: one.last };
  return way.trim() || one.first === one.last ? { move_from: one.first } : { move_from: one.first, move_to: one.last };
}

const SOME_TIME = new RegExp(`(?<![\\p{L}\\d-])(?:(from|after|before|by|(?:not|wait|hold on|hang on|stay) (?:before|until|till))\\s+(?:the )?)?(?:(?:very )?(early|start of|beginning of|mid|middle of|late|end of|(?:first|second|1|2) half of|(?:first|1|last) week of)[ -](?:the )?)?${TIME.slice(PART.length)}`, "iu");
/**
 * The days that a question asks for: "Can we move in early March?", "Would the end of April do?" An
 * end that it leaves open is "". Null when it names no time.
 */
export function daysAsked(question, now = today()) {
  const [, way = "", part = "", ...time] = SOME_TIME.exec(inPlain(question)) ?? [];
  const days = time.length ? span(time, now) : undefined;
  if (!days) return null;
  let { first, last } = days;
  // Of a season the early part is its first month, and of a month its first ten days.
  const [from, to] = first.slice(0, 7) === last.slice(0, 7) ? [(day) => `${first.slice(0, 7)}-${day}`, (day) => `${first.slice(0, 7)}-${day}`] : [() => `${last.slice(0, 7)}-01`, () => lastOf(+first.slice(0, 4), +first.slice(5, 7))];
  if (first !== last) {
    if (/early|start|beginning/i.test(part)) last = to("10");
    if (/mid/i.test(part) && first.slice(0, 7) === last.slice(0, 7)) [first, last] = [from("11"), to("20")];
    if (/late|end/i.test(part)) first = from("21");
    if (/half|week/i.test(part) && first.slice(0, 7) === last.slice(0, 7)) {
      if (/^(?:first|1)/i.test(part)) last = to(/half/i.test(part) ? "15" : "07");
      else first = from(/half/i.test(part) ? "16" : "24");
    }
  }
  if (/^(?:before|by)$/i.test(way)) return { first: "", last: first };
  if (/^after$/i.test(way)) return { first: last, last: "" };
  return way ? { first, last: "" } : { first, last };
}

/**
 * What a message says to the ends of the move that the card leaves `open`, as facts: all of it,
 * or one part between commas, as in "no pets, April".
 *
 * @param {string} written
 * @param {string[]} open move_from, move_to or both, among other fields
 */
export function daysIn(written, open) {
  const days = open.filter((field) => field.startsWith("move_"));
  if (!days.length) return [];
  const [quote] = [[written], written.split(/[,.;!?\n]/), written.split(/[,.;!?\n]|\b(?:and|but)\b/i)].map((parts) => parts.filter((part) => onlyWhen(part))).find(({ length }) => length === 1) ?? [];
  if (!quote) return [];
  const when = onlyWhen(quote);
  // "The 15th of June" is the first day for somebody who has named none, and the last one for somebody who has.
  return days.map((field) => ({ field, value: when[field] ?? (days.length === 1 ? Object.values(when)[0] : ""), quote: quote.trim() })).filter(({ value }) => value);
}

/** The same facts with both ends of the move, where a reader has filed only one of the two that code hears in the same words: "in May". */
export function bothEnds(facts, heard) {
  const isDay = ({ field }) => field.startsWith("move_");
  const days = heard.filter(isDay);
  const isHalf = days.length === 2 && days[0].quote === days[1].quote && facts.filter(isDay).length === 1;
  return isHalf ? [...facts.filter((one) => !isDay(one)), ...days] : facts;
}

/**
 * The facts of a message such as "I could also move in May", for a card that has days already: they
 * add to those days and take none away. `leaps` says that days lie between that nobody has named.
 *
 * @param {{from: string|null, to: string|null}} card
 * @param {{field: string, value: string, quote: string}[]} facts
 */
export function moreDays({ from, to }, facts) {
  const [first, last] = ["move_from", "move_to"].map((end) => facts.find(({ field, value }) => field === end && value));
  if (!(from || to) || !first || first.quote !== last?.quote) return { facts, leaps: false };
  const wider = { move_from: from && (first.value < from ? first.value : from), move_to: to && (last.value > to ? last.value : to) };
  return {
    facts: facts.flatMap((one) => (!(one.field in wider) ? [one] : wider[one.field] ? [{ ...one, value: wider[one.field] }] : [])),
    leaps: Boolean((to && Date.parse(first.value) - Date.parse(to) > DAY) || (from && Date.parse(from) - Date.parse(last.value) > DAY)),
  };
}

/** "As soon as possible", "now" and "any time": whoever answers that has no day in mind. */
export const anyDay = (text) => /^[^\p{L}\d]*(?:(?:well|oh|ok(?:ay)?|yes|just|really|(?:i|we)(?:['’](?:m|re|d|ll))?|am|are|would|could|can|want|need|like|hope|to|move|go|swap|at|it|that|the|be|is)[ ,.!]+)*(?:asap|a\.s\.a\.p\.?|(?:as )?soon(?:est|er)?(?: as (?:i can|we can|possible|you can))?(?: the better)?|(?:as )?early as (?:possible|we can|i can)|(?:right|straight) ?away|immediately|now|any ?(?:time|day|date)|whenever|flexible|the (?:sooner|earlier) the better|yesterday|(?:i|we) (?:don['’]?t|do not) (?:mind|care)|no (?:preference|fixed dates?)|it doesn['’]?t matter)(?:[ ,.!'’]+(?:please|really|is fine|will do|works|suits (?:me|us)|for (?:me|us)|thanks?|thank you|if possible|you like|suits|that suits everyone))*[^\p{L}\d]*$/iu.test(text);

/** Words between "we" and the move: "we'd ideally like to", "I really have to". */
const WISHES = "(?:['’](?:d|ll|m|re|ve)|\\s+(?:am|are|would|will|want|need|have|has|must|can|could|may|might|should|hope|hoping|plan|planning|like|love|prefer|looking|aim|aiming|try|trying|to|be|get|really|ideally|definitely|absolutely|probably|preferably|all|both|also|only|just|going|gonna|wanna|gotta|got|ready|able|please))*";
const MOVE = "(?:mov(?:e|ing)|(?:be|get) (?:out|gone)|out|leav(?:e|ing)|swap(?:ping)?)(?:\\s+(?:out|in(?= (?:by|before|after|in|from|during|around|some|any)\\b)|house|home|homes|away|somewhere(?: else)?|elsewhere|from here|of here))*";
/** "We have to be out by April", "I'd like to move some time in spring": the time stands behind the move. */
const MOVES_WHEN = new RegExp(`(?<![\\p{L}])(?:i|we)${WISHES}\\s+${MOVE}\\s+((?:(?:some|any) ?time )?(?:by|before|in|during|after|from|around|over|at)\\b[^.!?;,]{2,60})`, "iu");

/** The ends of the move that somebody names behind the move itself, as facts, where nothing else has read them. */
export function daysOfMove(written) {
  const [, rest = ""] = MOVES_WHEN.exec(written) ?? [];
  const words = rest.split(/(?<=\s)/).slice(0, 8);
  // "By March because of the baby": the time ends where it still is nothing but a time.
  for (let many = words.length; many > 1; many -= 1) {
    const quote = words.slice(0, many).join("").trim();
    const when = /^(?:by|before)\b.*\b(?:or|to|and)\b/i.test(quote) ? null : onlyWhen(quote);
    if (when) return Object.entries(when).map(([field, value]) => ({ field, value, quote }));
  }
  // "May would be ok as well" names a time and nothing else.
  const more = written.replace(/,? ?\b(?:also|too|as well)\b/gi, "");
  const when = more !== written && !/\?\s*$/.test(written) && onlyWhen(more);
  return when ? Object.entries(when).map(([field, value]) => ({ field, value, quote: written.trim() })) : [];
}
