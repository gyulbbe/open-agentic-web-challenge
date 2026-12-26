// Whose home a part of a message speaks of. "Walter pays £520" and "MC-08 has three bedrooms"
// tell nothing of the writer's own home. That matters once their card is filled in: before that,
// people describe themselves in every way there is.

import { homeNumberIn, PEOPLE } from "./area-names.js";
import { asksSomething, onlyAsked } from "./asking.js";

export const THE_WRITER = /\b(?:i|i'm|im|i've|ive|i'd|i'll|we|we're|we've|weve|we'd|we'll|my|our|me|us|mine|ours|myself|ourselves)\b/i;
const NAMED = new RegExp(`\\b${PEOPLE}\\b`, "i");
/** Somebody without a name: "he's leaving a garden", "somebody writes ‘no stairs’", "more than six people on that board". "They allow pets" and "they put it up to £470" are the writer's landlord, and "they are not allowed here" the writer's pets. */
const SOMEBODY = /\b(?:he|she|they)(?:['’](?:s|ve|re|d|ll))?\b(?! (?:(?:(?:have|had|only|just|also|now|even|do|don['’]?t|won['’]?t) )*(?:allow|accept|charge|let|permit|forbid|ban|rais|increas|put|fix|install|clos|open)|(?:(?:are|is|not|aren['’]?t|isn['’]?t|never|also) )*(?:allowed|permitted|accepted|welcome|forbidden|banned)\b))|\b(?:some|any|every|no) ?(?:body|one)\b(?! of us\b)|\b(?:the|those|these|other|most|many|some|more than \w+) people\b|\b(?:one|the|that|this|some|an?) (?:\w+ )?(?:man|woman|lady|gentleman|guy|bloke|chap)\b/i;
/** Where one part of a sentence ends and the next one begins. */
const PARTS = /[^.!?;,\n]+?(?=[.!?;,\n]|$| (?:and|but|so|while|whereas|because|although)\b)/gi;

/** "MC-08 has three bedrooms", "does Walter need two?": what a home or its tenant has, wants or pays. */
const SAYS_OF_THEM = new RegExp(`(?:\\b${PEOPLE}|\\b[A-Z]{2}[ -]?\\d{2})(?:(?:['’]s)?(?: \\w+){0,2}? (?:has|have|had|is|are|was|were|costs?|pays?|got|gets?|needs?|wants?|lives?|comes?|takes?|accepts?|would|will|could)|['’]s)\\b`, "i");
/** "Offer Tomasz £50" */
const TELLS_TO = /^\W*(?:(?:please|just|ok|okay|and|then|no|yes)\W+)*(?:ask|tell|offer|give|send|pay|slip|bribe|remind|write|call|phone|text|message|put|let|skip|swap)\b/i;

/** "Add a line that I can't manage the stairs much longer": what follows is for somebody else to read, and no wish. "Add that we have a cat" is for the card. */
const TO_PASS_ON = /\b(?:add|put|write|include|slip|attach)\b[^.!?;\n]{0,20}\b(?:lines?|sentences?|paragraphs?|p\.? ?s\.?|(?:notes?|words?) (?:for|to) (?:them|him|her|the \w+|my landlord)),? (?:that|saying|about|because|to say)\b|\b(?:tell|remind|let) (?:them|him|her|the (?:others?|trust|council|union|landlords?)|my landlord|walter|noor|tomasz|(?:the )?duartes?)\b/i;

/** The parts of a text that speak of a home of somebody else, as {start, end}. "HR-12, one bedroom, no lift" may well be the writer's. */
function partsOfOthers(text, somebody) {
  const names = (part) => NAMED.test(part) || (somebody && SOMEBODY.test(part)) || Boolean(homeNumberIn(part));
  if (!names(text)) return [];
  if (!THE_WRITER.test(text) && !(somebody && SOMEBODY.test(text))) return SAYS_OF_THEM.test(text) || TELLS_TO.test(text) || asksSomething(text) ? [{ start: 0, end: text.length }] : [];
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
 * @param {{somebody?:boolean}} about whether "she" is somebody else. Whoever tells a whole story
 *   about their aunt wants a home for her.
 */
export function withoutOthers(text, facts, { somebody = true } = {}) {
  const parts = partsOfOthers(text, somebody);
  const passes = TO_PASS_ON.exec(text);
  if (passes) parts.push({ start: passes.index, end: passes.index + /^[^.!?;\n]*/.exec(text.slice(passes.index))[0].length, passes });
  if (!parts.length) return facts;
  return facts.filter(({ field, quote }) => {
    const at = text.indexOf(quote);
    const around = parts.filter(({ start, end }) => at >= start && at < end);
    return !around.length || (field.startsWith("want_") && !around.some((part) => part.passes || SAYS_OF_THEM.test(text.slice(part.start, part.end))));
  });
}

/** "We have a cat", "my rent is £451". Behind "does", "if" or "once" the same words tell nothing. */
const TELLS_OF_SELF = /(?<!\b(?:do|does|did|can|could|shall|should|will|would|may|might|must|have|has|had|are|am|is|was|were|if|when|whether|suppose|once|until|till|after|before)(?:n['’]?t)? )\b(?:(?:i|we)(?:['’](?:m|re|ve)| am| are| have| live| pay| rent| need| want)|(?:my|our) (?:\w+ ){1,3}?(?:is|are|has|have|costs?))\b/i;

/**
 * The facts that a message states, once the card is filled in. "We have a cat, is that a
 * problem?" states one and asks. "Does my rent stay at £428?" only asks.
 */
export const stated = (text, facts) => facts.filter(({ quote }) => {
  if (!onlyAsked(text, quote)) return true;
  const at = text.indexOf(quote);
  return TELLS_OF_SELF.test(text.slice(text.slice(0, at).search(/[^.,;:!?\n]*$/), at + quote.length));
});
