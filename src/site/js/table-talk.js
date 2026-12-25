// What the demo voice says about the table. A model reads the facts in the result of
// website_read_table and words its own answer. A script cannot, so these few patterns pick
// the fact that a plain English question is about.

import { dayWords } from "../lib/dates.js";
import { NO_NUMBER } from "../lib/swap-card.js";
import { VISITORS } from "./visitors.js";

const homeLine = ({ home, landlord, is, wants, note_state: note }) => `- **${home}**${landlord ? ` (${landlord})` : ""}: ${is}${wants ? `. Looking for: ${wants}` : ""}${note ? `. The note was ${note}` : ""}.`;
const dates = (text) => text.split(" to ").map((day) => dayWords(day)).join(" and ");

/** "How much is the rent there?" and "Has it got a lift?" are about the home that the visitor would get. */
const THAT_HOME = /\b(?:there|it|that|this|the (?:new )?(?:home|flat|house|place|rent)|new (?:home|flat|house|place)|(?:i|we)(?:'d| would) (?:get|pay|have))\b/i;
const A_FACT = /\b(?:rent|pay|cost|big(?:ger)?|small(?:er)?|size|floors?|stairs?|steps?|lift|elevator|(?:bed)?rooms?|pets?|cats?|dogs?|garden|balcony|outside|pram|wheelchair|accessible|area|like|nice|where)\b/i;

/** The number of the home that a question means without naming it, or "". */
export function meantHome(request, { homes, best_rings: [best] = [] }) {
  return !homes.length && best && !/\brings?\b/i.test(request) && THAT_HOME.test(request) && A_FACT.test(request) ? /^You would get (\S+?):/.exec(best.moves)?.[1] ?? "" : "";
}

/** True when a request names somebody. "The Duartes" are also "the Duarte family". */
const names = (request, name) => new RegExp(`\\b${name.replace(/^The |s$/g, "")}`, "i").test(request);
/** What the people whom a request names have answered. They give their names only with an answer. */
const theirAnswers = ({ answers }, request) => (Array.isArray(answers) ? answers : []).filter(({ name }) => name !== "not known yet" && name !== "You" && names(request, name)).map(({ home, name, said, words }) => `${name} (${home}) said ${said}: “${words}”`);
/** The four people whom the page introduces by itself. */
const theirLines = (request) => Object.values(VISITORS).filter(({ name }) => names(request, name)).map(({ name, home, line }) => `${name} (${home}): ${line}`);
/** The rings that count now, each in a line. */
const ringLines = (best) => best.map(({ ring, moves }) => `- **${ring}**: ${moves}`).join("\n");

/** Questions about the rings, or about what came out for the visitor. */
const RINGS = new RegExp([
  "\\b(?:where|which home|what home|what)\\b.*\\b(?:i|we)\\b.*\\b(?:move|get|go|end up|live)\\b", "\\bwho\\b.*\\b(?:my|our|mine)\\b", "\\bwho (?:moves|goes|gets)\\b",
  "\\b(?:other|another|more|which|how many|best|show me|see|list|is there an?|any)\\b.*\\brings?\\b(?! road)", "\\bbest (?:one|choice|option)\\b", "\\b(?:did|have) you (?:find|found)\\b", "\\bany (?:luck|results?)\\b",
  "\\b(?:can|could|would|does|will|is there) (?:any|some)(?:body|one)\\b.*\\b(?:swap|wants?|takes?)\\b", "\\b(?:can|could|may)\\b.*\\b(?:i|we)\\b.*\\b(?:swap|move|exchange)\\b",
].join("|"), "i");

/** Each question with the answer that the table's facts give, or "" when they give none. */
const TALK = [
  // "Who is Noor?"
  [/\bwho(?:['’]s| is| are| was| were)\b/i, (facts, request) => [...theirLines(request), ...theirAnswers(facts, request)].join("\n")],
  // "Why did Tomasz say no?" Somebody who has not been asked yet has only said what they need.
  [/./, (facts, request) => theirAnswers(facts, request).join(" ") || theirLines(request).join("\n")],
  [/\b(?:who|what)\b.*\b(?:said|answered|signed|say yes|say no)\b|\banswers\b|\b(?:has|have|did) (?:everybody|everyone|they all|all of them)\b/i, ({ answers }) => (Array.isArray(answers) ? answers.map(({ home, name, said }) => `- **${name === "not known yet" ? home : name}**: ${said === "waiting" ? "no answer yet" : said}`).join("\n") : answers)],
  [/\bwhat\b.*\b(?:you|have you|did you) (?:saved?|wr[io]te|written|note[d]?|know|got|understand|understood|remember)\b|\b(?:show|read|what(?:'s| is) on|see|check) (?:me )?my card\b|\babout (?:me|us)\b/i, ({ visitor: { home, is, wants, dates: days } }) => `Your card${home === NO_NUMBER ? "" : `, ${home},`} says: ${is}. You are looking for: ${wants}. Dates: ${days.replace(/\d{4}-\d\d-\d\d/g, (day) => dayWords(day))}. If something is wrong, just say it again, or change it by hand under “Your card”.`],
  [/\bwhen\b.*\b(?:move|start|happen|keys?)\b|\b(?:what|which) (?:date|day|month)s?\b|\bhow soon\b/i, ({ best_rings: [best] = [] }) => (best ? `Between ${dates(best.dates)}, if ${best.said ? "" : "everybody says yes and "}every landlord agrees in writing. Those are the days that suit all ${best.homes} households in the ring.` : "There is no ring yet, so there is no date. The days that suit every household in a ring come from their cards.")],
  [/\bnotes?\b|\badverts?\b|\bwho wrote\b|\bwhy\b.*\bread them\b/i, ({ lists }) => { const board = lists.find(({ landlord }) => /Canal Quarter/.test(landlord)); return `People pinned up notes in their own words, in 15 languages, on [the board of ${board.landlord}](${board.link}). I read those that could close a ring for you, if they say the right thing. Every note that I have read stands under “Notes and rings”, with the words I used marked.`; }],
  [/\bhow many (?:homes|flats|houses|cards|households|people)\b|\bhow big is (?:the|this) town\b/i, ({ lists }) => { const came = lists.filter(({ homes }) => Number.isInteger(homes)); return came.length ? `${came.reduce((sum, { homes }) => sum + homes, 0)} homes are on the lists that came in: ${came.map(({ landlord, homes }) => `${homes} from ${landlord}`).join(", ")}.` : "No list has come in yet, so I know of no homes."; }],
  [RINGS, ({ possible_rings: count = 0, best_rings: best = [] }) => {
    if (!best.length) return "No ring is possible yet.";
    if (best[0].said) return `This is the ring to which everybody has said yes:\n${ringLines(best)}`;
    return `${count === 1 ? "One ring is" : `${count} rings are`} possible. ${best.length > 1 ? "These suit you best" : "It goes like this"}:\n${ringLines(best)}`;
  }],
  // "Why did he say no?"
  [/\bwhy\b.*\b(?:say|said|answer(?:ed)?|refused?|drop(?:ped)?|out)\b/i, ({ answers }) => (Array.isArray(answers) ? answers : []).filter(({ said }) => said === "no").map(({ home, name, words }) => `${name} (${home}) said no: “${words}”`).join(" ")],
  [/\bwhy\b.*\b(?:no|not|none|nothing|nobody|didn't|doesn't|isn't|can't)\b/i, ({ best_rings: best }) => (best && !best.length ? "In a ring every home has to fit the household that moves in: bedrooms, stairs, area, rent, pets and dates, and the landlords' house rules. With what is known so far, no ring closes." : "")],
  [/\bhand(?:ing)?\b.*\bin\b|\bsubmit\b/i, () => "The ring goes to your own landlord's website once everybody has said yes. Their assistant opens their own window, and there you check the ring and say how they can reach you. What you type there goes to them and never reaches me."],
  [/\b(?:the|this|that|my|our|your|a) ring\b(?! road)/i, ({ best_rings: [best] = [] }) => (best ? `**${best.ring}** joins ${best.homes} homes. ${best.moves}. Everybody moves once, between ${dates(best.dates)}.` : "No ring is possible yet.")],
  [/^(?!.*\b(?:my|our) (?:\w+ )?(?:homes?|flats?|houses?)\b|.*\bwhat if\b|.*\bhouse rules\b).*\b(?:any|which|what|find|show|list|are there|do you have|see)\b.*\b(?:homes?|flats?|houses?|bed(?:room)?s?)\b/i, ({ lists }) => `I look for rings, not for single homes, because a home here is only free when its household gets another one. Each website can search its own list: ${links(lists)}.`],
  [/\b(?:landlords?|desks?|doors?|websites|council|co-?op|trust|union|noticeboard|harbour row|millrace housing|saint brigid|st\.? brigid|canal quarter|rules|ring road|who are they|which list|the lists)\b/i, ({ lists }, request) => {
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
