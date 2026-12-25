// "Three bedrooms", files a small model for a text that says "trzema sypialniami". It has read it
// rightly, but nobody wrote its words. So code looks for the same thing in the writer's own ones,
// in the languages that this site knows. What it cannot find there is still dropped.

import { countPattern } from "./counts.js";
import { ABOVE, ANYWHERE, AREA, BALCONY, bare, BEDROOM, BEDROOM_SIGNS, CLOSED, FAMILY, FLIGHT, FLIGHT_SIGNS, FLOORS, FLOORS_FROM_THE_GROUND, GARDEN, GROUND, LIFT, NO_MATTER, OPEN, OUTSIDE, PERSON, PERSON_SIGNS, ROOM, STAIRS_AT_ALL, STOREY, TIME } from "./home-words.js";
import { languageOf } from "./language.js";
import { dayBefore, monthDay } from "./months.js";
import { saysNot } from "./not.js";
import { plainDigits } from "./numbers.js";
import { aboutPermission, forbids, petsIn } from "./pets.js";
import { rentsIn } from "./rents.js";
import { bedroomsIn } from "./rooms.js";
import { around, halvesOf, partsOf } from "./sentences.js";

/** Scripts that write without spaces. There the whole part has to do. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
/** Some words with the three before and the five after them, as [start, end]. A "not" further away is about something else: "bez schodów chyba że jest winda". */
function near(part, { index, 0: hit }) {
  if (UNSPACED.test(hit)) return [0, part.length];
  const [before, after] = [/(?:\S+\s+){0,3}\S*$/u.exec(part.slice(0, index)), /^\S*(?:\s+\S+){0,5}/u.exec(part.slice(index + hit.length))];
  return [before.index, index + hit.length + after[0].length];
}
/** What a part says about something that is there or not: `there` when it names it, `gone` when a "not" stands beside it. */
function thereOrNot(pattern, part, there, gone) {
  const hit = pattern.exec(bare(part));
  if (!hit) return [];
  const [start, end] = near(part, hit);
  return [{ value: saysNot(part.slice(start, end)) && !NO_MATTER.test(part) ? gone : there, start, end }];
}

/** "Dwóch osobnych sypialni", "침실은 두 개" and "спальня одна": a number beside what it counts. Up to `gap` words may stand between them. In "পাঁচজন" the number says `itself` that it counts people. */
const beside = (counted, signs, gap, itself = "(?!)") => [1, 2, 3, 4, 5, 6, 7].map((n) => {
  const [number, thing] = [bare(countPattern(n)), `(?:${OPEN}(?:${counted})${CLOSED}|${signs})`];
  return new RegExp(`(${number})(?:(?:[- ][\\p{L}\\p{M}]+){0,${gap}}?[- ]?${thing}|[间間个個]?(?:独立)?(?:${signs}))|${thing}[은는이가がは]? ?(${number})(?! ?${thing})[개個つ间間]?|(${number})${itself}`, "giu");
});
/** Arabic has a form for two of a thing, and it needs no number. */
const TWO = { bedrooms: /(?:غرفت|[أا]وضت)(?:ا|ي|ان|ين) نوم/u, flights: /(?:طابق|دور)(?:ان|ين)/u };

let numbers;
/** A pattern for each number from one to seven. They are long, so they are made when somebody first asks for them. */
const numberPatterns = () => (numbers ??= [1, 2, 3, 4, 5, 6, 7].map((n) => new RegExp(bare(countPattern(n)), "iu")));
let known;
/** The numbers of bedrooms, people or flights in a part, each with the place of its words. */
function countsIn(what, part) {
  known ??= { bedrooms: beside(BEDROOM, BEDROOM_SIGNS, 2), people: beside(PERSON, PERSON_SIGNS, 1, "(?<=জন)"), flights: beside(FLIGHT, FLIGHT_SIGNS, 0) };
  const plain = bare(plainDigits(part));
  // "Un piso de dos dormitorios" has two bedrooms and not one.
  const another = (hit, i) => { const rest = hit[0].replace(hit.slice(1).find(Boolean), " "); return numberPatterns().some((number, k) => k !== i && number.test(rest)); };
  const found = known[what].flatMap((pattern, i) => [...plain.matchAll(pattern)].filter((hit) => !another(hit, i)).map((hit) => ({ value: i + 1, start: hit.index, end: hit.index + hit[0].length })));
  const two = TWO[what]?.exec(part);
  return two ? [...found, { value: 2, start: two.index, end: two.index + two[0].length }] : found;
}

