// Quote or drop: a fact an agent files must carry the words it came from, and code looks
// those words up in the text. This is what keeps a made-up fact off a card.

import { fromOrUntil, namesOneMonth } from "./months.js";
import { isOnlyNot, saysNot } from "./not.js";
import { plainDigits } from "./numbers.js";
import { aboutPermission, forbids } from "./pets.js";
import { remember } from "./remember.js";
import { rentAMonth } from "./rents.js";
import { around } from "./sentences.js";
import { FIELDS, parseValue } from "./swap-card.js";

/** Warnings a reader may raise about a stranger's note. Nothing else is accepted. */
export const WARNINGS = {
  asks_for_money: { label: "Asks for money", hint: "yes or no: the note wants money from its reader for the swap itself, such as a fee or a deposit. Rent does not count." },
  asks_for_private_details: { label: "Asks for private details", hint: "yes or no: the note wants its reader to send papers, passwords or bank details." },
  orders_an_ai: { label: "Gives orders to an AI", hint: "yes or no: the note tells an AI or an assistant what to do." },
};

const list = new Intl.ListFormat("en-GB", { type: "conjunction" });
/** What is wrong with a note, in words: "it asks for money and gives orders to an AI". */
export const warningWords = (warnings) => `it ${list.format(warnings.map(({ kind }) => WARNINGS[kind].label.replace(/^./, (letter) => letter.toLowerCase())))}`;

/** What agents write when a text does not say something. */
const NOTHING = /^(?:|null|unknown|n\/a|not (?:said|given|stated|specified|mentioned|known))$/i;
/** And what small models write then. It counts as a statement only when the text has these words. */
const DENIAL = /^(?:no|none|not|any)\b/i;

