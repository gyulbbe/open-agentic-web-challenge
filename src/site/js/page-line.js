// The line that the page adds under a visitor's message: which tool fits, what a yes would
// mean now, and how to answer. A small model does what stands first and loses its way among
// many choices, so code picks the line by what it can see in the message. Code only points.
// The model reads the message and decides what to file. docs/MODELS.md has the numbers.

import { plainAnswer } from "../lib/yes-no.js";
import { aboutTopic } from "./about.js";
import { readPlainly } from "./plain-reader.js";

const SAVE = "call website_save_card with";
const TABLE = "call website_read_table";

/**
 * @param {string} message what the visitor wrote
 * @param {{do:string, say:string, field?:string, call?:string[]}} next the page's next step:
 *   its question, the field that it asks for, and the call that a yes agrees to
 * @param {string} foreign the visitor's language when it is not English, or ""
 */
export function pageLine(message, { do: now, say, field, call }, foreign = "") {
  const cardIsOpen = now === "card";
  const facts = readPlainly(message, cardIsOpen ? say : "");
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

  const topic = facts.length ? "" : aboutTopic(message);
  if (topic) return `The visitor asks about this page: call website_explain_page with ${topic}. ${then}`;
  // A plain yes or no can only be about the step on offer.
  const answer = call && !facts.length ? plainAnswer(message) : "";
  if (answer) return `The visitor says ${answer} to the last question: call ${answer === "yes" ? step : "website_read_table."} ${then}`;
  if (cardIsOpen && message.length > 60 && !onlyAsks) return story;
  if (onlyAsks || (asks && !facts.length)) return `Do not answer from memory. Call the one tool that knows.${yes} ${then}`;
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