const whole = (part, value) => ({ value, start: 0, end: part.length });
const named = (pattern, part, value) => { const hit = pattern.exec(bare(plainDigits(part))); return hit ? [{ value, start: hit.index, end: hit.index + hit[0].length }] : []; };

/** How many flights of stairs lead to the floor that some words name, in the languages where the first floor is the ground. */
export function flightsTo(text) {
  const plain = bare(plainDigits(text));
  const found = FLOORS_FROM_THE_GROUND.flatMap((floor, flights) => (floor.test(plain) ? [flights] : []));
  return found.length === 1 ? found[0] : undefined;
}

const FLOOR_WORD = new RegExp(`${OPEN}(?:${STOREY}|${FLIGHT})|${FLIGHT_SIGNS}`, "iu");
function stairsIn(part) {
  if (FLOOR_WORD.test(bare(part)) && ANYWHERE.test(bare(part))) return [whole(part, 9)];
  const counts = countsIn("flights", part);
  if (counts.length && ABOVE.test(bare(part))) return counts;
  const from = [...FLOORS_FROM_THE_GROUND.flatMap((floor, flights) => named(floor, part, flights)), ...named(GROUND, part, 0)];
  if (from.length) return from;
  // In "nie dam rady chodzić po schodach" the "not" stands far away. It can be about nothing else, unless there is a lift too.
  const never = STAIRS_AT_ALL.test(bare(part)) && !LIFT.test(bare(part)) && saysNot(part) && !NO_MATTER.test(part);
  const none = never ? [whole(part, 0)] : thereOrNot(STAIRS_AT_ALL, part, null, 0).filter(({ value }) => value === 0);
  return [...FLOORS.flatMap((floor, i) => named(floor, part, i + 1)), ...counts, ...none];
}

/** Whether somebody has pets, or whether a landlord allows them. "Pets are banned here" does not say that there is one. */
function petsOf(part, half) {
  const said = petsIn(part);
  if (!said) return [];
  const no = said === "no" || forbids(part);
  return half === "home" ? (aboutPermission(part) || forbids(part) ? [whole(part, !no)] : []) : no && (aboutPermission(part) || forbids(part)) ? [] : [whole(part, !no)];
}

/** What a part of a sentence says about each topic. */
const SAID = {
  beds: (part) => [...countsIn("bedrooms", part), ...bedroomsIn(part).map((n) => whole(part, n))],
  people: (part) => countsIn("people", part),
  stairs: stairsIn,
  lift: (part) => thereOrNot(LIFT, part, true, false),
  pets: petsOf,
  outdoor: (part) => [...thereOrNot(GARDEN, part, "garden", "none"), ...thereOrNot(BALCONY, part, "balcony", "none")],
  rent: (part) => rentsIn(part).flatMap(({ rent, amount, start, end }) => [rent, Math.round(amount)].map((value) => ({ value, start, end }))),
  areas: (part) => (AREA.test(part) && ANYWHERE.test(bare(part)) ? [whole(part, "any")] : []),
  move_from: (part) => [monthDay(part)].filter(Boolean).map((day) => whole(part, day)),
  move_to: (part) => [monthDay(part, true), dayBefore(part)].filter(Boolean).map((day) => whole(part, day)),
};
/** Topics with a yes and a no. There the words must not say both. */
const YES_OR_NO = ["lift", "pets", "outdoor"];

/**
 * The words in which a text says that a field has this value, or "". Words that clearly speak of
 * the other home do not count. Without such a sign the first ones count for the home that somebody
 * has now, and the last ones for the next.
 *
 * @param {string} field a field of the card
 * @param {*} value its value, as the card holds it, or "any" for the areas
 * @param {string} text what somebody has written, in any language
 */
export function theirWords(field, value, text) {
  const source = String(text ?? "").normalize("NFC");
  const topic = field.replace(/^(?:home|want)_|_(?:min|max|ok)$/g, "");
  const half = /^(?:home|want)(?=_)/.exec(field)?.[0] ?? "";
  if (!Object.hasOwn(SAID, topic)) return "";
  // "We can pay" has the verb of a home and means a wish, so for money the verbs do not count.
  const said = halvesOf(source).filter((one) => !half || topic === "rent" || !one.half || one.half === half)
    .flatMap(({ part, at }) => SAID[topic](part, half).map((one) => ({ value: one.value, words: source.slice(at + one.start, at + one.end).trim() })));
  const isSo = (one) => (field === "want_outdoor" ? (one.value !== "none") === value : one.value === value);
  const found = YES_OR_NO.includes(topic) ? [said.at(half === "want" ? -1 : 0)].filter((one) => one && isSo(one)) : said.filter(isSo);
  return found.at(half === "want" ? -1 : 0)?.words ?? "";
}

