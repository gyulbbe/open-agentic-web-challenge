// Two things in one message: "Is this real, and who sees my rent?", or "After Easter. Does my
// landlord see any of this?" Here is what the page itself has to say to each of them, so that
// the second question is not lost behind the first, or behind a fact.

import { ABOUT } from "./about.js";
import { aboutTopic } from "./about-asks.js";
import { homesIn } from "./area-names.js";
import { isLeftOpen, questionsBeside, questionsIn } from "./asking.js";
import { lawTopic, lookUpLaw, placeIn } from "./law.js";
import { filled } from "./ready-answers.js";
import { asksOfRings } from "./ring-talk.js";
import { aboutTheStep, AT_ONCE, isAtOnce, SMALL_TALK } from "./small-talk.js";
import { asksAfterwards, asksWhatGoes, meantHome, tableTalk } from "./table-talk.js";

/** More than that is a list of questions, and nobody reads all the answers at once. */
const MOST = 3;

/**
 * What the page says to one English question, or "".
 *
 * @param {string} question
 * @param {{factsWith:(homes:string[]) => Promise<object>, laws:object[], offer:string, isCard:boolean, ready?:Map<string, string>, surely?:(question:string) => Promise<string>}} table
 *   the facts of the table with some homes, the laws, what the page has just asked, whether that was about the card, the
 *   known questions that bring their answer along, and the answer of the known question that a question surely means
 */
export async function answerTo(question, { factsWith, laws, offer, isCard, ready }) {
  if (ready?.has(question)) return filled(ready.get(question), await factsWith([]));
  const step = aboutTheStep(question, offer, isCard);
  if (step) return step;
  const homes = homesIn(question);
  let facts = await factsWith(homes);
  // What a landlord gets with the ring, and what comes after that, stands on the table.
  const { handed_in: had, to_hand_in: next = had } = facts;
  const isAboutIt = !homes.length && next && (asksWhatGoes(question, next.to) || (had && asksAfterwards(question, had.to)));
  const isReady = isAtOnce(question);
  if (!isAboutIt && !isReady && !(facts.best_rings?.length && asksOfRings(question))) {
    const law = lawTopic(question);
    if (law) return lookUpLaw(laws, placeIn(question) || "England", law).say;
    const topic = homes.length ? "" : aboutTopic(question);
    if (topic) return ABOUT[topic];
  }
  const meant = !isReady && meantHome(question, facts);
  if (meant) facts = await factsWith([meant]);
  return tableTalk(question, facts, [...AT_ONCE, ...SMALL_TALK], true);
}

/** The answers to all of these questions, each only once, and the questions that have none. `surely` knows more ways to ask than the patterns do. */
async function answersTo(questions, table) {
  const said = await Promise.all(questions.map(async (one) => (await table.surely?.(one)) || answerTo(one, table)));
  return { say: [...new Set(said.filter(Boolean))].slice(0, MOST), open: questions.filter((one, i) => !said[i] && isLeftOpen(one)) };
}

const WORD = /^\W*(?:(?:and|so|but|also) )*(\w+)(?: (?:it|this|that|they|he|she|those|these|(?:any|every)(?:thing|one|body))\b)?/i;
/** "Who has said yes so far, and who is still holding out?" and "What were they told, are they waiting?" ask about one thing. */
const goesOn = ([first, second]) => { const [one, other] = [first, second].map((question) => WORD.exec(question) ?? []); return one[1]?.toLowerCase() === other[1]?.toLowerCase() || /\s/.test(other[0]?.trim() ?? ""); };

/** What the page says to a message that asks two things, and which of them it cannot answer, or null when one answer will do. */
export async function toEach(message, table) {
  const questions = questionsIn(message);
  if (questions.length < 2) return null;
  const { say, open } = await answersTo(questions, table);
  if (!say.length || (say.length < 2 && (!open.length || goesOn(questions)))) return null;
  // Some answers need the whole message: "The trust said yes for her? Has anybody asked the woman herself?"
  const whole = await answerTo(message, table);
  return whole && !say.includes(whole) ? null : { say: say.join("\n\n"), open, isHalf: say.length < 2 };
}

/** What the page says to the questions that stand beside the facts of a message. The facts are known by their words. */
export async function besides(message, quotes, table) {
  const { say, open } = await answersTo(questionsBeside(message, quotes), table);
  return { say: say.join("\n\n"), open };
}
