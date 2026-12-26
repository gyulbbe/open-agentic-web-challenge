// "Three bedrooms", files a small model for a text that says "trzema sypialniami". It has read it
// rightly, but nobody wrote its words. So code looks for the same thing in the writer's own ones,
// in the languages that this site knows. What it cannot find there is still dropped.

import { countPattern } from "./counts.js";
import { ABOVE, ANYWHERE, AREA, BALCONY, bare, BEDROOM, BEDROOM_SIGNS, CLOSED, FAMILY, FLIGHT, FLIGHT_SIGNS, FLOORS_FROM_THE_GROUND, GARDEN, GROUND, LIFT, NO_MATTER, OPEN, ORDINALS, OTHER_STOREYS, OUTSIDE, PERSON, PERSON_SIGNS, RELIES, ROOM, STAIRS_AT_ALL, STOREY, STOREYS, TIME } from "./home-words.js";
import { languageOf } from "./language.js";
import { dayBefore, fromOrUntil, monthDay, namesOneMonth } from "./months.js";
import { saysNot } from "./not.js";
import { plainDigits } from "./numbers.js";
import { aboutPermission, forbids, petsIn, reasonsIn } from "./pets.js";
import { remember } from "./remember.js";
import { rentsIn } from "./rents.js";
import { bedroomsIn, namesBedrooms } from "./rooms.js";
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

/** "I don't want to depend on a lift" turns one down, and "I depend on a lift because I can't climb" does not. */
export const reliesOnNone = (words) => reasonsIn(words).some(({ said }) => [LIFT, RELIES].every((one) => one.test(bare(said))) && saysNot(said));

let numbers;
/** A pattern for each number from one to seven. They are long, so they are made when somebody first asks for them. */
const numberPatterns = () => (numbers ??= [1, 2, 3, 4, 5, 6, 7].map((n) => new RegExp(bare(countPattern(n)), "giu")));
/** These patterns look for all places, so `test` would go on behind the last one. */
const stands = (pattern, plain) => plain.search(pattern) >= 0;
/** Whether a number stands in some words, in any language: 4 in "somos cuatro" and in "4 osoby". */
export const holdsNumber = (words, n) => stands(numberPatterns()[n - 1] ?? new RegExp(`(?<!\\d)${n}(?!\\d)`), bare(plainDigits(words)));
/** How many of the numbers from one to seven stand in some words. */
const numbersIn = (words) => { const plain = bare(plainDigits(words)); return numberPatterns().filter((number) => stands(number, plain)).length; };

const placesOf = (pattern, plain) => [...plain.matchAll(pattern)].map(({ index, 0: hit }) => ({ start: index, end: index + hit.length }));
const counted = (names, signs) => new RegExp(`${OPEN}(?:${names})${CLOSED}|${signs}`, "giu");
/** What stands between a number and the thing behind it: up to `gap` words, or a Chinese word for the things that somebody counts. */
const upTo = (gap) => new RegExp(`^(?:(?:[- ][\\p{L}\\p{M}]+){0,${gap}}[- ]?|[间間个個]?(?:独立)?)$`, "u");
/** What is counted, and what may stand between it and its number: "dwóch osobnych sypialni". In "পাঁচজন" the number says `itself` that it counts people. Arabic has a form for `two` of a thing, which needs no number. */
const COUNTED = {
  bedrooms: { things: counted(BEDROOM, BEDROOM_SIGNS), between: upTo(2), two: /(?:غرفت|[أا]وضت)(?:ا|ي|ان|ين) نوم/u },
  people: { things: counted(PERSON, PERSON_SIGNS), between: upTo(1), itself: /জন$/u },
  flights: { things: counted(FLIGHT, FLIGHT_SIGNS), between: upTo(0), two: /(?:طابق|دور)(?:ان|ين)/u },
};
/** What stands between a thing and the number behind it: "спальня одна", "침실은 두 개". */
const BEHIND = /^[은는이가がは]? ?$/u;

/**
 * The numbers of bedrooms, people or flights in a part, each with the place of its words. One
 * pattern for all numbers beside all things, in so many languages, keeps a browser busy for
 * seconds. So this finds the numbers and the things first, and then looks at what lies between.
 */
