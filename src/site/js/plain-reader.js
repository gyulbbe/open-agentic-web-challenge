// Reads simple English about a home with patterns. The demo voice reads with it, so that
// people without a model can still type their own words. It also gives a second opinion when
// a small model copies the right words but writes no usable value. A real model reads more.

import { FIELDS } from "../lib/swap-card.js";

const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const N = "(\\d+|one|two|three|four|five|six)";
const AREA = "(harbour|ropewalks|canalside|millrace|northgate|hill)";
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const FLOORS = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
const number = (text) => COUNT[text.toLowerCase()] ?? Number(text);
const rule = (field, pattern, value) => ({ field, pattern: new RegExp(pattern, "i"), value: typeof value === "function" ? value : () => value });

/** The day a month name stands for: its first day, or its last after "end of". */
function dayOf(day, month, end) {
  const at = MONTHS.indexOf(month.toLowerCase()) + 1;
  const last = new Date(Date.UTC(2027, at, 0)).getUTCDate();
  return `2027-${String(at).padStart(2, "0")}-${String(day ? Number(day) : end ? last : 1).padStart(2, "0")}`;
}

const ALWAYS = [
  rule("home_number", "\\b((?:HR|MC|SB|CQ)-\\d{2})\\b", (m) => m[1].toUpperCase()),
  rule("people", `${N} of us|${N} people`, (m) => number(m[1] || m[2])),
  rule("people", `${N} adults?(?:,? (?:and |with )?${N} (?:children|child|kids?))?`, (m) => number(m[1]) + (m[2] ? number(m[2]) : 0)),
  rule("people", "\\b(?:it's |its )?just me\\b|on my own|\\bi live alone", 1),
  rule("want_pets", "pets must be allowed|(?:the|my|our|a) (?:cat|dog) (?:comes|is coming)(?: too)?", "yes"),
  rule("move_from", `from (?:the )?(\\d{1,2})?(?:st|nd|rd|th)?(?: of)? ?(${MONTHS.join("|")})`, (m) => dayOf(m[1], m[2], false)),
  rule("move_to", `(?:until|till|to) (?:the )?(end of )?(\\d{1,2})?(?:st|nd|rd|th)?(?: of)? ?(${MONTHS.join("|")})`, (m) => dayOf(m[2], m[3], !m[2])),
];

const HOME = [
  rule("home_beds", `${N}[ -]?bed(?:room)?s?`, (m) => number(m[1])),
  rule("home_lift", "(?:with|there is|there's|by) (?:a )?lift|lift to the door", "yes"),
  rule("home_stairs", "(?:with|there is|there's|by) (?:a )?lift|lift to the door", 0),
  rule("home_stairs", `${N} flights?(?: of stairs)? up`, (m) => number(m[1])),
  rule("home_stairs", "ground floor|no steps|step-free", 0),
  rule("home_stairs", "(first|second|third|fourth|fifth) floor", (m) => FLOORS[m[1].toLowerCase()]),
  rule("home_lift", "no lift", "no"),
  rule("home_area", `(?:in|on|by|near) (?:the )?${AREA}`, (m) => m[1]),
  rule("home_rent", "£\\s?(\\d{2,4})(?: a month| pcm| per month)?", (m) => m[1]),
  rule("home_pets", "no pets|pets (?:are )?not allowed", "no"),
  rule("home_pets", "pets (?:are )?(?:allowed|ok|welcome|fine)", "yes"),
  rule("home_outdoor", "garden|balcony", (m) => m[0].toLowerCase()),
];

const WANT = [
  rule("want_beds_max", `${N}(?: (?:to|or) ${N})?[ -]?bed(?:room)?s?`, (m) => number(m[2] || m[1])),
  rule("want_beds_min", `${N}(?: (?:to|or) ${N})?[ -]?bed(?:room)?s?`, (m) => number(m[1])),
  rule("want_stairs_max", `up to ${N} flights?|${N} flights?(?: of stairs)? (?:at most|max|is (?:fine|ok))`, (m) => number(m[1] || m[2])),
  rule("want_stairs_max", "\\bno (?:stairs|steps)\\b|step-free|ground floor", 0),
  rule("want_stairs_max", "any floor|stairs (?:don't|do not) (?:matter|bother)", 9),
  rule("want_lift_ok", "\\bno lift\\b", "no"),
  rule("want_lift_ok", "a lift is (?:fine|ok|good)|(?:or|with) a lift", "yes"),
  rule("want_rent_max", "(?:up to|at most|no more than) £\\s?(\\d{2,4})|£\\s?(\\d{2,4}) (?:at most|max|tops)", (m) => m[1] || m[2]),
  rule("want_outdoor", "somewhere to sit outside|outside space|with a (?:garden|balcony)", "yes"),
];

