// The line that the page adds under a visitor's message: which tool fits, what a yes would
// mean now, and how to answer. A small model does what stands first and loses its way among
// many choices, so code picks the line by what it can see in the message. Code only points.
// The model reads the message and decides what to file. docs/MODELS.md has the numbers.

import { homeNumbersIn } from "../lib/swap-card.js";
import { plainAnswer } from "../lib/yes-no.js";
import { aboutTopic } from "./about-asks.js";
import { lawTopic } from "./law.js";
import { putsRight, readPlainly } from "./plain-reader.js";

const SAVE = "call website_save_card with";
const TABLE = "call website_read_table";
/** Questions about the rent, which a small model takes for one about the law. */
const RENT = /(?<!what if .*)\bpay (?:more|less)\b|\bhow much\b.*\b(?:rent|pay)\b/i;
/** Which tool knows what, for a question in a language that our patterns cannot read. The first one is what a small model forgets. */
const KNOWS = ": door_knocker if they want the landlords asked, website_explain_page for this page, whether it is real, how it finds rings and what it costs, website_look_up_rights for the law, or website_read_table for the homes and rings here";
/** Words about the home that somebody has, and not about one on offer. */
const THEIR_HOME = /\b(?:my|our) (?:rent|home|flat|house|place)\b|\b(?:i|we)(?:['’]ve| (?:(?:now|only|just|already) )?(?:have|live|pay))\b/i;
const CODE = /\b[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}\b/;
const PUT = /^\W*(?:(?:yes|ok(?:ay)?|no|please|then|now|and|so|let['’]s)\W+)*(?:put|propose|take|try|ask)\b/i;
/** "Ask Saint Brigid's whether SB-19 takes four flights" wants a landlord asked, not the table read. */
const ASK_THEM = /(?:^|[,;] |\bplease |\byou (?:please )?)(?:ask|find out from|check with)\b|(?<!\p{L})(?:frage?n?|pregunt\p{L}+|demande[rz]?|chied\p{L}+|pergunt\p{L}+|zapyta\p{L}+|vra(?:ag|gen))(?!\p{L})/iu;

/**
 * @param {string} message what the visitor wrote
 * @param {{do:string, say:string, field?:string, call?:string[]}} next the page's next step:
 *   its question, the field that it asks for, and the call that a yes agrees to
 * @param {{foreign?:string, last?:string[], turnedDown?:boolean}} about the visitor's language when
 *   it is not English, the fields that their last words filled in, and whether this message has
 *   just turned down what was on offer
 */
export function pageLine(message, { do: now, say, field, call }, { foreign = "", last = [], turnedDown = false } = {}) {
  const cardIsOpen = now === "card";
  const facts = readPlainly(message, say, last);
  const names = [...new Set(facts.map((one) => one.field))].join(" and ");
  const quotes = facts.map((one) => `“${one.quote}”`).join(", ");
  const asks = /[?？؟]\s*$/.test(message);
  const onlyAsks = asks && !/[.!;。]\s/.test(message);
  const inParts = /[,;\n]|[.!] /.test(message);

  const then = foreign ? `Then translate all its sentences into ${foreign}. Write ${foreign} only.` : "Then repeat all its sentences.";
  const step = call && (call[1] ? call.join(" with this request: ") : `${call[0]}.`);
  const yes = call ? ` If they agree to the last question, call ${step}` : "";
  const story = message.length > 140
    ? `The visitor describes their home and wishes here: ${SAVE} every fact. ${then}`
    : `The visitor describes their home, household or wishes here: ${SAVE} every fact they state, and with nothing else. If they state none, ${TABLE}. ${then}`;

  // "Put ring K7PQ-2MX4 to everyone" is what the button says, and what somebody says who comes back to a ring.
  const ring = PUT.test(message) && CODE.exec(message)?.[0];
  if (ring) return `The visitor wants ring ${ring} put to everyone: call go_between with this request: Put ring ${ring} to everyone. ${then}`;
  if (turnedDown) {
    // "I don't like this ring, we need three bedrooms" tells a fact too. "The rent of £505 is too much" is about the ring.
    const theirs = [...new Set(facts.map((one) => one.field))].filter((name) => !name.startsWith("home_") || THEIR_HOME.test(message));
    return theirs.length ? `The visitor turns the last offer down and says something of their own: ${SAVE} ${theirs.join(" and ")}. ${then}` : `The visitor wants to see something else: ${TABLE}. ${then}`;
  }
  // "Sorry, 3" is about what they said before, whatever the page has asked since.
  const right = putsRight(message, last, cardIsOpen).filter((name) => facts.some((one) => one.field === name));
  if (right.length) return `The visitor puts right what they said last: ${SAVE} ${right.join(" and ")}. ${then}`;
  // Three facts or more: somebody describes a home, whatever they ask besides.
  const law = facts.length < 3 && lawTopic(message);
  if (law) return `The visitor asks about the law: call website_look_up_rights with about "${law}", and with the country they name, or else England. ${then}`;
  // The patterns for that are English, and in Italian "scale" are stairs. So a longer text in
  // another language that asks nothing is somebody's story.
  const tells = foreign && cardIsOpen && !asks && message.length > 60;
  const topic = facts.length || tells ? "" : aboutTopic(message);
  if (topic) return `The visitor asks about this page: call website_explain_page with about "${topic}". ${then}`;
  // A plain yes, no or "what now?" can only be about the step on offer.
  const answer = facts.length ? "" : plainAnswer(message);
  if (answer === "next") return `The visitor asks what comes next: ${TABLE}. ${then}`;
  if (call && answer) return `The visitor says ${answer} to the last question: call ${answer === "yes" ? step : "website_read_table."} ${then}`;
  if (cardIsOpen && message.length > 60 && !onlyAsks) return story;
  if (asks && RENT.test(message)) return `The visitor asks about a rent: ${TABLE}. ${then}`;
  if (homeNumbersIn(message).length && facts.length < 3) {
    if (ASK_THEM.test(message)) return `The visitor wants a landlord asked about a home: call go_between with their question. ${then}`;
    if (onlyAsks || !facts.length) return `The visitor asks about a home: ${TABLE}, or go_between if they want a landlord asked. ${then}`;
  }
  // No word about the next step here: a small model takes it for the answer to any question.
  if (onlyAsks || (asks && !facts.length)) return `Do not answer from memory. Call the one tool that knows${foreign ? KNOWS : ""}. ${then}`;
  if (!cardIsOpen) {
    const fact = facts.length
      ? `The visitor seems to state a fact about themselves: ${quotes}. If so, ${SAVE} ${names}.`
      : `If the visitor states a fact about their home, household, wishes or moving dates, even a small one, ${SAVE} it.`;
    return `${fact}${yes} Otherwise call the one tool that fits. ${then}`;
  }
  // The page has asked for one field, and this is a short message.
  const answers = `The visitor answers the question “${say}” here`;
  if (facts.some((one) => one.field === field)) return inParts ? `${answers}, and says more: ${SAVE} ${field} and every other fact they state. ${then}` : `${answers}: ${SAVE} ${field}. ${then}`;
  if (inParts) return story;
  if (facts.length) return `The visitor states a fact here: ${quotes}. So ${SAVE} ${names}. ${then}`;
  return `${answers}: ${SAVE} ${field}. If it is no answer, ${TABLE}. ${then}`;
}