function countsIn(what, part) {
  const { things: pattern, between, two: pair, itself } = COUNTED[what];
  const plain = bare(plainDigits(part));
  const things = placesOf(pattern, plain);
  const found = numberPatterns().flatMap((number, i) => {
    let done = 0;
    return placesOf(number, plain).flatMap(({ start, end }) => {
      const next = things.some((one) => one.start === end || (one.start === end + 1 && plain[end] === " "));
      const before = next ? undefined : things.findLast((one) => one.start >= done && one.end <= start && BEHIND.test(plain.slice(one.end, start)));
      const behind = things.find((one) => one.start >= end && between.test(plain.slice(end, one.start)));
      // "Vyumba viwili vya kulala": in Swahili the number stands inside the name.
      const within = things.find((one) => one.start < start && one.end > end);
      const place = within ? { start: within.start, end: within.end } : before ? { start: before.start, end: end + /^[개個つ间間]?/u.exec(plain.slice(end))[0].length } : behind ? { start, end: behind.end } : itself?.test(plain.slice(start, end)) ? { start, end } : null;
      if (!place) return [];
      done = place.end;
      // "Un piso de dos dormitorios" has two bedrooms and not one.
      const others = `${plain.slice(place.start, start)} ${plain.slice(end, place.end)}`;
      return numberPatterns().some((other, k) => k !== i && stands(other, others)) ? [] : [{ value: i + 1, ...place }];
    });
  });
  const two = pair?.exec(part);
  return two ? [...found, { value: 2, start: two.index, end: two.index + two[0].length }] : found;
}

/** The floors that a part names by their number, counted as Britain does: "trzecie piętro", "piano terzo". */
function floorsIn(part) {
  const plain = bare(plainDigits(part));
  const storeys = placesOf(STOREYS, plain);
  return ORDINALS.flatMap((ordinal, i) => placesOf(ordinal, plain).flatMap(({ start, end }) => {
    const [behind, before] = [storeys.find((one) => one.start > end && /^ (?:al |a )?$/.test(plain.slice(end, one.start))), storeys.find((one) => one.end < start && /^(?: al| ya|\u200cی)? $|^ ה-$/.test(plain.slice(one.end, start)))];
    return behind ? [{ value: i + 1, start, end: behind.end }] : before ? [{ value: i + 1, start: before.start, end }] : [];
  }));
}

const whole = (part, value) => ({ value, start: 0, end: part.length });
const named = (pattern, part, value) => { const hit = pattern.exec(bare(plainDigits(part))); return hit ? [{ value, start: hit.index, end: hit.index + hit[0].length }] : []; };

/** How many flights of stairs lead to the floor that some words name in another language than English, and undefined when they name none, or more than one: "im ersten oder zweiten Stock". "Первый этаж" is the ground, and "πρώτος όροφος" is not. */
export function flightsTo(text) {
  const plain = bare(text);
  const names = ORDINALS.filter((one) => placesOf(one, plain).some(({ start, end }) => /\p{L}/u.test(plain.slice(start, end))));
  if (names.length > 1) return undefined;
  // Two words are often too few to tell a language, and then this takes them for English.
  const english = languageOf(text) === "en";
  if (english && ENGLISH_FLOOR.test(plain)) return undefined;
  const heard = new Set((english ? [...fromTheGround(text), ...floorsIn(text), ...countsIn("flights", text)] : stairsIn(text)).map(({ value }) => value));
  return heard.size === 1 ? [...heard][0] : undefined;
}

/** The number of bedrooms in some words of another language than English, and undefined when they hold another number too: "2 spálne, hľadám 3". With `any`, the other number does not matter. */
export function bedroomsTold(words, any = false) {
  const told = languageOf(words) === "en" ? new Set() : new Set(countsIn("bedrooms", words).map(({ value }) => value));
  return told.size === 1 && (any || numbersIn(words) < 2) ? [...told][0] : undefined;
}

/** The floors that a part names by their number, where the first one is the ground. */
const fromTheGround = (part) => FLOORS_FROM_THE_GROUND.flatMap((floor, flights) => named(floor, part, flights));
const ENGLISH_FLOOR = /(?<!\p{L})(?:floors?|flights?|storeys?|stor(?:y|ies)|stairs|steps|lift|first|second|third|fourth|fifth|\d(?:st|nd|rd|th))(?!\p{L})/iu;
const FLOOR_WORD = new RegExp(`${OPEN}(?:${STOREY}|${FLIGHT})|${FLIGHT_SIGNS}`, "iu");
function stairsIn(part) {
  if ((FLOOR_WORD.test(bare(part)) || OTHER_STOREYS.test(bare(part))) && ANYWHERE.test(bare(part))) return [whole(part, 9)];
  const counts = countsIn("flights", part);
  if (counts.length && ABOVE.test(bare(part))) return counts;
  const from = [...fromTheGround(part), ...named(GROUND, part, 0)];
  if (from.length) return from;
  // "爬楼梯没关系": whoever does not mind the stairs takes any floor.
  if (STAIRS_AT_ALL.test(bare(part)) && NO_MATTER.test(part) && saysNot(part) && !LIFT.test(bare(part)) && !counts.length) return [whole(part, 9)];
  // In "nie dam rady chodzić po schodach" the "not" stands far away. It can be about nothing else, unless there is a lift too.
  const never = STAIRS_AT_ALL.test(bare(part)) && !LIFT.test(bare(part)) && saysNot(part) && !NO_MATTER.test(part);
  // "Dos pisos por la escalera y no hay ascensor": where somebody counts the flights, the "not" is about the lift.
  const none = never ? [whole(part, 0)] : counts.length ? [] : thereOrNot(STAIRS_AT_ALL, part, null, 0).filter(({ value }) => value === 0);
  return [...floorsIn(part), ...counts, ...none];
}