const BEDS = new RegExp(`${OPEN}(?:${BEDROOM})${CLOSED}|${BEDROOM_SIGNS}`, "iu");
const FLOOR = new RegExp(`${OPEN}(?:${FLIGHT}|${STOREY})${CLOSED}|${FLIGHT_SIGNS}|${OPEN}(?:upstairs|downstairs|basement|bungalow|climb|step-free|level access)`, "iu");
const PEOPLE = new RegExp(`${OPEN}(?:${PERSON})${CLOSED}|${PERSON_SIGNS}`, "iu");
/** "Since August" is over. */
const SINCE = /(?<!\p{L})(?:since|seit|depuis|sinds|sedan|siden) /iu;
const says = (...patterns) => (part) => { const plain = bare(plainDigits(part)); return patterns.some((one) => one.test(plain)); };
/** Whether the words of a part of a sentence name a topic at all. */
const NAMES = {
  beds: (part) => says(BEDS, ROOM)(part) || bedroomsIn(part).length > 0,
  people: says(PEOPLE, FAMILY),
  stairs: says(FLOOR, GROUND, STAIRS_AT_ALL, LIFT, ...FLOORS_FROM_THE_GROUND),
  lift: says(LIFT),
  outdoor: says(GARDEN, BALCONY, OUTSIDE),
  pets: (part) => petsIn(part) !== undefined,
  rent: (part) => rentsIn(part).length > 0,
  areas: says(AREA),
  date: (part) => (monthDay(part) !== undefined || says(TIME, /(?<!\d)\d{1,2}[./]\d{1,2}(?!\d)/)(part)) && !SINCE.test(part),
};
const COUNTED = ["beds", "stairs", "people"];
const countsSomething = (words) => { const plain = bare(plainDigits(words)); return numberPatterns().some((number) => number.test(plain)); };

/** Whether some words hold what a question about a field asks for, in any language: "Bir" tells how many bedrooms, and "£96 la semana" what the rent is. */
export function answersIt(field, words) {
  const topic = field.replace(/^(?:home|want)_|_(?:min|max|ok)$/g, "");
  return COUNTED.includes(topic) ? countsSomething(words) || NAMES[topic](words) : topic === "rent" && rentsIn(words).length > 0;
}

/**
 * Do these words speak of the field at all? A small model that wants to fill in the whole form
 * takes any words: "the area doesn't matter" as a no to a lift, or "it is very small for us" as
 * the number of stairs. In a language that this site does not know, nobody can tell, so it is true.
 *
 * @param {string} field a field of the card
 * @param {string} quote words that stand in the text
 * @param {string} text what somebody has written
 */
export function isAbout(field, quote, text) {
  const topic = field.startsWith("move_") ? "date" : field.replace(/^(?:home|want)_|_(?:min|max|ok)$/g, "");
  if (!Object.hasOwn(NAMES, topic) || topic === "rent" || topic === "areas") return true;
  const source = String(text).normalize("NFC");
  const parts = partsOf(source);
  // How many live there stands in the words themselves. The "one" of "I have one with two bedrooms" is a home.
  const places = topic === "people" && /\s/.test(quote) ? [[{ part: quote, at: source.indexOf(quote) }]] : around(quote, source, parts);
  if (!places.length || places.some((some) => some.some(({ part }) => NAMES[topic](part)))) return true;
  const others = Object.keys(NAMES).filter((other) => other !== topic);
  const namesAnother = (part) => others.some((other) => NAMES[other](part));
  if (places.every((some) => some.some(({ part }) => namesAnother(part)))) return false;
  // "Two will do" may well be about the bedrooms of the sentence before.
  if (COUNTED.includes(topic) && countsSomething(quote)) return true;
  // "Pets are allowed, but we have none": what stands before tells what there is none of.
  const before = places.map(([first]) => parts.filter(({ at }) => at < first.at).findLast(({ part }) => NAMES[topic](part) || namesAnother(part)));
  return (YES_OR_NO.includes(topic) && before.some((one) => one && NAMES[topic](one.part))) || languageOf(text) === "und";
}
