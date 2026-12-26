// The cells of a landlord's sheet, the way people fill them in: "Ground", "2+", "2 adults 1 child".
// Each reader gives back what a card can take, or undefined when a cell says something else as
// well. The kit names such a cell, and nobody has to find out later what a program has guessed.

import { FIELDS } from "./swap-card.js";

/** The most bedrooms that a card can hold. "2 or more" goes that far. */
const MANY = FIELDS.want_beds_max.max;

/** The floor of a home in words. Each floor above the ground is a flight of stairs. */
const FLOORS = { g: 0, gf: 0, ground: 0, no: 0, none: 0, first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6 };
export const floorIn = (cell) => String(FLOORS[cell.toLowerCase().replace(/ ?(?:floor|stairs|only)\b/g, "").trim()] ?? cell);

const NUMBERS = { studio: 0, bedsit: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const inDigits = (cell) => cell.toLowerCase().replace(/\bbed-sit/g, "bedsit").replace(/\b(?:studio|bedsit|one|two|three|four|five|six)\b/g, (word) => NUMBERS[word]);
/** Words that only say that rooms or homes are meant. */
const ROOMS = /[ -]?(?:(?:double|single|twin) )?(?:bed ?rooms?|beds?|brs?|b|doubles?|singles?|flats?|houses?|homes?|propert(?:y|ies))\b\.?/g;
/** Excel takes "2-3" for a day and writes "02-Mar". */
const MONTH = /(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/;
const OR_MORE = /^\d ?(?:\+|plus|or (?:more|bigger|larger|above)|and (?:up|above|over)|min(?:imum|\.)?)$|^(?:at least|min(?:imum|\.)?(?: of)?|from|no (?:less|fewer) than) ?\d$/;
const OR_LESS = /^(?:up to|at most|max(?:imum|\.)?(?: of)?|no more than) ?\d$|^\d ?(?:or (?:less|fewer|smaller)|max(?:imum|\.)?)$/;
/** "2B4P" is a home with two bedrooms for four people. */
const FOR_PEOPLE = /^(\d) ?b(?:ed)?\w* ?\d+ ?p/;

/**
 * The fewest and the most bedrooms in a cell: "2-3", "2 or 3", "2+", "at least 2", "up to 3" or
 * "any". A plain "2" says nothing of the most, which is null then.
 *
 * @returns {[number|null, number|null]|undefined}
 */
export function bedsIn(cell) {
  const whole = inDigits(cell).trim();
  const said = whole.replace(FOR_PEOPLE, "$1").replace(ROOMS, "").replace(/\s+/g, " ").trim();
  if (/^any\b/.test(said)) return [0, MANY];
  const [n, next, ...more] = (said.match(/\d+/g) ?? []).map(Number);
  // "1 double, 1 single" is no range.
  if (n === undefined || more.length || (next !== undefined && /double|single|twin/.test(whole))) return undefined;
  if (next !== undefined) return /^\d ?(?:-|–|\/|,|&|to|or|and) ?\d$/.test(said) ? [Math.min(n, next), Math.max(n, next)] : undefined;
  return OR_MORE.test(said) ? [n, MANY] : OR_LESS.test(said) ? [null, n] : /^\d+$/.test(said) ? [n, null] : undefined;
}

/** The one number in a cell, such as the bedrooms of a home: "2 bed flat", "3 (1 double)" or "2B4P". */
export function roomsIn(cell) {
  const said = inDigits(cell).replace(/\([^)]*\)/g, " ").trim();
  const [n, next] = said.match(/\d+/g) ?? [];
  if (n === undefined || MONTH.test(said)) return undefined;
  return next === undefined || FOR_PEOPLE.test(said) ? n : undefined;
}

const PERSON = "(?:adults?|child(?:ren)?|kids?|teen(?:ager)?s?|bab(?:y|ies)|people|persons?|[ac])";
const HEADS = new RegExp(`^\\d+ ?${PERSON}?(?:(?: ?(?:,|\\+|&|and) ?| )\\d+ ?${PERSON})+$|^\\d+(?: ?\\+ ?\\d+)+$`);
/** How many people a cell counts: "3", or "2 adults, 1 child" together. */
export function peopleIn(cell) {
  const said = inDigits(cell).replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  const numbers = said.match(/\d+/g) ?? [];
  if (numbers.length < 2) return numbers[0];
  return HEADS.test(said) ? String(numbers.reduce((sum, one) => sum + Number(one), 0)) : undefined;
}

/** What a heading says about its rents: by the "week", by the "month", or "" when it leaves that open. */
export const rentUnit = (heading) => (/week|(?:^|[^a-z])p[./ ]?w(?![a-z])/i.test(heading) ? "week" : /month|(?:^|[^a-z])p[./ ]?(?:c[./ ]?)?m(?![a-z])/i.test(heading) ? "month" : "");

/** What nobody should be able to read on a public list. */
const PRIVATE = [
  ["an email address", /[^\s@]+@[^\s@]+\.\p{L}{2}/u],
  ["a phone number", /(?<![\d£.])(?:\+|0)\d(?:[ ()-]{0,2}\d){8,12}(?!\d)/],
  ["a postcode", /\b[A-Z]{1,2}\d[A-Z\d]? ?\d(?!nd\b|rd\b|st\b|th\b)[ABD-HJLNP-UW-Z]{2}\b/i],
  ["an address", /\b\d{1,4}[a-z]?,? (?:\p{Lu}[\p{L}'’.]*,? ){1,3}(?:Street|St|Road|Rd|Lane|Ln|Avenue|Ave|Close|Court|Ct|Drive|Dr|Way|Place|Terrace|Crescent|Gardens|Grove|Row|Square|Walk|Mews)\b/u],
];
/** What a text for the public gives away, such as "a phone number", or "". A name looks like any other word, so nobody can find those. */
export const privateIn = (text) => PRIVATE.find(([, looks]) => looks.test(text))?.[0] ?? "";