/** Answers to the page's own questions can be short: "3", "Harbour", "£500". */
const SHORT = [
  rule("home_beds", `^\\D{0,20}?${N}\\b`, (m) => number(m[1])),
  rule("want_beds_max", `${N}(?: (?:to|or) ${N})?\\b`, (m) => number(m[2] || m[1])),
  rule("want_beds_min", `${N}\\b`, (m) => number(m[1])),
  rule("home_stairs", "\\b(?:none|no|ground|lift)\\b", 0),
  rule("home_stairs", `${N}\\b`, (m) => number(m[1])),
  rule("want_stairs_max", "\\b(?:none|no|ground)\\b", 0),
  rule("want_stairs_max", `${N}\\b`, (m) => number(m[1])),
  rule("home_area", `\\b${AREA}\\b`, (m) => m[1]),
  rule("home_rent", "(\\d{2,4})", (m) => m[1]),
  rule("want_rent_max", "(\\d{2,4})", (m) => m[1]),
  rule("want_areas", "\\b(?:any|anywhere)\\b", "any"),
];

/** Which field each of the page's questions asks for. */
const QUESTIONS = [
  [/How many bedrooms does the home have now/, "home_beds"],
  [/How many bedrooms are needed next/, "want_beds_min"],
  [/How do you get to your front door/, "home_stairs"],
  [/Which area is your home in/, "home_area"],
  [/What is your rent a month/, "home_rent"],
  [/How many flights of stairs could you manage/, "want_stairs_max"],
  [/Which areas would you move to/, "want_areas"],
  [/What is the most rent you could pay/, "want_rent_max"],
];

const TURN = new RegExp(`\\b(?:need|want|looking for|would like|(?:i|we)'d (?:like|love)|would love|hoping for|prefer|in exchange for|in return for|for an? (?=${N}[ -]?bed))`, "i");
const LIMIT = /\b(?:up to|at most|no more than)\b/i;

/**
 * Read what a text states. Returns facts with the exact words each one comes from.
 *
 * @param {string} text the visitor's message, or a note
 * @param {string} question what the page had just asked, if anything
 */
export function readPlainly(text, question = "") {
  const facts = new Map();
  const file = (field, value, quote) => { if (!facts.has(field)) facts.set(field, { field, value: String(value), quote }); };
  const apply = (rules, part) => { for (const { field, pattern, value } of rules) { const match = pattern.exec(part); if (match) file(field, value(match), match[0]); } };
  const asked = QUESTIONS.find(([pattern]) => pattern.test(question))?.[1] || "";
  let wanting = asked.startsWith("want_");
  for (const sentence of String(text).split(/(?<=[.!?])\s+|\n+/)) {
    apply(ALWAYS, sentence);
    const turn = TURN.exec(sentence);
    // "Up to £590" is a wish, also in a sentence that does not say "want".
    if (!turn && LIMIT.test(sentence)) wanting = true;
    const before = turn ? sentence.slice(0, turn.index) : wanting ? "" : sentence;
    const after = turn ? sentence.slice(turn.index) : wanting ? sentence : "";
    if (before) apply(HOME, before);
    if (after) {
      apply(WANT, after);
      const areas = [...after.matchAll(new RegExp(`\\b${AREA}\\b`, "gi"))];
      if (areas.length) file("want_areas", areas.map((one) => one[1].toLowerCase()).join(", "), after.slice(areas[0].index, areas.at(-1).index + areas.at(-1)[0].length));
      else if (/\banywhere\b/i.test(after)) file("want_areas", "any", "anywhere");
      wanting = true;
    }
  }
  const short = text.length < 40 && !/\?|[A-Z]{2}-\d/.test(text);
  if (asked && !facts.has(asked) && short) apply(SHORT.filter((one) => one.field.startsWith(asked.replace(/_m(?:in|ax)$/, ""))), text);
  return [...facts.values()];
}

/** The same facts the way website_save_card takes them. */
export const asArguments = (facts) => Object.fromEntries(facts.map(({ field, value, quote }) => [field, field === "home_number" ? value : { words: quote, value: String(value) }]));

/** The same facts the way website_file_note takes them: every field, empty when not stated. */
export const asWholeNote = (facts) => ({ ...Object.fromEntries(Object.keys(FIELDS).map((name) => [name, { words: "", value: "" }])), ...asArguments(facts) });

/** The value of one field in a few English words about it, or undefined. */
export function readValue(field, words) {
  const rules = [...ALWAYS, ...(field.startsWith("want_") ? WANT : HOME), ...SHORT].filter((one) => one.field === field);
  for (const { pattern, value } of rules) {
    const match = pattern.exec(words);
    if (match) return String(value(match));
  }
  if (field === "want_areas") return [...words.matchAll(new RegExp(`\\b${AREA}\\b`, "gi"))].map((one) => one[1].toLowerCase()).join(", ") || undefined;
  if (/_(?:lift|pets|lift_ok)$/.test(field) && /\b(?:pets?|cats?|dogs?|lift)\b/i.test(words)) return /\b(?:no|not|without|never)\b|n't\b/i.test(words) ? "no" : "yes";
  return undefined;
}
