// "What if I paid up to £650?", "Say we took Northgate too": somebody tries a wish out before
// they make it theirs. The page works out how many rings it would leave them, and files nothing.

import { saysAlso } from "../lib/also.js";
import { spanWords } from "../lib/dates.js";
import { count } from "../lib/numbers.js";
import { inOurWords } from "../lib/spelling.js";
import { accessWords, bedWords, copyCard, parseValue, reachWords, writeField } from "../lib/swap-card.js";
import { askedFor } from "./asking.js";
import { readPlainly } from "./plain-reader.js";

const SUPPOSE = /^\W*(?:(?:and|so|but|ok(?:ay)?|h+m+|well|also|or|then|actually|wait)\W+)*(?:what (?:(?:would|will|could) (?:happen|change) |(?:happens|changes) )?if|how about if|if|suppose|supposing|imagine|let['’]?s say|say)\s+(?=(?:i|we)\b)/i;
/** The same in fewer words: "How about only the Harbour?", "What about £600?" */
const HOW_ABOUT = /^\W*(?:(?:and|so|but|ok(?:ay)?|h+m+|well|also|or|then|actually|wait)\W+)*(?:how|what) about\s+(?:(?:maybe|if|perhaps)\s+)?/i;
const SHORTLY = "(?: (?:only|instead|too|as well|also|then|maybe|a month|per month))*";
const FEW = "(?:\\d|an?|one|two|three|four|five|six)";
/** Where the supposition ends: "…, would that open anything?" */
const AND_THEN = /\s*(?:[,;?]|\b(?=(?:would|will|could|does|is|are|how|what|then|can) (?:that|this|it|there|any|many|more|help|open|change)\b)).*$/is;

const MAY = "(?:(?:(?:were|was|am|are|['’]m|['’]re) (?:(?:willing|prepared|able|ready|happy) )?to|could|would|can|will|might|also|even|just|only|instead|maybe) )*";
const wish = (verbs, says) => [new RegExp(`^(i|we) ${MAY}(?:${verbs})\\b`, "i"), `$1 ${says}`];
/** Each supposition as the wish that it would be. The first two of them say what somebody wants instead, and the others what they would take too. */
const WISHES = [
  wish("want(?:ed)?|need(?:ed)?|prefer(?:red)?|insist(?:ed)? on|(?:look|ask)(?:ed)? (?:only )?for", "want"),
  wish("(?:mov|leav)(?:e|ing)|moved|left|(?:go|went)(?= (?:in|by|before|after|until|from|later|earlier)\\b)|wait(?:ed)?|h(?:o|e)ld on", "can move"),
  wish("pay|paid|spen[dt]|afford(?:ed)?|stretch(?:ed)?(?= to\\b)|(?:go|went|stretch(?:ed)?)(?: up)?(?= (?:up )?to £? ?\\d)|(?:raise|increase|put|push)[ds]? (?:it|(?:my|our|the) (?:rent|limit|maximum|max|budget))(?: up)?(?= to\\b)", "could pay"),
  wish("(?:manage|climb|handle|do|did|cope with|put up with|take|took|accept(?:ed)?)[ds]?(?:ed)?(?=.*\\b(?:stairs|flights?|floors?|steps)\\b)", "could manage"),
  wish("(?:do|did|go|went|live|lived|cope|coped) without|(?:drop(?:ped)?|g[ia]ve up|skip(?:ped)?)(?= (?:the|my|our) )", "could do without"),
  wish("tak(?:e|ing)|took|accept(?:ed|ing)?|consider(?:ed)?|includ(?:e|ed)|add(?:ed)?|allow(?:ed)?|look(?:ed)? (?:at|in|into|around)|tr(?:y|ied)|agree(?:d)? to|settle(?:d)? for|go for|went for|sa(?:y|id) yes to|live(?:d)? in|sw(?:a|o)p(?:ped)? (?:in)?to", "would take"),
];
const INSTEAD = new Set(WISHES.slice(0, 2));
const ONLY = /\b(?:only|just|nothing but|nowhere but|instead)\b/i;

/** What somebody supposes, as a sentence of their own: "I would take Northgate", or "" when they suppose nothing. */
function supposition(said, areas) {
  const wished = askedFor(said);
  if (wished) return wished;
  if (SUPPOSE.test(said)) return said.replace(SUPPOSE, "").replace(AND_THEN, "").trim();
  const isShort = !HOW_ABOUT.test(said);
  if (isShort && !/\?\W*$/.test(said)) return "";
  const what = said.replace(isShort ? /^\W*(?:(?:and|so|but|ok(?:ay)?|h+m+|or)\W+)*/i : HOW_ABOUT, "").replace(AND_THEN, "").trim();
  const isAll = (...ways) => new RegExp(`^(?:(?:only|just) )?(?:${ways.join("|")})${SHORTLY}$`, "i").test(what);
  // St Brigid's Hill is "the Hill" to everybody in town.
  const names = Object.values(areas).flatMap((name) => [name, name.split(" ").at(-1)]).map((name) => name.replace(/^St /, "(?:St\\.?|Saint) ").replace(/['’]/g, "['’]?"));
  const area = `(?:the )?(?:${names.join("|")})`;
  if (isAll(`${area}(?:(?:,| and| or|, and) ${area})*`)) return `I ${ONLY.test(what) ? "want" : "would take"} ${what}`;
  // "Two bedrooms?" by itself may ask for homes, and "£600?" for the rent of one.
  if (isShort) return "";
  if (isAll("(?:up to |max(?:imum)? )?(?:£ ?\\d{3,4}|\\d{3,4}(?= (?:a|per) month| ?(?:pounds|quid))(?: ?(?:pounds|quid))?)")) return `I could pay ${what}`;
  if (isAll(`${FEW}(?: more)? flights?(?: of stairs)?`, "(?:an?|the) (?:first|second|third|1st|2nd|3rd) floor")) return `I could manage ${what}`;
  return isAll(`(?:an? )?${FEW}[- ]bed(?:room)?s?(?: (?:flat|home|house|place|one))?`) ? `I would take ${what}` : "";
}

/** The card with one more wish on it. Whoever would take something too gives nothing up for it. */
function wishing(card, field, value, { also, more }) {
  const { wants } = card;
  if (field === "want_areas" && also && wants.areas?.length && value.length) return writeField(card, field, [...new Set([...wants.areas, ...value])]);
  if (field === "want_stairs_max" && more) return writeField(card, field, (wants.stairsMax ?? 0) + value);
  if (field === "want_beds_min" && also && wants.bedsMin !== null) return writeField(card, field, Math.min(wants.bedsMin, value));
  if (field === "want_beds_max" && also && (wants.bedsMax ?? wants.bedsMin) !== null) return writeField(card, field, Math.max(wants.bedsMax ?? wants.bedsMin, value));
  return writeField(card, field, value);
}

const list = new Intl.ListFormat("en-GB");

/** What the wishes are, in a few words: "up to £650 a month and Northgate as well". */
function wordsFor(before, { wants, from, to }, facts, areas) {
  const has = (...names) => names.some((name) => facts.some(([field]) => field === name));
  const named = (some) => list.format(some.map((one) => areas[one]));
  const had = before.wants.areas ?? [];
  const added = (wants.areas ?? []).filter((one) => !had.includes(one));
  const keepsAll = had.every((one) => wants.areas?.includes(one));
  const asked = facts.find(([field]) => field === "want_areas")?.[1] ?? [];
  const where = () => (!wants.areas.length ? "any area" : !keepsAll || !had.length ? `only ${named(wants.areas)}` : added.length ? `${named(added)} as well` : `${named(asked)}, which your card names already,`);
  return [
    has("want_beds_min", "want_beds_max") && bedWords(wants.bedsMin, wants.bedsMax),
    has("want_areas") && where(),
    has("want_stairs_max", "want_lift_ok") && reachWords(wants),
    has("want_rent_max") && `up to £${wants.rentMax} a month`,
    has("want_outdoor") && (wants.outdoor ? "a balcony or a garden" : "no outside space"),
    has("want_pets") && (wants.pets ? "a pet" : "no pet"),
    has("move_from", "move_to") && `a move ${spanWords({ from, to })}`,
  ].filter(Boolean).join(" and ");
}

/**
 * The visitor's card as it would be with a wish that they only try out, the `fields` that it is
 * about, that wish in a few words, and the sentence with which they could make it theirs. Null for
 * every other message.
 *
 * @param {string} message in English
 * @param {object} card the visitor's card
 * @param {Record<string,string>} areas area slug to its printed name
 */
export function supposed(message, card, areas) {
  const rest = supposition(inOurWords(message), areas);
  if (!rest) return null;
  const found = WISHES.find(([means]) => means.test(rest));
  if (!found) return null;
  const sentence = rest.replace(...found).replace(/^./, (letter) => letter.toUpperCase());
  const facts = readPlainly(sentence).filter(({ field }) => /^(?:want|move)_/.test(field))
    .map(({ field, value }) => [field, parseValue(field, value, areas)]).filter(([, value]) => value !== undefined);
  if (!facts.length) return null;
  const isOnly = ONLY.test(rest);
  const how = { also: !isOnly && (!INSTEAD.has(found) || saysAlso(rest)), more: /\b(?:one|two|another|an extra|\d) ?(?:more|extra|further)?\b.*\bflights?\b/i.test(rest) && /\b(?:more|another|extra|further)\b/i.test(rest) };
  const trial = copyCard(card);
  for (const [field, value] of facts) wishing(trial, field, value, how);
  const fields = facts.map(([field]) => field);
  const words = wordsFor(card, trial, facts, areas);
  // "One more flight" says little by itself, so the wish names how many that makes.
  if (how.more && fields.includes("want_stairs_max")) return { card: trial, fields, words, sentence: `I could manage ${count(trial.wants.stairsMax, "flight", "flights")} of stairs` };
  return { card: trial, fields, words, sentence: isOnly && !/\b(?:only|instead)\b/i.test(sentence) ? sentence.replace(/^(\w+ \w+)/, "$1 only") : sentence };
}

/** What the home in the visitor's ring is like where a wish has something to say: "CQ-05, the home that you would get, has a balcony. " */
export function ofNextHome(fields, { id, home }, areas) {
  const way = accessWords(home);
  const access = /^(?:stairs not|no steps)/.test(way) ? (home.stairs === 0 ? "has no steps to the door" : "") : /^lift/.test(way) ? "has a lift to the door" : `is up ${way}`;
  const says = {
    want_beds_min: home.beds === null ? "" : `has ${bedWords(home.beds)}`,
    want_areas: home.area ? `is in ${areas[home.area]}` : "",
    want_stairs_max: access,
    want_lift_ok: access,
    want_rent_max: home.rent ? `costs £${home.rent} a month` : "",
    want_outdoor: !home.outdoor ? "" : home.outdoor === "none" ? "has no balcony and no garden" : `has a ${home.outdoor}`,
  };
  const found = [...new Set(fields.map((field) => says[field]).filter(Boolean))];
  return found.length ? `${id}, the home that you would get, ${found.join(" and ")}. ` : "";
}

/** What comes of it: how many rings `then`, and how many `now`. */
export function outcome({ words: wish, sentence }, then, now) {
  const words = wish.replace(/,$/, "");
  const rings = (many) => count(many, "ring is", "rings are");
  if (then > now) return `With ${words}, ${rings(then)} possible${now ? ` instead of ${now}` : ". Now there is none"}. If that suits you, say it as a wish, such as “${sentence}”, and I look again.`;
  if (then < now) return `With ${words}, ${then ? `only ${rings(then)} possible instead of ${now}` : `no ring is left. Now ${now === 1 ? "there is one" : `there are ${now}`}`}.`;
  return then ? `With ${words}, ${rings(then)} possible, the same as now.` : `With ${words}, no ring is possible yet either.`;
}
