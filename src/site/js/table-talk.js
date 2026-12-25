// What the demo voice says about the table. A model reads the facts in the result of
// website_read_table and words its own answer. A script cannot, so these few patterns pick
// the fact that a plain English question is about.

import { dayWords } from "../lib/dates.js";
import { NO_NUMBER } from "../lib/swap-card.js";

const homeLine = ({ home, landlord, is, wants, note_state: note }) => `- **${home}**${landlord ? ` (${landlord})` : ""}: ${is}${wants ? `. Looking for: ${wants}` : ""}${note ? `. The note was ${note}` : ""}.`;
const dates = (text) => text.split(" to ").map((day) => dayWords(day)).join(" and ");

/** "How much is the rent there?" and "Has it got a lift?" are about the home that the visitor would get. */
const THAT_HOME = /\b(?:there|it|that|this|the (?:new )?(?:home|flat|house|place|rent)|new (?:home|flat|house|place)|(?:i|we)(?:'d| would) (?:get|pay|have))\b/i;
const A_FACT = /\b(?:rent|pay|cost|big|stairs?|steps?|lift|elevator|(?:bed)?rooms?|pets?|cats?|dogs?|garden|balcony|outside|pram|wheelchair|accessible|area|like|nice|where)\b/i;

/** The number of the home that a question means without naming it, or "". */
export function meantHome(request, { homes, best_rings: [best] = [] }) {
  return !homes.length && best && !/\brings?\b/i.test(request) && THAT_HOME.test(request) && A_FACT.test(request) ? /^you would move to (\S+?),/.exec(best.moves)?.[1] ?? "" : "";
}

/** Each question with the answer that the table's facts give, or "" when they give none. */
const TALK = [
  // "Why did Tomasz say no?" People give their names only with their answer.
  [/./, ({ answers }, request) => (Array.isArray(answers) ? answers : []).filter(({ name }) => name !== "not known yet" && name !== "You" && request.toLowerCase().includes(name.toLowerCase().replace(/^the /, ""))).map(({ home, name, said, words }) => `${name} (${home}) said ${said}: “${words}”`).join(" ")],
  [/\b(?:who|what)\b.*\b(?:said|answered|signed|say yes|say no)\b|\banswers\b/i, ({ answers }) => (Array.isArray(answers) ? answers.map(({ home, name, said }) => `- **${name === "not known yet" ? home : name}**: ${said === "waiting" ? "no answer yet" : said}`).join("\n") : answers)],
  [/\bwhat\b.*\b(?:you|have you|did you) (?:saved?|wr[io]te|written|note[d]?|know|got|understand|understood|remember)\b|\b(?:show|read|what(?:'s| is) on|see|check) (?:me )?my card\b|\babout (?:me|us)\b/i, ({ visitor: { home, is, wants, dates: days } }) => `Your card${home === NO_NUMBER ? "" : `, ${home},`} says: ${is}. You are looking for: ${wants}. Dates: ${days.replace(/\d{4}-\d\d-\d\d/g, (day) => dayWords(day))}. If something is wrong, just say it again, or change it by hand under “Your card”.`],
  [/\bwhen\b.*\b(?:move|start|happen|keys?)\b|\b(?:what|which) (?:date|day|month)s?\b|\bhow soon\b/i, ({ best_rings: [best] = [] }) => (best ? `Between ${dates(best.dates)}, if everybody says yes and every landlord agrees in writing. Those are the days that suit all ${best.homes} households in the ring.` : "There is no ring yet, so there is no date. The days that suit every household in a ring come from their cards.")],
  [/\b(?:where|which home|what home|what)\b.*\b(?:i|we)\b.*\b(?:move|get|go|end up|live)\b|\bwho\b.*\b(?:my|our|mine)\b|\b(?:other|another|more|which|how many|best|show me|see|list)\b.*\brings?\b/i, ({ possible_rings: count = 0, best_rings: best = [] }) => (best.length ? `${count === 1 ? "One ring is" : `${count} rings are`} possible. ${best.length > 1 ? "These suit you best" : "It goes like this"}:\n${best.map(({ ring, moves }) => `- **${ring}**: ${moves}`).join("\n")}` : "No ring is possible yet.")],
  [/\bwhy\b.*\b(?:no|not|none|nothing|nobody|didn't|doesn't|isn't|can't)\b/i, ({ best_rings: best }) => (best && !best.length ? "In a ring every home has to fit the household that moves in: bedrooms, stairs, area, rent, pets and dates, and the landlords' house rules. With what is known so far, no ring closes." : "")],
  [/\bhand(?:ing)?\b.*\bin\b|\bsubmit\b/i, () => "The ring goes to your own landlord's website once everybody has said yes. Their assistant opens their own window, and there you check the ring and say how they can reach you. What you type there goes to them and never reaches me."],
  [/\b(?:the|this|that|my|our|your|a) ring\b/i, ({ best_rings: [best] = [] }) => (best ? `**${best.ring}** joins ${best.homes} homes: ${best.moves}. Everybody moves once, between ${dates(best.dates)}.` : "No ring is possible yet.")],
  [/\b(?:any|which|what|find|show|list|are there|do you have|see)\b.*\b(?:homes?|flats?|houses?|bed(?:room)?s?)\b|\bhow many (?:homes|flats|houses)\b/i, ({ lists }) => `I look for rings, not for single homes, because a home here is only free when its household gets another one. Each website can search its own list: ${links(lists)}.`],
  [/\b(?:landlords?|desks?|doors?|websites|council|co-?op|trust|union|noticeboard|harbour row|millrace housing|saint brigid|st\.? brigid|canal quarter|rules)\b/i, ({ lists }, request) => {
    const named = lists.filter(({ landlord }) => request.toLowerCase().includes(landlord.toLowerCase().split(" ").slice(0, 2).join(" ").replace("saint", "").trim()));
    return `Each door on the ring road has a website of its own, with its list, its house rules and an assistant that answers:\n${(named.length ? named : lists).map(({ landlord, link, homes }) => `- [${landlord}](${link}): ${homes === "not asked yet" ? homes : `${homes} homes on its list`}`).join("\n")}`;
  }],
];

function links(lists) {
  return lists.map(({ landlord, link }) => `[${landlord}](${link})`).join(", ").replace(/, ([^,]*)$/, " and $1");
}

/**
 * An answer from the table's facts, or "" when none of them fits the question.
 *
 * @param {string} request the visitor's question
 * @param {object} facts the result of website_read_table
 * @param {[RegExp, string][]} always answers that need no facts. They go before the table's own.
 */
export function tableTalk(request, facts, always = []) {
  if (facts.homes.length) return facts.homes.map(homeLine).join("\n");
  const ready = always.find(([asks]) => asks.test(request));
  if (ready) return ready[1];
  for (const [asks, answer] of TALK) {
    const said = asks.test(request) && answer(facts, request);
    if (said) return said;
  }
  return "";
}
