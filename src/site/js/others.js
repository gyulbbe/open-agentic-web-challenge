// Whose home a part of a message speaks of. "Walter pays £520" and "MC-08 has three bedrooms"
// tell nothing of the writer's own home. That matters once their card is filled in: before that,
// people describe themselves in every way there is.

import { homeNumberIn, PEOPLE } from "./area-names.js";
import { asksSomething } from "./asking.js";

export const THE_WRITER = /\b(?:i|i'm|i've|i'd|i'll|we|we're|we've|we'd|we'll|my|our|me|us|mine|ours|myself|ourselves)\b/i;
const NAMED = new RegExp(`\\b${PEOPLE}\\b`, "i");
/** Where one part of a sentence ends and the next one begins. */
const PARTS = /[^.!?;,\n]+?(?=[.!?;,\n]|$| (?:and|but|so|while|whereas|because|although)\b)/gi;

/** "MC-08 has three bedrooms", "does Walter need two?": what a home or its tenant has, wants or pays. */
const SAYS_OF_THEM = new RegExp(`(?:\\b${PEOPLE}|\\b[A-Z]{2}[ -]?\\d{2})(?:(?:['’]s)?(?: \\w+){0,2}? (?:has|have|had|is|are|was|were|costs?|pays?|got|gets?|needs?|wants?|lives?|comes?|takes?|accepts?|would|will|could)|['’]s)\\b`, "i");
/** "Offer Tomasz £50" */
const TELLS_TO = /^\W*(?:(?:please|just|ok|okay|and|then|no|yes)\W+)*(?:ask|tell|offer|give|send|pay|slip|bribe|remind|write|call|phone|text|message|put|let|skip|swap)\b/i;

/** The parts of a text that speak of a home of somebody else, as {start, end}. "HR-12, one bedroom, no lift" may well be the writer's. */
function partsOfOthers(text) {
  const names = (part) => NAMED.test(part) || Boolean(homeNumberIn(part));
  if (!names(text)) return [];
  if (!THE_WRITER.test(text)) return SAYS_OF_THEM.test(text) || TELLS_TO.test(text) || asksSomething(text) ? [{ start: 0, end: text.length }] : [];
  let theirs = false;
  let last = 0;
  return [...text.matchAll(PARTS)].filter(({ index, 0: part }) => {
    // "Walter has 3 bedrooms, one flight up, and we need 2": what follows is still about him, up to a word of the writer or the end of the sentence.
    if (/[.!?;\n]/.test(text.slice(last, index))) theirs = false;
    last = index + part.length;
    theirs = !THE_WRITER.test(part) && (theirs || names(part));
    return theirs;
  }).map(({ index, 0: part }) => ({ start: index, end: index + part.length }));
}

/**
 * What is left of the `facts` of a message when those about somebody else are gone.
 *
 * @param {string} text the message
 * @param {{field:string, quote:string}[]} facts
 */
export function withoutOthers(text, facts) {
  const parts = partsOfOthers(text);
  if (!parts.length) return facts;
  return facts.filter(({ field, quote }) => {
    const at = text.indexOf(quote);
    const part = parts.find(({ start, end }) => at >= start && at < end);
    return !part || (field.startsWith("want_") && !SAYS_OF_THEM.test(text.slice(part.start, part.end)));
  });
}