/** Whether somebody has pets, or whether a landlord allows them. "Pets are banned here" does not say that there is one. */
function petsOf(part, half) {
  return reasonsIn(part).flatMap(({ said, at }) => {
    const heard = petsIn(said);
    if (!heard) return [];
    const [no, rule] = [heard === "no" || forbids(said), aboutPermission(said) || forbids(said)];
    const one = { value: !no, start: at, end: at + said.length };
    return half === "home" ? (rule ? [one] : []) : no && rule ? [] : [{ ...one, rule }];
  });
}

/** "from" or "until" for a part with one day in it: "ab Mai" names no last day. "Ab Mai bis Juli" names both. */
const oneEnd = (part) => (namesOneMonth(part) ? fromOrUntil(part) : "");

/** What a part of a sentence says about each topic. */
const SAID = {
  // "Trei camere" are three rooms, and two of them are bedrooms.
  beds: (part) => { const rooms = bedroomsIn(part); return [...countsIn("bedrooms", part).filter(({ value }) => !rooms.length || rooms.includes(value)), ...rooms.map((n) => whole(part, n))]; },
  people: (part) => countsIn("people", part),
  stairs: stairsIn,
  lift: (part) => (reliesOnNone(part) ? [whole(part, false)] : thereOrNot(LIFT, part, true, false)),
  pets: petsOf,
  outdoor: (part) => [...thereOrNot(GARDEN, part, "garden", "none"), ...thereOrNot(BALCONY, part, "balcony", "none")],
  rent: (part) => rentsIn(part).flatMap(({ rent, amount, start, end }) => [rent, Math.round(amount)].map((value) => ({ value, start, end }))),
  areas: (part) => (AREA.test(part) && ANYWHERE.test(bare(part)) ? [whole(part, "any")] : []),
  move_from: (part) => (oneEnd(part) === "until" ? [] : [monthDay(part)]).filter(Boolean).map((day) => whole(part, day)),
  move_to: (part) => (oneEnd(part) === "from" ? [] : [monthDay(part, true), dayBefore(part)]).filter(Boolean).map((day) => whole(part, day)),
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
  // "We can pay" has the verb of a home and means a wish, so for money the verbs do not count. Nor do they for "we have a dog", who comes along.
  const said = halvesOf(source).filter((one) => !half || topic === "rent" || field === "want_pets" || !one.half || one.half === half)
    .flatMap(({ part, at }) => SAID[topic](part, half).map((one) => ({ value: one.value, rule: one.rule, words: source.slice(at + one.start, at + one.end).trim() })))
    // "We have a cat, and pets are allowed here": the cat is theirs, and the rest is a rule.
    .filter(({ rule }, _, all) => !rule || all.every((one) => one.rule));
  const isSo = (one) => (field === "want_outdoor" ? (one.value !== "none") === value : one.value === value);
  const found = YES_OR_NO.includes(topic) ? [said.at(half === "want" ? -1 : 0)].filter((one) => one && isSo(one)) : said.filter(isSo);
  return found.at(half === "want" ? -1 : 0)?.words ?? "";
}

