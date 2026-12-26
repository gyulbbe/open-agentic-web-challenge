// "Something bigger", "one more", "we want to downsize": how many bedrooms somebody needs next,
// said by the ones that they have now. Code does the sum, because a small model guesses there.

import { PlainEnglish } from "../lib/plain-english.js";
import { FIELDS } from "../lib/swap-card.js";

/** So many bedrooms stand for "or more". */
export const OR_MORE = FIELDS.want_beds_max.max;

const [BIGGER, SMALLER] = ["(?:bigger|larger|roomier|more spacious)", "smaller"];
const A_BIT = "(?:(?:a bit|a little|slightly|somewhat|much|way|far|even|a lot) )*";
/** "Something bigger", "a slightly larger flat", "we need bigger" */
const sized = (size) => `\\b(?:(?:something|somewhere|an?|need|want|like|go|get) ${A_BIT}${size}(?: (?:flat|bed|one|size|bungalow))?|${size} (?:flat|please))\\b`;
/** Behind "one more" the sentence ends, or goes on with something else than what there is more of. */
const COUNTS_ROOMS = "(?= ?(?:$|[.,;:!)]|(?:would|will|is|please|than|at least|and|but|if|for|so|really|now|next)\\b))";
const how = (words) => Number(/\d/.exec(words)?.[0] ?? 1);

/** What people say, in the words of PlainEnglish, and what it makes of the bedrooms they have. */
const SIZES = [
  [`(?:\\bat least )?(?:\\b(?:\\d|one) (?:more|extra|additional)(?: bed\\b|\\b${COUNTS_ROOMS})|\\b\\d bed (?:more|extra)\\b(?! than)|(?<!\\d )\\bmore bed\\b)`, (beds, words) => [beds + how(words), /at least/i.test(words) ? OR_MORE : beds + how(words)]],
  [`\\b(?:\\d|one) (?:less|fewer)(?: bed\\b|\\b${COUNTS_ROOMS})|\\b\\d bed (?:less|fewer)\\b`, (beds, words) => [beds - how(words), beds - how(words)]],
  [`${sized(BIGGER)}|\\bup-?siz(?:e|ing)\\b`, (beds) => [beds + 1, OR_MORE]],
  [`${sized(SMALLER)}|\\bdown-?siz(?:e|ing)\\b`, (beds) => [Math.min(1, beds - 1), beds - 1]],
].map(([words, sum]) => ({ words: new RegExp(words, "gi"), sum }));

/** "We don't need anything bigger", "no more than one extra" */
const NOT = /(?:\b(?:no|not|nothing|never|without|rather than|instead of|hardly|more than|(?:do|does|did|wo|ca|would|could|should|is)nt)\b|n['’]t\b)[^.;,!?]{0,30}$/i;
/** "My sister wants something smaller" is no wish of the writer. */
const OURS = /\b(?:my|our) (?:family|household|wife|husband|partner|girlfriend|boyfriend|kids|children|son|daughter)\b/gi;
const SOMEBODY_ELSE = /\b(?:(?:he|she|they|(?:my|our|his|her|their|the|an?) \w+)(?:['’](?:d|s|re))?(?: (?:is|are|would|will|also|just|really))*|\w+s) (?:wants?|needs?|likes?|loves?|prefers?|looking|hop(?:es?|ing))\b/i;

/** A whole answer to "How many bedrooms do you need next?" may be shorter: "a bit bigger", "more space". */
const ANSWERS = /^\W*(?:(?:well|oh|yes|ideally|just|maybe|definitely|please|a bit|a little|slightly|much|way|even|needs?|it|must|has|have|to|be) )*(bigger|larger|roomier|more (?:space|room)|smaller|less (?:space|room))\b[^\p{L}]*(?:please|than now|than (?:this|mine|ours|the one (?:i|we) have)|if possible|one)?\W*$/iu;

/** Where a text of PlainEnglish compares the next home with the one of now, in what words, and how to count from that, or null. */
function comparison(text) {
  for (const { words, sum } of SIZES) for (const { index, 0: said } of text.matchAll(words)) {
    const before = /[^.;!?\n]*$/.exec(text.slice(0, index))[0];
    if (!NOT.test(before) && !SOMEBODY_ELSE.test(before.replace(OURS, "we") + said)) return { index, said, sum: (beds) => sum(beds, said) };
  }
  return null;
}
/** The place of such words, or -1. */
export const sizeAt = (text) => comparison(text)?.index ?? -1;

/** The same for a text as somebody wrote it, with their own words. */
function compared(text) {
  const plain = new PlainEnglish(text);
  const { index, said, sum } = comparison(plain.text) ?? {};
  if (sum) return { quote: plain.quote(index, index + said.length), sum };
  const [, size] = ANSWERS.exec(text) ?? [];
  return size ? { quote: size, sum: SIZES.at(/smaller|less/i.test(size) ? -1 : -2).sum } : null;
}

/** The words that say it, or "". A short answer counts only where the page has just asked. */
export const sizeWords = (text, isAsked = false) => (isAsked || !ANSWERS.test(text) ? compared(text)?.quote ?? "" : "");

/**
 * The bedrooms that somebody needs next, as facts, or null when the words compare nothing. With
 * nothing to count from, and out of a studio into something smaller, there are none.
 *
 * @param {string} text English words
 * @param {number|null|undefined} beds how many they have now
 */
export function sizeNext(text, beds) {
  const size = compared(text);
  if (!size) return null;
  const [least, most] = beds === null || beds === undefined ? [-1, -1] : size.sum(Number(beds));
  if (least < 0 || least > OR_MORE) return [];
  return [["want_beds_max", Math.min(most, OR_MORE)], ["want_beds_min", least]].map(([field, value]) => ({ field, value: String(value), quote: size.quote }));
}

/** "At least two", "3 or more", "2+", "mindestens zwei": whoever says that names no most. */
const BEFORE = /(?:\b(?:at least|min(?:imum)?\.?(?: of)?|no(?:t)? (?:less|fewer) than|(?<!\b(?:no|not) )more than|mindestens|au moins|al menos|por lo menos|como mínimo|almeno|pelo menos|minstens|co najmniej|en az|cel puțin)|щонайменше|принаймні|не менше|على الأقل|최소|적어도|至少|少なくとも|कम से कम|অন্তত|কমপক্ষে) ?$/iu;
const BEHIND = /^ ?(?:\+|(?:bed(?:room)?s?)? ?(?:or (?:more|bigger|larger)|(?:at )?(?:the )?min(?:imum)?\b|at least|plus\b|and up\b)|(?:개)? ?이상|以上)/iu;
const WITHIN = new RegExp(`${BEFORE.source.replace(/ \?\$$/, "")}|\\d ?\\+|\\bor more\\b|\\bminimum\\b|이상|以上`, "iu");

/** Whether these words of a text say the fewest only. */
export function isLeast(words, text) {
  const at = text.indexOf(words);
  return WITHIN.test(words) || (at >= 0 && (BEFORE.test(text.slice(Math.max(0, at - 24), at)) || BEHIND.test(text.slice(at + words.length))));
}
