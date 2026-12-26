// What the demo voice says about the table. A model reads the facts in the result of
// website_read_table and words its own answer. A script cannot, so these few patterns pick
// the fact that a plain English question is about.

import { dayWords, spanWords, toDate } from "../lib/dates.js";
import { inOurWords } from "../lib/spelling.js";
import { NO_NUMBER } from "../lib/swap-card.js";
import { VISITORS } from "./visitors.js";

const homeLine = ({ home, landlord, is, wants, note_state: note }) => `- **${home}**${landlord ? ` (${landlord})` : ""}: ${is}${wants ? `. Looking for: ${wants}` : ""}${note ? `. The note was ${note}` : ""}.`;
const dates = (text) => { const [from, to] = text.split(" to ").map(toDate); return spanWords({ from, to }); };

/** "How much is the rent there?" and "Has it got a lift?" are about the home that the visitor would get. */
const THAT_HOME = /\b(?:there|it|that|this|the (?:new )?(?:home|flat|house|place|rent)|new (?:home|flat|house|place|rent)|(?:i|we)(?:'d|'ll| would| will) (?:get|pay|have)|(?:would|will) (?:i|we) (?:get|pay|have)|(?:would|will) (?:my|our) (?:new )?rent)\b/i;
const A_FACT = /\b(?:rent|pay|cost|big(?:ger)?|small(?:er)?|size|floors?|stairs?|steps?|lift|elevator|(?:bed)?rooms?|pets?|cats?|dogs?|garden|balcony|outside|pram|wheelchair|accessible|area|like|nice|where)\b/i;

/** The number of the home that a question means without naming it, or "". */
export function meantHome(request, { homes, best_rings: [best] = [] }) {
  return !homes.length && best && !/\brings?\b/i.test(request) && THAT_HOME.test(request) && A_FACT.test(request) ? /^You would get (\S+?):/.exec(best.moves)?.[1] ?? "" : "";
}

/** True when a request names somebody. "The Duartes" are also "the Duarte family". */
const names = (request, name) => new RegExp(`\\b${name.replace(/^The |s$/g, "")}`, "i").test(request);
/** What the people whom a request names have answered. They give their names only with an answer. */
const theirNames = ({ answers }) => (Array.isArray(answers) ? answers : []).filter(({ name }) => name !== "not known yet" && name !== "You");
const theirAnswers = (facts, request) => theirNames(facts).filter(({ name }) => names(request, name)).map(({ home, name, said, words }) => `${name} (${home}) said ${said}: “${words}”`);
/** The four people whom the page introduces by itself. */
const theirLines = (request) => Object.values(VISITORS).filter(({ name }) => names(request, name)).map(({ name, home, line }) => `${name} (${home}): ${line}`);
/** The rings that count now, each in a line. */
const ringLines = (best) => best.map(({ ring, moves }) => `- **${ring}**: ${moves}`).join("\n");