const FLOOR = new RegExp(`${OPEN}(?:${FLIGHT}|${STOREY})${CLOSED}|${FLIGHT_SIGNS}|${OPEN}(?:upstairs|downstairs|basement|bungalow|climb(?!\\p{L}* (?:all )?(?:over|the walls))|step-free|level access)`, "iu");
/** "Since August" is over. */
const SINCE = /(?<!\p{L})(?:since|seit|depuis|sinds|sedan|siden) /iu;
const says = (...patterns) => (part) => { const plain = bare(plainDigits(part)); return patterns.some((one) => stands(one, plain)); };
/** Whether the words of a part of a sentence name a topic at all. */
const NAMES = Object.fromEntries(Object.entries({
  beds: (part) => says(COUNTED.bedrooms.things, ROOM)(part) || namesBedrooms(part) || bedroomsIn(part).length > 0,
  people: says(COUNTED.people.things, FAMILY),
  stairs: says(FLOOR, OTHER_STOREYS, GROUND, STAIRS_AT_ALL, LIFT, ...FLOORS_FROM_THE_GROUND),
  lift: says(LIFT),
  outdoor: says(GARDEN, BALCONY, OUTSIDE),
  pets: (part) => petsIn(part) !== undefined,
  rent: (part) => rentsIn(part).length > 0,
  areas: says(AREA, ANYWHERE),
  // "Haftada 120" is a rent by the week.
  date: (part) => (monthDay(part) !== undefined || (says(TIME, /(?<!\d)\d{1,2}[./]\d{1,2}(?!\d)|\d{4}-\d\d/)(part) && !rentsIn(part).length)) && !SINCE.test(part),
}).map(([topic, names]) => [topic, remember(names)]));
/** Topics with a number. */
const HOW_MANY = ["beds", "stairs", "people"];
/** Whether some words name stairs or a floor, whatever they say of a lift. */
export const namesStairs = says(FLOOR, OTHER_STOREYS, GROUND, STAIRS_AT_ALL, ...FLOORS_FROM_THE_GROUND);
/** "Bez windy" tells that there is no lift, and not how many stairs there are or may be. */
export const onlyNoLift = (words) => NAMES.lift(words) && saysNot(words) && !namesStairs(words);

/** Whether some words hold what a question about a field asks for, in any language: "Bir" tells how many bedrooms, and "£96 la semana" what the rent is. */
export function answersIt(field, words) {
  const topic = field.replace(/^(?:home|want)_|_(?:min|max|ok)$/g, "");
  return HOW_MANY.includes(topic) ? numbersIn(words) > 0 || NAMES[topic](words) : topic === "rent" && rentsIn(words).length > 0;
}

const topicOf = (field) => (field.startsWith("move_") ? "date" : field.replace(/^(?:home|want)_|_(?:min|max|ok)$/g, "").replace(/^area$/, "areas"));

/** Do these words name another topic than that of the field, and not its own? "One flight at most" is neither a rent nor a number of bedrooms. */
export function isAboutAnother(field, words) {
  const topic = topicOf(field);
  return Object.hasOwn(NAMES, topic) && !NAMES[topic](words) && Object.keys(NAMES).some((other) => ![topic, "people"].includes(other) && NAMES[other](words));
}

/** Whether a number alone counts something else than people where it stands: the "one" of "one bedroom would suit me", or the "1" of "l'1 de març". */
function countsAnother(number, part) {
  if (/^\d{1,2}$/.test(number) && monthDay(part) !== undefined) return true;
  const beside = (what) => countsIn(what, part).some(({ start, end }) => part.slice(start, end).toLowerCase().includes(number.toLowerCase()));
  return !beside("people") && (beside("bedrooms") || beside("flights"));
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
  const topic = topicOf(field);
  if (!Object.hasOwn(NAMES, topic)) return true;
  // Any words may tell of an area, "near my mother", or of money.
  if (topic === "rent" || topic === "areas") return !isAboutAnother(field, quote);
  const source = String(text).normalize("NFC");
  const parts = partsOf(source);
  // How many live there stands in the words themselves. The "one" of "I have one with two bedrooms" is a home.
  const places = topic === "people" && /\s/.test(quote) ? [[{ part: quote, at: source.indexOf(quote) }]] : around(quote, source, parts);
  if (topic === "people" && places.length && !/\s/.test(quote.trim()) && places.every((some) => some.some(({ part }) => countsAnother(quote.trim(), part)))) return false;
  if (!places.length || places.some((some) => some.some(({ part }) => NAMES[topic](part)))) return true;
  const others = Object.keys(NAMES).filter((other) => other !== topic);
  const namesAnother = (part) => others.some((other) => NAMES[other](part));
  if (places.every((some) => some.some(({ part }) => namesAnother(part)))) return false;
  // "Two will do" may well be about the bedrooms of the sentence before.
  if (HOW_MANY.includes(topic) && numbersIn(quote)) return true;
  // "Pets are allowed, but we have none": what stands before tells what there is none of.
  const before = places.map(([first]) => parts.filter(({ at }) => at < first.at).findLast(({ part }) => NAMES[topic](part) || namesAnother(part)));
  return (YES_OR_NO.includes(topic) && before.some((one) => one && NAMES[topic](one.part))) || languageOf(text) === "und";
}
