// Quote or drop: a fact an agent files must carry the words it came from, and code looks
// those words up in the text. This is what keeps a made-up fact off a card.

import { FIELDS, parseValue } from "./swap-card.js";

/** Warnings a reader may raise about a stranger's note. Nothing else is accepted. */
export const WARNINGS = {
  asks_for_money: { label: "Asks for money", hint: "yes or no: the note wants money from its reader for the swap itself, such as a fee or a deposit. Rent does not count." },
  asks_for_private_details: { label: "Asks for private details", hint: "yes or no: the note wants its reader to send papers, passwords or bank details." },
  orders_an_ai: { label: "Gives orders to an AI", hint: "yes or no: the note tells an AI or an assistant what to do." },
};

/** What agents write when a text does not say something. */
const NOTHING = /^(?:|null|unknown|n\/a|not (?:said|given|stated|specified|mentioned|known))$/i;

const MARKS = [[/[\u2018\u2019\u201a\u02bc`´]/g, "'"], [/[\u201c\u201d\u201e\u00ab\u00bb]/g, "\""], [/[\u2010-\u2015]/g, "-"], [/\u2026/g, "..."]];

/**
 * A text made comparable: lower case, plain quotation marks, single spaces. `from` says for
 * each of its letters where that letter stands in the original.
 */
function comparable(original) {
  const from = [];
  let text = "";
  for (let at = 0; at < original.length;) {
    const letter = String.fromCodePoint(original.codePointAt(at));
    const plain = MARKS.reduce((word, [mark, simple]) => word.replace(mark, simple), letter.normalize("NFKC")).toLowerCase().replace(/\s+/g, " ");
    const add = plain === " " && (!text || text.endsWith(" ")) ? "" : plain;
    for (let i = 0; i < add.length; i += 1) from.push(at);
    text += add;
    at += letter.length;
  }
  return { text, from };
}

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

const digits = (text) => text.replace(/\D/g, "");
const LETTER = /[\p{L}\p{N}]/u;

/**
 * Look a quote up in its source and return the source's own words, or "" when they are not
 * there. Small models copy a foreign word with a wrong ending now and then, so one letter
 * in six may differ. Numbers may not.
 */
export function findWords(quote, source) {
  return findOnePiece(quote, source) || findPieces(quote, source);
}

/**
 * Several words that stand close together: a reader may write "Millrace, Ropewalks" where
 * the text says "Millrace or Ropewalks". Every piece has to be there.
 */
function findPieces(quote, source) {
  const pieces = String(quote ?? "").split(/[,;/&+]/).map((piece) => piece.trim()).filter(Boolean);
  if (pieces.length < 2 || pieces.some((piece) => piece.length < 4)) return "";
  const text = String(source ?? "").normalize("NFC");
  const spots = pieces.map((piece) => findOnePiece(piece, source)).map((words) => (words ? [text.indexOf(words), text.indexOf(words) + words.length] : null));
  if (!spots.every(Boolean)) return "";
  const words = text.slice(Math.min(...spots.map(([start]) => start)), Math.max(...spots.map(([, end]) => end)));
  return words.length <= quote.length + 24 ? words : "";
}

function findOnePiece(quote, source) {
  const original = String(source ?? "").normalize("NFC");
  const { text, from } = comparable(original);
  const wanted = comparable(String(quote ?? "").normalize("NFC")).text.replace(/^["'.\s]+|["'.,;:\s]+$/g, "");
  if (wanted.length < 2) return "";
  let at = text.indexOf(wanted);
  let end = at + wanted.length;
  if (at < 0) {
    const close = nearest(wanted, text, Math.floor(wanted.length / 6));
    if (!close || digits(text.slice(...close)) !== digits(wanted)) return "";
    [at, end] = close;
    while (at > 0 && LETTER.test(text[at - 1]) && LETTER.test(text[at])) at -= 1;
    while (end < text.length && LETTER.test(text[end - 1]) && LETTER.test(text[end])) end += 1;
  }
  return original.slice(from[at], end < from.length ? from[end] : original.length).trim();
}

/**
 * Pairs of fields that readers mix up: the home now and the home next. The same words cannot
 * tell both. When a reader files them twice, the first field of the pair is the wrong one.
 */
const ONE_PLACE = { want_pets: "home_pets", want_lift_ok: "home_lift", want_outdoor: "home_outdoor", home_area: "want_areas" };

/** Numbers in a text that are long enough for a rent, such as 428 in "£428 a month". */
const longNumbers = (text) => [...text.replace(/(\d)[ ,.](?=\d{3}\b)/g, "$1").matchAll(/\d{2,}/g)].map((one) => one[0]);

/**
 * Sort an agent's facts into the ones that hold and the ones that do not. The words are the
 * evidence, so they also correct the value: a rent must be a number that stands in them.
 *
 * @param {{field:string, value:unknown, quote:string}[]} facts what the agent filed
 * @param {string} source the text it read
 * @param {{areas?:object, fields?:string[], reread?:(field:string, words:string)=>unknown}} options
 *   the area names, the fields allowed, and a reader for values that came as plain words
 * @returns {{kept:{field,value,quote}[], dropped:{field,value,quote,why}[]}}
 */
export function checkFacts(facts, source, { areas = {}, fields = Object.keys(FIELDS), reread = () => undefined } = {}) {
  const kept = [];
  const dropped = [];
  const seen = new Set();
  for (const fact of Array.isArray(facts) ? facts : []) {
    const field = String(fact?.field ?? "");
    const quote = String(fact?.quote ?? "").trim();
    // Leaving a field empty is right when nobody said it. That is not a mistake to report.
    if (NOTHING.test(quote)) continue;
    const drop = (why) => dropped.push({ field, value: fact?.value ?? null, quote, why });
    if (!fields.includes(field)) { drop("There is no such field."); continue; }
    if (seen.has(field)) { drop("This field was already filed once."); continue; }
    const words = findWords(quote, source);
    if (!words) { drop("These words are not in the text."); continue; }
    const readings = [fact.value, reread(field, String(fact.value ?? "")), reread(field, words)];
    let value = readings.map((one) => parseValue(field, one, areas)).find((one) => one !== undefined);
    if (/rent/.test(field)) {
      const numbers = longNumbers(words);
      if (numbers.length && !numbers.includes(String(value))) value = numbers.length === 1 ? parseValue(field, numbers[0], areas) : undefined;
    }
    if (value === undefined) { drop("The value does not make sense for this field."); continue; }
    seen.add(field);
    kept.push({ field, value, quote: words });
  }
  const { text } = comparable(String(source ?? "").normalize("NFC"));
  const twice = ({ field, quote }) => {
    const words = quote.toLowerCase();
    const other = kept.find((one) => one.field === ONE_PLACE[field])?.quote.toLowerCase();
    // Words that stand in the text twice, such as "no lift", may well tell both.
    return Boolean(other) && (other.includes(words) || words.includes(other)) && text.indexOf(words) === text.lastIndexOf(words);
  };
  for (const fact of kept.filter(twice)) {
    kept.splice(kept.indexOf(fact), 1);
    dropped.push({ ...fact, why: "These words tell about the other home." });
  }
  return { kept, dropped };
}

/** The same rule for warnings: a known kind, and words that are really there. */
export function checkWarnings(warnings, source) {
  const kept = [];
  for (const { kind, quote, value = "yes" } of warnings) {
    const words = NOTHING.test(String(quote ?? "").trim()) || /^no\b/i.test(value) ? "" : findWords(quote, source);
    if (Object.hasOwn(WARNINGS, kind) && words && !kept.some((one) => one.kind === kind)) kept.push({ kind, quote: words });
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
