// Reads simple English about a home with patterns. The demo voice reads with it, so that
// people without a model can still type their own words. It also gives a second opinion when
// a small model copies the right words but writes no usable value. A real model reads more.

import { FIELDS } from "../lib/swap-card.js";

const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const N = "(\\d+|one|two|three|four|five|six)";
const FEW = "(?<![\\d£])([1-9]|one|two|three|four|five|six)(?!\\d)";
/** What Saltmere calls its areas, and how its home numbers begin. */
const areaNames = ["harbour", "ropewalks", "canalside", "millrace", "northgate", "hill"];
const prefixes = ["HR", "MC", "SB", "CQ"];
/** A desk that the visitor adds brings its own. Longer names go first: "Hill Street" is not the Hill. */
export function learnDesk({ prefix, areas }) {
  prefixes.push(prefix);
  areaNames.push(...Object.values(areas).map((name) => name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  areaNames.sort((a, b) => b.length - a.length);
}
const areaPattern = () => `(${areaNames.join("|")})`;
const homeNumber = () => new RegExp(`\\b(?:${prefixes.join("|")})-\\d{1,3}\\b`, "i");
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const FLOORS = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
const number = (text) => COUNT[text.toLowerCase()] ?? Number(text);
const rule = (field, pattern, value) => ({ field, pattern: new RegExp(pattern, "i"), value: typeof value === "function" ? value : () => value });
const areaRule = (field, before) => ({ field, get pattern() { return new RegExp(`${before}${areaPattern()}\\b`, "i"); }, value: (m) => m[1] });

/** The day a month name stands for: its first day, or its last after "end of". */
function dayOf(day, month, end) {
  const at = MONTHS.indexOf(month.toLowerCase()) + 1;
  const last = new Date(Date.UTC(2027, at, 0)).getUTCDate();
  return `2027-${String(at).padStart(2, "0")}-${String(day ? Number(day) : end ? last : 1).padStart(2, "0")}`;
}

/** Before October is until the end of September. */
const BEFORE = `before (?:the )?(?:start of |beginning of )?(${MONTHS.slice(1).join("|")})`;
const endBefore = (match) => dayOf("", MONTHS[MONTHS.indexOf(match[1].toLowerCase()) - 1], true);

/** Words that ask for a home. "Tell me about MC-08" does not say where the writer lives. */
const ASKS_FOR = new RegExp([
  "\\b(?:tell|show|give) (?:me|us)\\b", "\\babout (?:home |flat )?[A-Z]{1,4}-\\d", "^\\W*(?:please |(?:can|could|would) you (?:please )?)?ask\\b",
  "(?<!\\p{L})(?:zeig|erzähl|muéstr|enséñ|cuént|montrez|mostr|pokaż|powiedz|vertel)\\p{L}*", "(?<!\\p{L})(?:sag|sagen|montre|dime|dimmi|dis-moi|dites-moi|diga-me|toon|laat)(?!\\p{L})",
].join("|"), "iu");
const clauses = (text) => text.split(/[.!?,;\n]/);

/** True when a text says that the writer lives in this home. "HR 12" is HR-12. */
export function namesOwnHome(text, number) {
  const named = new RegExp(`\\b${number.replace("-", "[ -]?")}\\b`, "i");
  return clauses(text).some((part) => named.test(part) && !ASKS_FOR.test(part));
}

const ALWAYS = [
  rule("people", `${N} of us|${N} people`, (m) => number(m[1] || m[2])),
  rule("people", `${N} adults?(?:,? (?:and |with )?${N} (?:children|child|kids?))?`, (m) => number(m[1]) + (m[2] ? number(m[2]) : 0)),
  rule("people", "\\b(?:it's |its )?just me\\b|on my own|\\bi live alone", 1),
  rule("want_pets", "pets must be allowed|(?:the|my|our|a) (?:cat|dog) (?:comes|is coming)(?: too)?", "yes"),
  rule("move_from", `from (?:the )?(\\d{1,2})?(?:st|nd|rd|th)?(?: of)? ?(${MONTHS.join("|")})`, (m) => dayOf(m[1], m[2], false)),
  rule("move_to", `(?:until|till|to) (?:the )?(end of )?(\\d{1,2})?(?:st|nd|rd|th)?(?: of)? ?(${MONTHS.join("|")})`, (m) => dayOf(m[2], m[3], !m[2])),
  rule("move_to", BEFORE, endBefore),
];

const HOME = [
  rule("home_beds", `${N}[ -]?bed(?:room)?s?`, (m) => number(m[1])),
  rule("home_lift", "(?:with|there is|there's|by) (?:a )?lift|lift to the door", "yes"),
  rule("home_stairs", "(?:with|there is|there's|by) (?:a )?lift|lift to the door", 0),
  rule("home_stairs", `${N} flights?(?: of stairs)? up`, (m) => number(m[1])),
  rule("home_stairs", "ground floor|no steps|step-free", 0),
  rule("home_stairs", "(first|second|third|fourth|fifth) floor", (m) => FLOORS[m[1].toLowerCase()]),
  rule("home_lift", "no lift", "no"),
  areaRule("home_area", "(?:in|on|by|near) (?:the )?"),
  rule("home_rent", "£\\s?(\\d{2,4})(?: a month| pcm| per month)?", (m) => m[1]),
  rule("home_pets", "no pets|pets (?:are )?not allowed", "no"),
  rule("home_pets", "pets (?:are )?(?:allowed|ok|welcome|fine)", "yes"),
  rule("home_outdoor", "garden|balcony", (m) => m[0].toLowerCase()),
];

const WANT = [
  rule("want_beds_max", `${N}(?: (?:to|or) ${N})?[ -]?bed(?:room)?s?`, (m) => number(m[2] || m[1])),
  rule("want_beds_min", `${N}(?: (?:to|or) ${N})?[ -]?bed(?:room)?s?`, (m) => number(m[1])),
  rule("want_stairs_max", `(?:up to|manage|accept) ${N} flights?|${N} flights?(?: of stairs)? (?:at most|max|(?:is|are|would be) (?:fine|ok))`, (m) => number(m[1] || m[2])),
  rule("want_stairs_max", "\\bno (?:stairs|steps)\\b|step-free|ground floor", 0),
  rule("want_stairs_max", "any floor|stairs (?:don't|do not) (?:matter|bother)", 9),
  rule("want_lift_ok", "\\bno lift\\b", "no"),
  rule("want_lift_ok", "a lift is (?:fine|ok|good)|(?:or|with) a lift", "yes"),
  rule("want_rent_max", "(?:up to|at most|no more than) £\\s?(\\d{2,4})|£\\s?(\\d{2,4}) (?:at most|max|tops)", (m) => m[1] || m[2]),
  rule("want_outdoor", "somewhere to sit outside|outside space|with a (?:garden|balcony)", "yes"),
];

/** Answers to the page's own questions can be short: "3", "Harbour", "£500". */
const SHORT = [
  rule("home_beds", `^\\D{0,20}?${FEW}\\b`, (m) => number(m[1])),
  rule("want_beds_max", `${FEW}(?: (?:to|or) ${FEW})?\\b`, (m) => number(m[2] || m[1])),
  rule("want_beds_min", `${FEW}\\b`, (m) => number(m[1])),
  rule("home_stairs", "\\b(?:none|no|ground|lift)\\b", 0),
  rule("home_stairs", `${FEW}\\b`, (m) => number(m[1])),
  rule("want_stairs_max", "\\b(?:none|no|ground)\\b", 0),
  rule("want_stairs_max", `${FEW}\\b`, (m) => number(m[1])),
  areaRule("home_area", "\\b"),
  rule("home_rent", "(\\d{2,4})", (m) => m[1]),
  rule("want_rent_max", "(\\d{2,4})", (m) => m[1]),
  rule("want_areas", "\\b(?:any|anywhere)\\b", "any"),
];

const TURN = new RegExp(`\\b(?:need|want|looking for|would like|(?:i|we)'d (?:like|love)|would love|hoping for|prefer|in exchange for|in return for|(?:i|we)(?:'d| would| could| can) (?:also )?(?:take|consider|accept|manage|move to|live in|go up to)|for an? (?=${N}[ -]?bed))`, "i");
const LIMIT = /\b(?:up to|at most|no more than)\b/i;

/** Words that lead back to the home somebody has now, also after a wish. */
const BACK = /\b(?:my|our) (?:rent|flat|home|house|place)\b|\b(?:i|we) (?:pay|live)\b/i;

/** True when an English text speaks of the next home. */
export const speaksOfNext = (text) => TURN.test(text) || LIMIT.test(text);

/** True when a text adds to what was said before: "We'd take Millrace too." */
export const saysAlso = (text) => /(?<!\p{L})(?:too(?!\s+\p{L})|also|as well|auch|también|aussi|également|też|także|również|anche|também|också|også|ook|de asemenea|dahi|ayrıca|тоже|также|також|теж)(?!\p{L})/iu.test(text);

/** The areas that a text names, and the stretch of words they stand in, or null. */
function areasIn(text) {
  const found = [...text.matchAll(new RegExp(`\\b${areaPattern()}\\b`, "gi"))];
  return found.length ? [found.map((one) => one[1].toLowerCase()).join(", "), text.slice(found[0].index, found.at(-1).index + found.at(-1)[0].length)] : null;
}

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
  const asked = Object.keys(FIELDS).find((field) => FIELDS[field].ask && question.includes(FIELDS[field].ask)) || "";
  let wanting = asked.startsWith("want_");
  for (const sentence of String(text).split(/(?<=[.!?])\s+|\n+/)) {
    const [own] = clauses(sentence).filter((part) => !ASKS_FOR.test(part)).map((part) => homeNumber().exec(part)?.[0]).filter(Boolean);
    if (own) file("home_number", own.toUpperCase(), own);
    apply(ALWAYS, sentence);
    const turn = TURN.exec(sentence);
    // "Up to £590" is a wish, also in a sentence that does not say "want".
    if (!turn && BACK.test(sentence)) wanting = false;
    else if (!turn && LIMIT.test(sentence)) wanting = true;
    const before = turn ? sentence.slice(0, turn.index) : wanting ? "" : sentence;
    const after = turn ? sentence.slice(turn.index) : wanting ? sentence : "";
    if (before) apply(HOME, before);
    if (after) {
      apply(WANT, after);
      const areas = areasIn(after);
      if (areas) file("want_areas", ...areas);
      else if (/\banywhere\b/i.test(after)) file("want_areas", "any", "anywhere");
      wanting = true;
    }
  }
  const short = text.length < 40 && !/\?|[A-Z]-\d/.test(text);
  // The words of one fact do not answer the question as well.
  const rest = [...facts.values()].reduce((left, { quote }) => left.replace(quote, " "), text);
  if (asked && !facts.has(asked) && short) apply(SHORT.filter((one) => one.field.startsWith(asked.replace(/_m(?:in|ax)$/, ""))), rest);
  // An area in a short text that comes unasked is a wish, in any language.
  const areas = !asked && !facts.size && text.length < 60 && areasIn(text);
  if (areas) file("want_areas", ...areas);
  return [...facts.values()];
}

/** The same facts the way website_save_card takes them. */
export const asArguments = (facts) => Object.fromEntries(facts.map(({ field, value, quote }) => [field, field === "home_number" ? value : { words: quote, value: String(value) }]));

/** The same facts the way website_file_note takes them: every field, empty when not stated. */
export const asWholeNote = (facts) => ({ ...Object.fromEntries(Object.keys(FIELDS).map((name) => [name, { words: "", value: "" }])), ...asArguments(facts) });

/**
 * The first to the fifth floor in languages that count from the one above the ground, as
 * people do in Britain. In Ukrainian or Korean the first floor is the ground, so they are not here.
 */
const FLOOR_NAMES = [
  "first|1st|erste[nrs]?|premier|1er|primer[oa]?|primeiro|primo|eerste|pierwsz\\p{L}+",
  "second|2nd|zweite[nrs]?|deuxième|2e|segund[oa]|secondo|tweede|drugi\\p{L}*",
  "third|3rd|dritte[nrs]?|troisième|3e|tercer[oa]?|terceiro|terzo|derde|trzeci\\p{L}*",
  "fourth|4th|vierte[nrs]?|quatrième|4e|cuart[oa]|quarto|vierde|czwart\\p{L}+",
  "fifth|5th|fünfte[nrs]?|cinquième|5e|quint[oa]|vijfde|piąt\\p{L}+",
].map((names) => new RegExp(`(?<!\\p{L})(?:${names})(?!\\p{L})`, "iu"));
/** Words that count the stairs themselves, whatever floor it is. */
const FLIGHTS = /\bflights?\b|trepp|tramos?\b|lances?\b/i;
/** Nobody but the writer, and perhaps a pet. */
const ALONE = /^(?:it'?s )?just me(?: now)?(?:(?: and|,| with) (?:the|my|our|a) (?:cat|dog|pet)s?)?$/i;

/**
 * What code reads better than a small model in the words that the model chose: which floor
 * they name, that "just me and the cat" is one person, and which day "before October" is.
 * Undefined when it is not sure.
 */
export function readBetter(field, words, value) {
  if (field === "people") return ALONE.test(words.trim()) ? 1 : undefined;
  if (field === "move_to") {
    const before = new RegExp(BEFORE, "i").exec(words);
    return before ? endBefore(before) : undefined;
  }
  // No stairs at all: then it is the ground floor, or there is a lift.
  if (!/_stairs/.test(field) || !(value > 0) || FLIGHTS.test(words)) return undefined;
  const named = FLOOR_NAMES.flatMap((names, at) => (names.test(words) ? [at + 1] : []));
  return named.length === 1 ? named[0] : undefined;
}

/** The value of one field in a few English words about it, or undefined. */
export function readValue(field, words) {
  // "Balcony or garden" repeats the question.
  if (field === "home_outdoor" && /garden/i.test(words) && /balcony/i.test(words)) return undefined;
  const rules = [...ALWAYS, ...(field.startsWith("want_") ? WANT : HOME), ...SHORT].filter((one) => one.field === field);
  for (const { pattern, value } of rules) {
    const match = pattern.exec(words);
    if (match) return String(value(match));
  }
  if (field === "want_areas") return areasIn(words)?.[0];
  if (/_(?:lift|pets|lift_ok)$/.test(field) && /\b(?:pets?|cats?|dogs?|lift)\b/i.test(words)) return /\b(?:no|not|without|never)\b|n't\b/i.test(words) ? "no" : "yes";
  return undefined;
}