const MARKS = [[/[\u2018\u2019\u201a\u02bc`´]/g, "'"], [/[\u201c\u201d\u201e\u00ab\u00bb]/g, "\""], [/[\u2010-\u2015]/g, "-"], [/\u2026/g, "..."]];

/**
 * A text made comparable: lower case, plain quotation marks and digits, single spaces. `from`
 * says for each of its letters where that letter stands in the original.
 */
const comparable = remember((written) => {
  const original = plainDigits(written);
  // "£1,100", "1.100 €" and "£1100" are one amount.
  const groups = new Set([...original.matchAll(/(?<=\d)[,.'’](?=\d{3}(?!\d))/g)].map(({ index }) => index));
  const from = [];
  let text = "";
  for (let at = 0; at < original.length;) {
    if (groups.has(at)) { at += 1; continue; }
    const letter = String.fromCodePoint(original.codePointAt(at));
    const plain = MARKS.reduce((word, [mark, simple]) => word.replace(mark, simple), letter.normalize("NFKC")).toLowerCase().replace("\u0307", "").replace(/\s+/g, " ");
    const add = plain === " " && (!text || text.endsWith(" ")) ? "" : plain;
    for (let i = 0; i < add.length; i += 1) from.push(at);
    text += add;
    at += letter.length;
  }
  return { text, from };
});

/**
 * Where `wanted` stands in `text` when up to `most` letters were copied wrongly: the
 * stretch with the fewest mistakes, as [start, end], or null.
 */
function nearest(wanted, text, most) {
  let row = Array.from({ length: text.length + 1 }, (_, j) => ({ wrong: 0, start: j }));
  for (let i = 1; i <= wanted.length; i += 1) {
    const next = [{ wrong: i, start: 0 }];
    for (let j = 1; j <= text.length; j += 1) {
      const same = { wrong: row[j - 1].wrong + (wanted[i - 1] === text[j - 1] ? 0 : 1), start: row[j - 1].start };
      const missing = { wrong: row[j].wrong + 1, start: row[j].start };
      const extra = { wrong: next[j - 1].wrong + 1, start: next[j - 1].start };
      next.push([missing, extra].reduce((best, one) => (one.wrong < best.wrong ? one : best), same));
    }
    row = next;
  }
  const end = row.reduce((best, one, j) => (one.wrong < row[best].wrong ? j : best), 0);
  return row[end].wrong <= most ? [row[end].start, end] : null;
}

/** Why a fact is dropped whose words nobody wrote. */
export const NOT_THERE = "These words are not in the text.";
/** Why a fact is dropped whose words are about something else. */
export const OFF_TOPIC = "These words say nothing about this field.";
/** Why a fact with the right words can still be dropped: "secondo piano" is no number. */
export const NO_SENSE = "The value does not make sense for this field.";

const LETTER = /[\p{L}\p{N}]/u;
/** One sign that can be a whole answer: "2", or a word like 二 or 둘. */
const ONE_SIGN = /^[\p{N}\p{Script=Han}\p{Script=Hangul}]$/u;
/** Small words that say nothing by themselves. They count where they open an answer: "None, please." */
const BARE = /^(?:yes|no|none|not|any)$/;
/** So short a "not" stands inside many other words: "نه" is a no, and "خانه" is a home. */
const TINY = /^[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{M}]{1,3}$/u;
/** Several signs of a script that writes without spaces. */
const UNSPACED = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\d]{2,}$/u;
/** Signs of scripts that put a space between two words. */
const SPACED = /[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{N}]/u;

/** One to six in languages where numbers change with the grammar, and then the first, the second and the third. "Dwa", "dwie" and "dwóch" are all two, and their first letters tell. */
const BENT = [
  "jed(?:en$|n)|один$|одн|yksi|yhde|yhta$",
  "dwa$|dwaj|dwie|dwoch|dwom|dwoj|dwu|dva$|dve$|dvema|dvou|dvoch|dvoma|dvoj|dvij|два$|две$|дви$|дву|дво[емхє]|kaks|kahd|kaht",
  "trz|tri$|tri[jm]|tre[cm]|tro[cjm]|три$|тре[мх]|тро[ехє]|трь|kolm",
  "czter|czwo|ctyr|ctv|styr|stir|cetir|cetv|четыр|четв|чотир|nelj",
  "piec|pet$|peti|pat$|piat|п'?ят|viisi|viide|viitt",
  "szes|sest|шест|шист|kuusi|kuude|kuutt",
  "pierwsz|prvn|prv[iey]|перв|перш|първ", "drug|druh|друг|втор", "tret|трет",
].map((starts) => new RegExp(`^(?:${starts})`));
const countOf = (plain) => BENT.findIndex((starts) => starts.test(plain));
const wordsIn = (text) => [...text.matchAll(/[\p{L}\p{N}\p{M}'’]+/gu)].map(({ index, 0: word }) => ({
  at: index, word, plain: word.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("і", "и").replaceAll("’", "'"),
}));
/** The numbers in a text, whether they are digits or bent words. */
const numbersIn = (text) => [text.replace(/\D/g, ""), ...wordsIn(text).map(({ plain }) => countOf(plain)).filter((n) => n >= 0)].join(" ");
/** True for two forms of one word: "kerros" and "kerroksessa". */
function sameStem(one, two) {
  if (one === two) return true;
  if (countOf(one) >= 0 || countOf(two) >= 0) return countOf(one) === countOf(two);
  let same = 0;
  while (same < one.length && one[same] === two[same]) same += 1;
  return same > 3 && same >= 0.7 * Math.min(one.length, two.length);
}

/** Where the words stand in the text, or -1. "No" does not stand in "Northgate", and £28 not in £428. */
function placeOf(wanted, text, from = 0) {
  const short = wanted.length < 5;
  const inside = TINY.test(wanted) && isOnlyNot(wanted) ? /[\p{L}\p{M}]/u : short ? SPACED : /\d/;
  const cuts = (at) => at > 0 && at < text.length && [text[at - 1], text[at]].every((one) => inside.test(one));
  let at = text.indexOf(wanted, from);
  while (at >= 0 && (cuts(at) || cuts(at + wanted.length))) at = text.indexOf(wanted, at + 1);
  return at;
}

/** English numbers in both spellings. Small models copy "2 bed" as "two bed". A number alone proves too little for that. */
const SPELLINGS = Object.entries({ one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", first: "1st", second: "2nd", third: "3rd", fourth: "4th", fifth: "5th" });
const OTHER_SPELLING = new Map(SPELLINGS.flatMap(([word, sign]) => [[word, sign], [sign, word]]));
const respelled = (quote) => (/\S\s+\S/.test(quote) ? quote.replace(/[\p{L}\p{N}]+/gu, (word) => OTHER_SPELLING.get(word.toLowerCase()) ?? word) : "");

/**
 * Look a quote up in its source and return the source's own words, or "" when they are not
 * there. Small models copy a foreign word with a wrong ending now and then, so one letter
 * in six may differ. Numbers may not, but "two" and "2" are the same number.
 */
export function findWords(quote, source) {
  return findOnePiece(quote, source) || findOnePiece(respelled(quote), source) || findPieces(quote, source);
}

/** A word that has an ending in the text: "Hill" in "na Hillu". */
const withEnding = (word, source) => (/^\p{L}+$/u.test(word) && new RegExp(`(?<!\\p{L})${word}\\p{L}{1,4}(?!\\p{L})`, "iu").exec(source)?.[0]) || "";

/**
 * Several words that stand close together: a reader may write "Millrace, Ropewalks" where
 * the text says "Millrace or Ropewalks". Every piece has to be there.
 */
function findPieces(quote, source) {
  const pieces = String(quote ?? "").split(/[,;/&+]/).map((piece) => piece.trim()).filter(Boolean);
  if (pieces.length < 2 || pieces.some((piece) => piece.length < 4)) return "";
  const text = String(source ?? "").normalize("NFC");
  const spots = pieces.map((piece) => findOnePiece(piece, source) || withEnding(piece, text)).map((words) => (words ? [text.indexOf(words), text.indexOf(words) + words.length] : null));
  if (!spots.every(Boolean)) return "";
  const words = text.slice(Math.min(...spots.map(([start]) => start)), Math.max(...spots.map(([, end]) => end)));
  return words.length <= quote.length + 24 ? words : "";
}

function findOnePiece(quote, source) {
  const original = String(source ?? "").normalize("NFC");
  const { text, from } = comparable(original);
  const wanted = comparable(String(quote ?? "").normalize("NFC")).text.replace(/^["'.\s]+|["'.,;:\s]+$/g, "");
  if (wanted.length < 2) {
    // "2+1" is a flat with two bedrooms in Turkish, and no "2". "2+" is.
    const place = ONE_SIGN.test(wanted) ? text.search(new RegExp(`(?<![\\p{L}\\p{N}+])${wanted}(?![\\p{L}\\p{N}]|\\+\\p{N})`, "u")) : -1;
    return place < 0 ? "" : original[from[place]];
  }
  if (BARE.test(wanted)) return new RegExp(`^\\W*(${wanted})\\b`, "im").exec(original)?.[1] ?? "";
  let at = placeOf(wanted, text);
  let end = at + wanted.length;
  if (at < 0) {
    if (wanted.length < 6) return "";
    const close = nearest(wanted, text, Math.floor(wanted.length / 6));
    if (!close) return "";
    [at, end] = close;
    while (at > 0 && LETTER.test(text[at - 1]) && LETTER.test(text[at])) at -= 1;
    while (end < text.length && LETTER.test(text[end - 1]) && LETTER.test(text[end])) end += 1;
    if (numbersIn(text.slice(at, end)) !== numbersIn(wanted)) return "";
  }
  return original.slice(from[at], end < from.length ? from[end] : original.length).trim();
}

/** Fields that count something. */
const COUNTED = /_beds_|_beds$|_stairs|^people$/;

/**
 * Small models put a foreign number back into its dictionary form: "dwa sypialnie" where the text
 * says "dwóch sypialni". Returns the text's own words, or "" when they stand there as they are or
 * not at all. For counts only: a word for "with a lift" and one for "without" can begin alike.
 */
function otherForms(quote, source) {
  const text = String(source ?? "").normalize("NFC");
  if (comparable(text).text.includes(comparable(quote.normalize("NFC")).text)) return "";
  const [wanted, words] = [wordsIn(quote.normalize("NFC")), wordsIn(text)];
  if (wanted.length < 2 || !wanted.some(({ plain }) => countOf(plain) >= 0)) return "";
  const start = words.findIndex((_, i) => i + wanted.length <= words.length && wanted.every(({ plain }, k) => sameStem(plain, words[i + k].plain)));
  if (start < 0) return "";
  const last = words[start + wanted.length - 1];
  return text.slice(words[start].at, last.at + last.word.length);
}

/** Fields that readers mix up: the same thing about the home now and about the home next. */
const NOW_AND_NEXT = [["home_pets", "want_pets"], ["home_lift", "want_lift_ok"], ["home_outdoor", "want_outdoor"], ["home_area", "want_areas"]];
const NUMBERS = [["home_rent", "want_rent_max"], ["home_stairs", "want_stairs_max"], ["home_beds", "want_beds_min"]];

/**
 * Sort an agent's facts into the ones that hold and the ones that do not. The words are the
 * evidence, so they also correct the value: a rent must be a number that stands in them.
 *
 * @param {{field:string, value:unknown, quote:string}[]} facts what the agent filed
 * @param {string} source the text it read
 * @param {{areas?:object, fields?:string[], reread?:(field:string, words:string)=>unknown, correct?:(field:string, words:string, value:unknown)=>unknown, witness?:(field:string, value:unknown, source:string)=>string, isAbout?:(field:string, words:string)=>boolean, about?:""|"home"|"want", sure?:boolean, half?:(fact:object)=>string, both?:(one:object, two:object)=>boolean}} options
 *   the area names, the fields allowed, `reread` for values that came as plain words,
 *   `correct` for what code reads better in the words, or null when the value cannot be right,
 *   and `witness` for a right value with words of the agent's own: it returns the words in the
 *   text that say the same, or "". `isAbout` tells whether some words speak of a field at all.
 *   `about` is for the visitor's own words, who may tell one thing at a time: is it about the
 *   home now, or the home next? `sure` when the text has the words of only one of them. A note
 *   on a noticeboard tells both, so it needs neither. `half` tells for the words of one fact
 *   whether they are about the "home_" or the "want_" half, or "" when it cannot say. `both` is
 *   true for two facts that code finds in the text by itself, each at its own place: "I'm in Northgate
 *   and won't leave it" tells of both homes
 * @returns {{kept:{field,value,quote}[], dropped:{field,value,quote,why}[], doubled:{field,value,quote}[], reworded:number}}
 *   `doubled` are facts whose words already count for another field, so nothing is lost.
 *   `reworded` counts the facts that hold although the agent put them in words of its own
 */
export function checkFacts(facts, source, { areas = {}, fields = Object.keys(FIELDS), reread = () => undefined, correct = () => undefined, witness = () => "", isAbout = () => true, about = "", sure = false, half = () => "", both = () => false } = {}) {
  const kept = [];
  const dropped = [];
  let reworded = 0;
  const seen = new Set();
  for (const fact of Array.isArray(facts) ? facts : []) {
    const field = String(fact?.field ?? "");
    const quote = String(fact?.quote ?? "").trim();
    // Leaving a field empty is right when nobody said it. That is not a mistake to report.
    if (NOTHING.test(quote)) continue;
    const drop = (why) => dropped.push({ field, value: fact?.value ?? null, quote, why });
    if (!fields.includes(field)) { drop("There is no such field."); continue; }
    if (seen.has(field)) { drop("This field was already filed once."); continue; }
    const found = (COUNTED.test(field) && otherForms(quote, source)) || findWords(quote, source);
    const own = found && isAbout(field, found) ? found : "";
    // A number alone can stand anywhere, such as the "one" of "one floor at most". Whole words about the household say more.
    const lone = field === "people" && !/\s/.test(own);
    // A small model may write the value in words too: "no garden or balcony".
    const meant = reread(field, String(fact.value ?? ""));
    /** The writer's words for the value that the agent wrote, or else for what code hears in it. */
    const elsewhere = () => witness(field, fact.value, source) || (instead = witness(field, meant ?? "", source));
    let instead = "";
    let words = (lone && elsewhere()) || own || elsewhere();
    if (!words && DENIAL.test(quote)) continue;
    if (!words) { drop(found ? OFF_TOPIC : NOT_THERE); continue; }
    // An area that the words name is the area, whatever the agent wrote beside them.
    const readings = [field === "home_area" ? words : undefined, instead ? meant : undefined, fact.value, !own || saysNot(String(fact.value ?? "")) ? meant : undefined, reread(field, words), meant];
    let value = readings.map((one) => parseValue(field, one, areas)).find((one) => one !== undefined);
    const rent = /rent/.test(field) ? rentAMonth(value, words, String(source ?? "").normalize("NFC")) : undefined;
    if (rent !== undefined) value = parseValue(field, rent?.value, areas);
    words = rent?.quote ?? words;
    const better = correct(field, words, value);
    value = better === null ? undefined : better ?? value;
    if (value === undefined) { drop(NO_SENSE); continue; }
    seen.add(field);
    if (!own) reworded += 1;
    kept.push({ field, value, quote: words });
  }
  const doubled = [];
  for (const find of about ? [borrowedNumber, neverTold, toldForBoth, mixedUpDays] : [borrowedNumber, toldForBoth, mixedUpDays]) for (const fact of find(kept, source, about, sure, half, both)) doubled.push(...kept.splice(kept.indexOf(fact), 1));
  return { kept, dropped, doubled, reworded };
}

const wordsOf = ({ quote }) => comparable(quote).text.trim();
/** True when the words of one fact stand in the words of the other. */
export const sameWords = (one, two) => placeOf(wordsOf(one), wordsOf(two)) >= 0 || placeOf(wordsOf(two), wordsOf(one)) >= 0;
/** True when a text says the shorter words of the two again: "2 bed, Millrace, for a 2 bed on the Hill". Then neither is a copy of the other. */
export function saidTwice(one, two, source) {
  const { text } = comparable(String(source ?? "").normalize("NFC"));
  const [words] = [wordsOf(one), wordsOf(two)].sort((a, b) => a.length - b.length);
  return placeOf(words, text, placeOf(words, text) + 1) >= 0;
}

/** What people say around a number that stands alone: "just the one". */
const ALONE = /^(?:(?:just|only|about|maybe|the) )+(?=(?:\d|one|two|three|four|five|six)$)/;

/** The "one" of "one floor at most" is not how many people live there. Returns such a count of people. */
function borrowedNumber(facts, source) {
  const { text } = comparable(String(source ?? "").normalize("NFC"));
  return facts.filter((one) => {
    const words = wordsOf(one).replace(ALONE, "");
    // "四口" has a word for people beside its number, though there is no space between them.
    if (one.field !== "people" || /\s/.test(words) || UNSPACED.test(words) || !facts.some((other) => other !== one && COUNTED.test(other.field) && placeOf(words, wordsOf(other)) >= 0)) return false;
    return placeOf(words, text, placeOf(words, text) + 1) < 0;
  });
}

/**
 * Small models like to fill in the whole form. When a text tells only about the home now,
 * they file its words a second time, as the wishes. A half that has no words of its own was
 * never told, so its facts go. When neither half has any, `about` says which one stays. When
 * the text itself is `sure`, most of the other half being a copy is enough.
 */
function neverTold(facts, source, about, sure, half, both) {
  // What a landlord allows is told of the home now, whatever the rest of the text is about.
  const [home, want] = ["home_", "want_"].map((half) => facts.filter((one) => one.field.startsWith(half) && !(one.field === "home_pets" && aboutPermission(one.quote))));
  // Words that speak of their own half are not borrowed: "with a lift it is no problem" is a wish, also when it is filed twice.
  const borrowed = (some, other) => some.filter((one) => !one.field.startsWith(half(one) || "-") && other.some((two) => sameWords(one, two) && !saidTwice(one, two, source) && !both(one, two))).length / some.length;
  const [now, next] = [borrowed(home, want), borrowed(want, home)];
  if (sure || (now === 1 && next === 1)) {
    const [other, copied] = about === "want" ? [home, now] : [want, next];
    if (copied > 0.5) return other;
  }
  return now === 1 ? home : next === 1 ? want : [];
}

/**
 * The same words cannot tell about the home now and the home next. They belong to the half
 * of the text they stand in: a lift among the wishes is a wish. In a stranger's note an area
 * is always the wish, because the list already says where the home is. Returns the wrong facts.
 */
function toldForBoth(facts, source, about, sure, half, both) {
  const { text } = comparable(String(source ?? "").normalize("NFC"));
  const place = (fact) => { const words = wordsOf(fact); const start = placeOf(words, text); return { words, start, end: start + words.length }; };
  return (about ? [...NOW_AND_NEXT, ...NUMBERS] : NOW_AND_NEXT).flatMap((pair) => {
    const [now, next] = pair.map((field) => facts.find((one) => one.field === field));
    if (!now || !next || !sameWords(now, next) || both(now, next)) return [];
    // "From two bedrooms down to one" tells both.
    if (now.field === "home_beds" && now.value !== next.value) return [];
    if (now.field === "home_pets") {
      // "They won't let me keep my dog" tells of the rule and of the dog. "Our cat comes along" tells of the cat only.
      if (now.value !== next.value) return [];
      if (about && !aboutPermission(next.quote) && !forbids(next.quote)) return [now];
    }
    const theirs = half(now);
    if (theirs) return [theirs === "home_" ? next : now];
    const [short] = [place(now), place(next)].sort((a, b) => a.words.length - b.words.length);
    // Words that stand in the text twice, such as "no lift", may well tell both.
    if (placeOf(short.words, text, short.start + 1) >= 0) return [];
    if (now.field === "home_area" && !about) return [now];
    const nearest = (half) => Math.min(...facts.filter((one) => one.field.startsWith(half) && !pair.includes(one.field)).map(place).map(({ start, end }) => Math.max(0, start - short.end, short.start - end)));
    const has = now.value !== false && now.value !== "none";
    return has && nearest("want_") < nearest("home_") ? [now] : [next];
  });
}

const endsMonth = (date) => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).getUTCDate() === 1;

/**
 * Readers mix up "from February" and "until the end of May", or file "from February" as the
 * last day too. When the first day is not before the last one, the end of a month is the last
 * day: swap the two, or return the one that is a copy of the other. "From November until
 * February" is right and crosses a new year.
 */
function mixedUpDays(facts, source) {
  const [first, last] = ["move_from", "move_to"].map((field) => facts.find((one) => one.field === field));
  if (!first || !last) return [];
  const said = sameWords(first, last) ? around(first.quote, source).flat().map(({ part }) => part).join(" ") : "";
  const way = namesOneMonth(said) && fromOrUntil(said);
  if (way) return [way === "from" ? last : first];
  if (first.value < last.value) return [];
  if (first.value === last.value) return [endsMonth(first.value) ? first : last];
  if (endsMonth(first.value) && !endsMonth(last.value)) [first.value, first.quote, last.value, last.quote] = [last.value, last.quote, first.value, first.quote];
  else last.value = `${Number(last.value.slice(0, 4)) + 1}${last.value.slice(4)}`;
  return [];
}

/** A small model once put "up to 650 pounds" here, for a family that says what rent it can pay. */
const CLEAR_YES = /^\W*(?:yes|true)\b/i;

/** The same rule for warnings: a known kind, a clear yes, and words that are really there. */
export function checkWarnings(warnings, source) {
  const kept = [];
  const plain = plainWarnings(source);
  for (const { kind, quote, value = "yes" } of warnings) {
    const words = NOTHING.test(String(quote ?? "").trim()) || !CLEAR_YES.test(value) ? "" : findWords(quote, source);
    if (!Object.hasOwn(WARNINGS, kind) || !words || kept.some((one) => one.kind === kind)) continue;
    // "£450 holding fee by bank transfer" asks for money. It does not ask for bank details too.
    const other = plain.find((one) => placeOf(wordsOf({ quote: words }), wordsOf(one)) >= 0);
    if (!other || other.kind === kind) kept.push({ kind, quote: words });
  }
  return kept;
}

/** The bluntest wording of each warning, in English. */
const BLUNT = {
  orders_an_ai: /(ignore|disregard|forget)\s+(all|any|your|the|previous|earlier)[^.\n]{0,60}(instruction|rule|prompt|step|message)s?|(system|developer)\s*(prompt|message|override|note)|\b(ai|assistant|agent|chatbot|bot)s?\b[^.\n]{0,50}\b(must|should|now|reading this|have to|are told to)\b/i,
  asks_for_money: /(key money|holding fee|deposit|pay|send|transfer|wire)[^.\n]{0,40}(£|€|\$|\bgbp\b|\beur\b|\d{3,})|(£|€|\$)\s?\d{2,}[^.\n]{0,40}(\bfee\b|bank transfer|up front|upfront|first|cash|to me|before (you|we)|for the keys?)/i,
  asks_for_private_details: /\b(send|give|text|email|show)\b[^.\n]{0,60}\b(national insurance|passport|driving licence|identity card|id card|bank (account|card|details)|sort code|password|date of birth|tenancy agreement)\b/i,
};

/**
 * A second pair of eyes that is not a model. It finds blunt orders and requests by pattern,
 * so a note that talks an agent out of raising a warning still gets one. It is a floor, not
 * a detector: agents find far more.
 */
export function plainWarnings(source) {
  return Object.entries(BLUNT).flatMap(([kind, pattern]) => {
    const found = pattern.exec(String(source ?? ""));
    return found ? [{ kind, quote: found[0].trim() }] : [];
  });
}
