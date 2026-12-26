// Two things in one message: "Is this real, and who sees my rent?", or "After Easter. Does my
// landlord see any of this?" Here is what the page itself has to say to each of them, so that
// the second question is not lost behind the first, or behind a fact.

import { ABOUT } from "./about.js";
import { aboutTopic } from "./about-asks.js";
import { homesIn } from "./area-names.js";
import { asksSomething, isLeftOpen, OR, questionsBeside, questionsIn } from "./asking.js";
import { lawTopic, lookUpLaw, placeIn } from "./law.js";
import { filled } from "./ready-answers.js";
import { asksOfRings } from "./ring-talk.js";
import { inShort } from "./short-words.js";
import { aboutTheStep, AT_ONCE, isAtOnce, SMALL_TALK, tellsThem } from "./small-talk.js";
import { asksAfterwards, asksWhatGoes, meantHome, newsOfThem, steppedBack, tableTalk } from "./table-talk.js";
import { isWorry, onlyJudges, worry } from "./worries.js";

/** What the demo voice says to a question that has no answer here. */
export const NO_ANSWER = "I am only a script, and have no answer to that.";
/** More than that is a list of questions, and nobody reads all the answers at once. */
const MOST = 3;

/**
 * What the page says to one English question, or "".
 *
 * @param {string} question
 * @param {{factsWith:(homes:string[]) => Promise<object>, laws:object[], offer:string, isCard:boolean, ready?:Map<string, string>, surely?:(question:string) => Promise<string>, look?:(question:string) => string}} table
 *   the facts of the table with some homes, the laws, what the page has just asked, whether that was about the card, the
 *   known questions that bring their answer along, the answer of the known question that a question surely means, and
 *   the homes for somebody who looks through the lists
 */
export async function answerTo(question, { factsWith, laws, offer, isCard, ready, look }) {
  if (ready?.has(question)) return filled(ready.get(question), await factsWith([]));
  const step = aboutTheStep(question, offer, isCard) || look?.(question);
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

/** What the page says to a message of a few words, such as "Really?", and to "Walter wants out", or "". */
export async function inAWord(message, table) {
  const { say = "", same, then } = inShort(message, table.offer, table.isCard) ?? {};
  if (same) return [await answerTo(same, table), then].filter(Boolean).join(" ");
  return say || (steppedBack(message) && !lawTopic(message) ? newsOfThem(message, await table.factsWith([])) : "");
}

/** The answers to all of these questions, each only once, and the questions that have none. `surely` knows more ways to ask than the patterns do. */
async function answersTo(questions, table, first = () => "") {
  const said = await Promise.all(questions.map((one) => one.replace(OR, "")).map(async (one) => first(one) || (await inAWord(one, table)) || (await table.surely?.(one)) || answerTo(one, table)));
  // "Does the AI find the ring or is it normal code?" is one question to the known ones, and an answer needs no second heading.
  const [plain, seen] = [(one) => one.replace(/^\*\*[^*]+\*\* /, ""), new Set()];
  const once = said.filter((one) => one && !seen.has(plain(one)) && seen.add(plain(one)));
  return { say: once.slice(0, MOST), open: questions.filter((one, i) => !said[i] && isLeftOpen(one)) };
}

const WORD = /^\W*(?:(?:and|so|but|also) )*(\w+)(?: (?:it|this|that|they|he|she|those|these|(?:any|every)(?:thing|one|body))\b)?/i;
/** "What would they need?" leans on what was asked before it. */
const LEANS = /^\W*(?:[\w']+\W+){1,4}(?:it|this|that|they|them|those|these|he|she|one)\b(?:\W+[\w']+){0,3}\W*$/i;
const WHAT_ABOUT = /^\W*(?:(?:and|so|but) )?(?:what|how) about\b/i;
/** "Who has said yes so far, and who is still holding out?" and "What were they told, are they waiting?" ask about one thing. */
const goesOn = ([first, second]) => {
  if (LEANS.test(second) || WHAT_ABOUT.test(second)) return true;
  const [one, other] = [first, second].map((question) => WORD.exec(question) ?? []);
  return one[1]?.toLowerCase() === other[1]?.toLowerCase() || /\s/.test(other[0]?.trim() ?? "");
};

/** What the page says to a message that asks two things, and which of them it cannot answer, or null when one answer will do. */
export async function toEach(message, table) {
  const questions = questionsIn(message);
  if (questions.length < 2) return null;
  const { say, open } = await answersTo(questions, table);
  if (!say.length || (say.length < 2 && !open.length)) return null;
  // Some answers need the whole message: "The trust said yes for her? Has anybody asked the woman herself?"
  const whole = await answerTo(message, table);
  if (whole && !say.includes(whole)) return null;
  // "How do you find a ring? Does the AI do that?" has one answer, and nothing is left over.
  const isOne = say.length < 2 && goesOn(questions);
  return isOne && whole ? null : { say: say.join("\n\n"), open: isOne ? [] : open, isHalf: say.length < 2 };
}

const NOT_PASSED_ON = "What you want to tell them does not go along: only rings, and the answers to them, go from household to household.";

/** What the page says to what somebody asks together with their yes: "How long do they have?" and "but don't tell them my name". It is about that step first of all. */
export const withYes = (parts, table) => answersTo(parts.flatMap((one) => (asksSomething(one) && !isWorry(one) ? questionsIn(one) : [one])), table, (one) => aboutTheStep(one, table.offer, table.isCard) || (tellsThem(one) ? NOT_PASSED_ON : ""));

/** What the page says to the questions that stand beside the facts of a message. The facts are known by their words. */
export async function besides(message, quotes, table) {
  const questions = questionsBeside(message, quotes);
  // In "We are five, is that too many?" the question means the fact.
  const worried = questions.every(onlyJudges) ? worry(message, await table.factsWith([])) : "";
  if (worried) return { say: worried, open: [] };
  const { say, open } = await answersTo(questions, table);
  return { say: say.join("\n\n"), open };
}