/** The desks that a request names. "St Brigid's" is Saint Brigid's, and "Net Loft" is Net Loft Homes. */
const landlordsIn = (request, lists) => {
  const plain = (text) => text.toLowerCase().replace(/\bst\.? /g, "saint ").replace(/['’]/g, "");
  return lists.filter(({ landlord }) => plain(request).includes(plain(landlord).split(" ").slice(0, 2).join(" ")));
};
/** The lists that have come in. */
const cameIn = ({ lists }) => lists.filter(({ homes }) => Number.isInteger(homes));
const noRing = (facts) => (!cameIn(facts).length ? "I have not looked yet, because no list has come in." : facts.set_aside_by_the_visitor ? `No other ring is possible yet. You set ${facts.set_aside_by_the_visitor.join(" and ")} aside.` : "No ring is possible yet.");
/** The desks as a list of links. */
const doorLines = (lists) => lists.map(({ landlord, link, homes }) => `- [${landlord}](${link}): ${homes === "not asked yet" ? homes : `${homes} homes on its list`}`).join("\n");

/** Questions about the rings, or about what came out for the visitor. */
const RINGS = new RegExp([
  "\\b(?:where|which home|what home|what)\\b.*\\b(?:i|we)\\b.*\\b(?:move|get|go|end up|live)\\b", "\\bwho\\b.*\\b(?:my|our|mine)\\b", "\\bwho (?:moves|goes|gets)\\b",
  "\\b(?:other|another|more|which|how many|best|show me|see|list|is there an?|any)\\b.*\\brings?\\b(?! road)", "\\bbest (?:one|choice|option)\\b", "\\b(?:did|have) you (?:find|found)\\b", "\\bany (?:luck|results?)\\b",
  "\\b(?:can|could|would|does|will|is there) (?:any|some)(?:body|one)\\b.*\\b(?:swap|wants?|takes?)\\b", "\\b(?:can|could|may)\\b.*\\b(?:i|we)\\b.*\\b(?:swap|move|exchange)\\b",
].join("|"), "i");

/** The best ring in a sentence or two. */
function ringLine(facts) {
  const [best] = facts.best_rings ?? [];
  return best ? `**${best.ring}** joins ${best.homes} homes. ${best.moves}. Everybody moves once, ${dates(best.dates)}.` : noRing(facts);
}

/** What the visitor's card says now. */
const cardLine = ({ visitor: { home, is, wants, dates: days } }) => {
  if (![is, wants, days].some((words) => /\d|[A-Z]|studio|no steps|pets/.test(words))) return "Your card is still empty. Tell me about your home in your own words, and I fill it in.";
  const open = days === "open" ? "The dates are open." : `Dates: ${days.replace(/\d{4}-\d\d-\d\d/g, (day) => dayWords(day)).replace(/^not stated to /, "until ").replace(/^(.+) to not stated$/, "from $1")}.`;
  return `Your card${home === NO_NUMBER ? "" : `, ${home},`} says: ${is}. You are looking for: ${wants}. ${open} If something is wrong, just say it again, or change it by hand under “Your card”.`;
};
const FACT = "(?:bedrooms?|rooms|beds|stairs|flights?|rent|areas?|pets?|people)";
/** "What does my card say?" and "How many bedrooms do I have?" */
const MY_CARD = new RegExp([
  "\\bwhat\\b.*\\b(?:you|have you|did you) (?:saved?|wr[io]te|written|note[d]?|know|got|understand|understood|remember)\\b", "\\b(?:show|read|what(?:'s| is)|see|check)\\b.*\\bmy card\\b", "\\b(?:which|what|how (?:much|many))\\b.*\\b(?:did|have) (?:you|i|we) (?:put|note|write|written|enter(?:ed)?|fill(?:ed)?|save|saved)\\b", "\\bmy card\\b.*\\b(?:say|right|correct|complete)\\b", "\\babout (?:me|us)\\b", "\\bwhat(?:'s| is| has been| was| stands)\\b.*\\b(?:written|noted|saved|stands?|on)\\b.*\\bmy card\\b",
  "\\bwhat (?:did|have) (?:i|we) (?:say|said|tell|told|write|written)\\b", `\\b(?:how many|how much|which|what)\\b.*\\b${FACT}\\b.*\\b(?:do|did) (?:i|we) (?:have|need|want|pay|say|said)\\b`, "\\bwhat(?:'s| is| are) my (?:rent|area|wish(?:es)?|home|dates?)\\b", "\\bhow much (?:do|can) (?:i|we) pay\\b",
].join("|"), "i");

/** "Has anybody said yes yet?" */
const ANSWERS = /\b(?:who|what)\b.*\b(?:said|answered|signed|agreed|replied|say yes|say no)\b|\b(?:who|which|whose|how many)\b.*\bwaiting (?:for|on)\b|\banswers\b|\b(?:has|have|did) (?:(?:any|every|some)(?:body|one)|they all|all of them|the others)\b/i;
/** "How many homes are there?" */
const HOW_MANY = /\bhow many (?:homes|flats|houses|cards|households|people)\b(?!.*\brings?\b(?! road))/i;
const HOW_MANY_RINGS = /\bhow many (?:[\w-]+ ){0,3}(?:rings?|circles?|groups?|chains?|loops?|match(?:es)?)\b/i;

/** True when an English question can only be about the homes, the rings, the answers or the card on this table. */
export const asksTheTable = (text) => { const said = inOurWords(text); return [MY_CARD, ANSWERS, HOW_MANY, HOW_MANY_RINGS].some((one) => one.test(said)); };

/** What people ask once their landlord has the ring. */
const REFERENCE = /\b(?:reference|receipt|ref (?:no|number)|case (?:no|number))\b/i;
const WAITS = /^(?!.*\b(?:laws?|legal\w*|allowed|rights?|england|wales|scotland|ireland)\b).*(?:\bwhen\b.*\b(?:hear|know|find out|answer(?:s|ed)?|repl(?:y|ies)|decide[sd]?|decision|get back|respond|be told|agrees?)\b|\bhow (?:long|soon|much longer|many (?:days|weeks|months))\b|\b(?:by|until) (?:when|(?:what|which) (?:day|date))\b)/i;
const OTHERS = /\b(?:what|how|who|do|does|must|should|when)\b.*\b(?:the (?:others?|rest)|every(?:one|body) else|the other (?:\w+ )?(?:households?|tenants?|people|landlords?|families|homes?))\b/i;
const DONE = new RegExp([
  "\\b(?:is|was) (?:that|this|it) (?:it|all|everything|the end|done|finished|over|enough|in)\\b", "\\b(?:are|am|have) (?:we|i|you) (?:\\w+ )?(?:done|finished|through)\\b", "\\b(?:anything|something) (?:else|more)\\b", "\\bwhat(?: else| more)? (?:do|should|must|can|shall|will) (?:i|we)\\b.*\\b(?:do|now|next|then)\\b", "\\bwhat(?: else| more)? (?:happens?|comes?|is left|remains|will happen)\\b",
  "\\b(?:pack|boxes|movers|removals?|notice|keys)\\b", "\\bwho (?:\\w+ )?(?:has|have|needs?|must)(?: to)? (?:agree|sign|say yes)\\b", "\\b(?:did|do|does|have|has|if) (?:they|it|the (?:landlord|council)|my (?:landlord|council|ring|application)|the ring)\\b.*\\b(?:g[eo]t|have|received?|arrived?|gone|go(?:ne)? through|come)\\b", "\\b(?:status|progress|application)\\b",
].join("|"), "i");
/** "And if they never answer?" is what the time limit in the law is about. */
const SILENCE = /\b(?:if|when|suppose|and)\b.*(?:n't|\bnot|\bnever|\bnobody|\bno one)\b.*\b(?:answers?|repl(?:y|ies)|responds?|get back|hear|heard|write back)\b|\b(?:haven't|have not|never) (?:heard|(?:got|had) an? (?:answer|reply))\b|(?:n't|\bnot|\bnever) (?:answered|replied|responded|got back)\b|\bno (?:answer|reply)\b|\bignor(?:e[sd]?|ing) (?:me|us|it)\b/i;

/** What somebody asks about the ring that their landlord has: "silence" for the law's time limit, "ring" for what the table tells, or "". */
export function asksAfterwards(text) {
  const said = inOurWords(text);
  if (SILENCE.test(said)) return "silence";
  return [REFERENCE, WAITS, OTHERS, DONE].some((one) => one.test(said)) ? "ring" : "";
}

/** Each question with the answer that the table's facts give, or "" when they give none. */
const TALK = [
  [REFERENCE, ({ handed_in: one }) => (one ? `Your reference is ${one.reference}. ${one.to} gave it to you when it took your ring in.${one.out_of_date ? " You have changed your card since then, so tell them about it." : ""} It stands under “Hand it in”, below the picture.` : "You have no reference yet. Your landlord gives you one when it takes a ring in.")],
  [WAITS, ({ handed_in: one }) => (one ? one.answers_by ? `${one.to} answers by ${dayWords(one.answers_by)}. The other landlords in the ring give answers of their own. Nobody moves before all of them have agreed in writing.` : `${one.to} has not said by when it answers. Ask it, with your reference ${one.reference}.` : "")],
  [/\bwho (?:lives|lived|is) (?:there|in)\b|\bwho are the (?:other|others|rest)\b|\bwho else\b.*\b(?:rings?|swap|in it)\b/i, (facts) => theirNames(facts).filter(({ said }) => !/earlier/.test(said)).map(({ home, name, said }) => `- **${name}** (${home}): ${said}`).join("\n") || "The lists carry no names. People give theirs with their answer, when a ring is put to them."],
  // "Who is Noor?"
  [/\bwho(?:['’]s| is| are| was| were)\b/i, (facts, request) => [...theirLines(request), ...theirAnswers(facts, request)].join("\n")],
  // "Why did Tomasz say no?" Somebody who has not been asked yet has only said what they need.
  [/./, (facts, request) => theirAnswers(facts, request).join(" ") || theirLines(request).join("\n")],
  [ANSWERS, ({ answers }) => (Array.isArray(answers) ? answers.map(({ home, name, said }) => `- **${name === "not known yet" ? home : name}**: ${said === "waiting" ? "no answer yet" : said}`).join("\n") : answers)],
  [MY_CARD, cardLine],
  [/\bwhy\b.*\b(?:this|that|the first) (?:one|ring|choice|order)\b|\bwhy (?:me|us|them|these)\b/i, ({ best_rings: [best] = [] }) => (best ? "Because every home in it suits the household that moves in, on all of the facts that people gave. When several rings are possible, I put first the one in which the least lucky household still does best, and then the shorter one." : "")],
  [/\bwhen\b.*\b(?:move|start|happen|keys?)\b|\b(?:what|which) (?:date|day|month)s?\b|\bhow soon\b/i, ({ best_rings: [best] = [] }) => (best ? `You would move ${dates(best.dates)}, if ${best.said ? "" : "everybody says yes and "}every landlord agrees in writing. Those are the days that suit all ${best.homes} households in the ring.` : "There is no ring yet, so there is no date. The days that suit every household in a ring come from their cards.")],
  [OTHERS, ({ handed_in: one }) => (one?.next ? "Each of the other households hands the same ring in to its own landlord. Send them the link under “Hand it in”, below the picture: it brings every signature along." : "")],
  [DONE, ({ handed_in: one }) => one?.next ?? ""],
  [/\bnotes?\b|\badverts?\b|\bwho wrote\b|\bwhy\b.*\bread them\b/i, ({ lists }) => { const board = lists.find(({ landlord }) => /Canal Quarter/.test(landlord)); return `People pinned up notes in their own words, in 15 languages, on [the board of ${board.landlord}](${board.link}). Only those that could close a ring for you are read, if they say the right thing. Every note that has been read stands under “Notes and rings”, with the words that count marked.`; }],
  [/\bcheck\w*\b.*\bsignatures?\b|\bsignatures?\b.*\bcheck/i, ({ handed_in: to }) => (to ? `Yes. ${to.to} checked every signature again, in its own window, before it gave you the reference ${to.reference}.` : "This page checks every signature as soon as it is there. Your landlord checks them all again when you hand the ring in.")],
  [/\bhow many (?:homes|flats|houses|cards|households|people)\b(?!.*\brings?\b(?! road))|\bhow big is (?:the|this) town\b|\b(?:most|fewest|biggest|largest|longest|smallest|shortest)\b.*\b(?:homes|flats|list|landlord)\b|\b(?:landlord|list|desk|door)s?\b.*\b(?:most|fewest|biggest|largest|longest|smallest)\b/i, (facts) => { const came = cameIn(facts); return came.length ? `${came.reduce((sum, { homes }) => sum + homes, 0)} homes are on the lists that came in: ${came.map(({ landlord, homes }) => `${homes} from ${landlord}`).join(", ")}.` : "No list has come in yet, so I know of no homes."; }],
  // A code that is on nobody's table, such as the one of a ring that has fallen apart.
  [/\b[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}\b/, ({ best_rings: best = [] }, request) => { const [code] = /\b[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}\b/.exec(request); const ring = best.find((one) => one.ring === code); return ring ? ringLines([ring]) : `There is no ring ${code} on the table now.`; }],
  [/\bhow many (?:homes|flats|houses|cards|households|families|people|moves)\b.*\brings?\b(?! road)/i, ringLine],
  [RINGS, (facts) => {
    const { possible_rings: count = 0, best_rings: best = [] } = facts;
    if (!best.length) return noRing(facts);
    if (best[0].said) return `This is the ring to which everybody has said yes:\n${ringLines(best)}`;
    return `${count === 1 ? "One ring is" : `${count} rings are`} possible. ${best.length > 1 ? "These suit you best" : "It goes like this"}:\n${ringLines(best)}`;
  }],
  // "Why did he say no?"
  [/\bwhy\b.*\b(?:say|said|answer(?:ed)?|refused?|drop(?:ped)?|out|br[eo]a?ke?n?|fail(?:ed)?|f[ae]ll(?:en)? apart)\b|\bwhat(?:['’]s| is| has| went| happened| did| broke)?\b.*\b(?:wrong|happened|broke)\b/i, (facts, request) => theirNames(facts).filter(({ said }) => said === "no" || (/^no\b/.test(said) && /\b(?:why|wrong|broke)\b/i.test(request))).map(({ home, name, said, words }) => `${name} (${home}) said ${said}: “${words}”`).join(" ")],
  [/\bwhy\b.*\b(?:no|not|none|nothing|nobody|didn't|doesn't|isn't|can't)\b/i, ({ best_rings: best }) => (best && !best.length ? "In a ring every home has to fit the household that moves in: bedrooms, stairs, area, rent, pets and dates, and the landlords' house rules. With what is known so far, no ring closes." : "")],
  // The rent of "that home" is on its card. Without a ring there is no such home.
  [/\b(?:how much|what)\b.*\b(?:rent|pay)\b/i, ({ best_rings: best = [] }) => (best.length ? "" : "That depends on the ring. When one closes for you, I can tell you the rent of the home that you would get.")],
  [/\bhand(?:ing)?\b.*\bin\b|\bsubmit\b/i, () => "The ring goes to your own landlord's website once everybody has said yes. Their assistant opens their own window, and there you check the ring and say how they can reach you. What you type there goes to them and never reaches me."],
  [/\b(?:the|this|that|my|our|your|a) ring\b(?! road)/i, ringLine],
  [/\bwhat (?:just |has )?happened\b/i, ({ best_rings: [best] = [] }) => (best?.said ? `Everybody has said yes to this ring:\n${ringLines([best])}` : "")],
  [/^(?!.*\b(?:my|our) (?:\w+ )?(?:homes?|flats?|houses?)\b|.*\bwhat if\b|.*\bhouse rules\b).*\b(?:any|which|what|find|show|list|are there|do you have|see)\b.*\b(?:homes?|flats?|houses?|bed(?:room)?s?)\b/i, ({ lists }) => `I look for rings, not for single homes, because a home here is only free when its household gets another one. Each website can search its own list: ${links(lists)}.`],
  [/./, ({ lists }, request) => {
    const named = landlordsIn(request, lists);
    if (!named.length && !/\b(?:landlords?|desks?|doors?|websites|council|co-?op|trust|union|noticeboard|rules|ring road|who are they|which list|the lists)\b/i.test(request)) return "";
    return `Each door on the ring road has a website of its own, with its list, its house rules and an assistant that answers:\n${doorLines(named.length ? named : lists)}`;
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
  if (facts.homes.length) {
    const [unknown] = facts.visitor.home === NO_NUMBER ? facts.homes.filter(({ landlord }) => !landlord) : [];
    return `${facts.homes.map(homeLine).join("\n")}${unknown ? `\n\nIf ${unknown.home} is your own home, say “I live in ${unknown.home}”.` : ""}`;
  }
  const ready = always.find(([asks]) => asks.test(request));
  if (ready) return ready[1];
  for (const [asks, answer] of TALK) {
    const said = asks.test(request) && answer(facts, request);
    if (said) return said;
  }
  return "";
}
