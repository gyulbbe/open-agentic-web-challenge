// Two things in one message: "Is this real, and who sees my rent?", or "After Easter. Does my
// landlord see any of this?" Here is what the page itself has to say to each of them, so that
// the second question is not lost behind the first, or behind a fact.

import { ABOUT } from "./about.js";
import { aboutTopic } from "./about-asks.js";
import { homesIn } from "./area-names.js";
import { isLeftOpen, questionsBeside, questionsIn } from "./asking.js";
import { lawTopic, lookUpLaw, placeIn } from "./law.js";
import { asksOfRings } from "./ring-talk.js";
import { aboutTheStep, AT_ONCE, isAtOnce, SMALL_TALK } from "./small-talk.js";
import { tableTalk } from "./table-talk.js";

/** More than that is a list of questions, and nobody reads all the answers at once. */
const MOST = 3;

/**
 * What the page says to one English question, or "".
 *
 * @param {string} question
 * @param {{factsWith:(homes:string[]) => Promise<object>, laws:object[], offer:string, isCard:boolean}} table the facts of the
 *   table with some homes, the laws, what the page has just asked, and whether that was about the card
 */
export async function answerTo(question, { factsWith, laws, offer, isCard }) {
  const step = aboutTheStep(question, offer, isCard);
  if (step) return step;
  const homes = homesIn(question);
  const facts = await factsWith(homes);
  if (!isAtOnce(question) && !(facts.best_rings?.length && asksOfRings(question))) {
    const law = lawTopic(question);
    if (law) return lookUpLaw(laws, placeIn(question) || "England", law).say;
    const topic = homes.length ? "" : aboutTopic(question);
    if (topic) return ABOUT[topic];
  }
  return tableTalk(question, facts, [...AT_ONCE, ...SMALL_TALK], true);
}

/** The answers to all of these questions, each only once, and the questions that have none. */
async function answersTo(questions, table) {
  const said = await Promise.all(questions.map((one) => answerTo(one, table)));
  return { say: [...new Set(said.filter(Boolean))].slice(0, MOST), open: questions.filter((one, i) => !said[i] && isLeftOpen(one)) };
}

/** What the page says to a message that asks two things, or null when one answer will do. */
export async function toEach(message, table) {
  const questions = questionsIn(message);
  if (questions.length < 2) return null;
  const { say, open } = await answersTo(questions, table);
  if (say.length < 2) return null;
  // Some answers need the whole message: "The trust said yes for her? Has anybody asked the woman herself?"
  const whole = await answerTo(message, table);
  return whole && !say.includes(whole) ? null : { say: say.join("\n\n"), open };
}

/** What the page says to the questions that stand beside the facts of a message. The facts are known by their words. */
export async function besides(message, quotes, table) {
  const { say, open } = await answersTo(questionsBeside(message, quotes), table);
  return { say: say.join("\n\n"), open };
}
