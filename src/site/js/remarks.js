// With the card filled in, people name numbers, areas and pets without telling anything of
// their own: "£498 I can manage", "put it to the two of them", "I have painted this kitchen by
// myself". This file says which of the reader's finds are such remarks, so that nobody finds a
// fact on their card that they have never told.

import { PlainEnglish } from "../lib/plain-english.js";
import { asksSomething } from "./asking.js";
import { THE_WRITER } from "./others.js";

/** What the page has just said of the home on offer, and what it would ask a landlord about the visitor's own. */
const OFFERS = [/\bYou would get \S+: ([^.]+)\./, /\bWould \S+ take [^:?“”]+: ([^?”]+)\?/];
/** Words that make a wish of what the page has just said: "only Canalside, please", "we do need a lift". */
const WISHES = /\b(?:only|just|nowhere|instead|rather|prefer\w*|want\w*|need\w*|must|ha(?:ve|s) to|make (?:it|that)|change|up to|at most|max(?:imum)?|tops|limit|(?:no|not) more|add(?! that\b)|also|too|as well)\b/i;
/** Words about the home that somebody has: "I pay £498 now", "we have a lift". */
const HAVE_NOW = /\b(?:my|our|mine|ours|now|here|current(?:ly)?)\b|\b(?:i|we)(?:['’](?:ve|m|re)| (?:have|live|pay|rent|am|are))\b/i;
const wordsOf = (text) => new PlainEnglish(text).text.toLowerCase().match(/\d+|(?!(?:the|and|with|for)\b)\p{L}{3,}|\bno\b/gu) ?? [];

/** "Ooh, Canalside. Do it" and "£498 is a lot" repeat words of the offer. They are no wish, and say nothing about the home that the writer has. */
function repeats(quote, question) {
  const its = new Set(OFFERS.flatMap((offer) => wordsOf(offer.exec(question)?.[1] ?? "")));
  const said = wordsOf(quote);
  return its.size > 0 && said.length > 0 && said.every((one) => its.has(one));
}
/** The sentence of a text in which some words stand. */
const sentenceOf = (text, quote) => text.split(/(?<=[.!?;\n])\s+/).find((one) => one.includes(quote)) ?? text;
/** "What if the bot lies and says there is a lift?" */
const SUPPOSES = /^\W*(?:(?:and|but|so|ok|okay|well|now)\W+)*(?:suppose|supposing|imagine|let['’]?s say|say|what if|what happens if|if)\b/i;
/** True when what the reader has found is nothing that the writer tells of themselves: the words of the offer taken up, somebody else's words, or a case that they only think of. */
export function isRemark(text, { field, quote }, question) {
  const sentence = sentenceOf(text, quote);
  if (isCited(text, quote) || (SUPPOSES.test(sentence) && !THE_WRITER.test(sentence))) return true;
  // "Is my rent locked at 498, or can they put it up?" asks about the rent on offer.
  return repeats(quote, question) && ((field.startsWith("want_") && !WISHES.test(sentence.replace(quote, " "))) || (field.startsWith("home_") && (!HAVE_NOW.test(sentence) || asksSomething(sentence))));
}

/** "Say someone wrote ‘no dogs’ as a joke": what stands between quotation marks behind such words is somebody else's. */
function isCited(text, quote) {
  const at = text.indexOf(quote) + /^["“”‘’']?/.exec(quote)[0].length;
  return /\b(?:wrote|writes?|written|says?|said|reads?|puts?|types?|typed|note|sign)\b[^.!?\n]{0,30}(?<![\p{L}])["“‘'][^"”’'.!?\n]*$/iu.test(text.slice(0, at));
}

/** Who will move, and words that say so. "I have to talk to my partner first" tells nobody how many they are. */
const COUNTS = /\b(?:of us|family|just|only|both|we|we're|household)\b/i;
/** "Put it to the two of them", "why does it take four of us" and "there are four of us in this" count the ring. */
const THE_RING = /\bof them$/i;
const IT_TAKES = /\bit takes?(?: all| every one)?(?: the)? $/i;
const IN_THE_RING = /^ (?:(?:all|together|now) )*(?:in (?:this|it|the (?:ring|round|chain|swap|circle|loop))|round|in on (?:this|it)|signing|swapping|who (?:sign|swap|move|have to)\w*|going round)\b(?! (?:flat|home|house|place|one|bedroom|room|tiny|small|little))/i;
const WITH_THEM = /\b(?:mov(?:e|es|ing)|liv(?:e|es|ing)|join(?:s|ing)?|com(?:e|es|ing)|stay(?:s|ing)?|bring(?:s|ing)?|expect\w*|pregnant|born|arriv(?:e|es|ing)|add|count|there(?:'s| is| are| will be)|it's|we're)\b/i;
const NOTHING_ELSE = /^\W*(?:(?:it's|that's|now|actually|also|sorry|no|yes|well|so|for|then|please|too|again|instead|ok|okay|really|together|as well)\W*)*$/i;
/** "We are a couple with a baby", "it is only me and my mother", "on my own with my daughter" */
const THAT_IS_US = /\b(?:we are|we're|i am|i'm|it is|it's|there are|there's|just|only|own|alone|both|for|now|makes|make (?:it|that))(?: an?| the)? $/i;
/** "My son and I need two bedrooms" */
const WE_BOTH = /\b(?:i|me|myself)\b/i;
const NEED = /^ (?:(?:both|really|also|now|just|currently|do) )*(?:(?:need|want)(?! to (?:know|ask|see|talk|think|read|hear|understand)\b)|live|share|would (?:like|love)|(?:are|were) (?:looking|living|after|moving|hoping))\b/i;

/** True when some `people` in a text move with the writer: what stands before and after them says so. */
export function countsThem(people, [before, after]) {
  if (THE_RING.test(people) || IT_TAKES.test(before) || IN_THE_RING.test(after)) return false;
  const around = [before, after];
  return COUNTS.test(people) || WITH_THEM.test([before, people, after].join(" ")) || THAT_IS_US.test(before) || (WE_BOTH.test(people) && NEED.test(after)) || around.every((one) => NOTHING_ELSE.test(one));
}
