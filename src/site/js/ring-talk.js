// What the page itself can say about the rings on the table: which one comes first and why, how
// they differ, who would move where, and what changes after a no. A topic of the page would only
// say in general how rings work, so once there are rings, these answers go before the topics.

import { spanWords, toDate } from "../lib/dates.js";
import { countWord, joined } from "../lib/numbers.js";
import { inOurWords } from "../lib/spelling.js";
import { ABOUT } from "./about.js";
import { VISITORS } from "./visitors.js";

export const datesOf = (text) => { const [from, to] = text.split(" to ").map(toDate); return spanWords({ from, to }); };
export const EVERY_HOME_SUITS = "Every home in it suits the household that moves in, on all of the facts that people gave.";
/** The rings that count now, each in a line. */
export const ringLines = (best) => best.map(({ ring, moves }) => `- **${ring}**: ${moves}`).join("\n");
/** People who have answered. They give their names only with an answer. */
export const theirNames = ({ answers }) => (Array.isArray(answers) ? answers : []).filter(({ name }) => name !== "not known yet" && name !== "You");
const saidNo = (facts) => theirNames(facts).find(({ said }) => /^no/.test(said));
/** "You and the Duartes (CQ-05)" */
const people = (names) => joined(names).replace(/(?<=\w )The /g, "the ");

const MOVES_RIGHT = "In a ring every home has to suit the household that moves in, and whoever wants your home rarely has the one that you want.";
/** After a no, the yeses that are there already come first. */
const howRanked = ({ best_rings: [{ yes_still_counts: still }] }) => (still ? "First comes the ring that keeps most of the moves, so that few people have to be asked again." : "First comes the ring in which the household that does least well still does best.");

/** "Is there a shorter ring?", "Why four homes?", "Isn't four a lot?" */
const SHORTER = /\b(?:short(?:er|est)|small(?:er|est)|fewer|less|direct|two-?way|one[- ]to[- ]one)\b.*\b(?:rings?|chains?|swaps?|people|homes|households|one|route|way)\b|\brings?\b.*\b(?:short(?:er|est)|small(?:er|est)|fewer|with (?:two|three|2|3))\b|\bjust swap (?:two|2)\b/i;
const SO_MANY = /^(?!.*\bonly (?:my|mine|our|harbour row|millrace|saint brigid['’]?s|the (?:trust|co-?op|council))\b).*\b(?:why|isn['’]?t|aren['’]?t|is|are)\b.*\b(?:three|four|five|3|4|5|so many|that many|this many)\b(?!.*\b(?:bed\w*|flights?|stairs|notes?|lists?|doors?|days|weeks|agents?|rooms?)\b)(?=.*\b(?:homes|people|households|of (?:us|them)|moves?|a lot|(?:too|so|that|this) many|long|not (?:two|three|2|3)|rings?)\b)/i;
/** "What is the difference between these two?", "Show me the second best" */
const COMPARES = /^(?!.*\b(?:code|besides|first|last|old|before|now|changed?|previous|earlier)\b).*\b(?:difference|differs?|different from|how .*\bdifferent|compar\w*|versus|vs|which (?:one )?(?:is|would be) better|pros and cons)\b(?!.*\b(?:rents?|pay|price|council|union|swap (?:service|app|platform|group)s?|services?|platforms?|apps?|(?:web)?sites?|homeswapper)\b)/i;
const OTHERS = /\b(?:are there|is there|any|show|see|list|give|what (?:are|about)|which)\b.*\b(?:other|different|second|next best|alternative|third|2nd|3rd|another|more)\b.*\b(?:rings?|options?|ones?|best|possibilit(?:y|ies)|combinations?|solutions?)\b|\b(?:the )?(?:second|next)[- ]best\b|\balternatives?\b/i;
/** "Is this the best possible ring?" */
const BEST = /\b(?:is|was|are you sure)\b.*\b(?:the best|optimal|optimum|the (?:very )?best possible)\b|\bbest possible\b|\bcould there be (?:a )?better\b/i;
/** "What's the best one?", "Which ring is best for me?" */
const WHICH_BEST = /^\W*(?:(?:and|so|but|then|ok(?:ay)?|right|now)\W+)*(?:what|which)(?: (?:one|ring|offer|option))?(?:['’]s| is| are| would be| do you (?:recommend|suggest)| would you (?:recommend|suggest|pick|take))? (?:(?:the|my|your|our) )?(?:very )?best(?: (?:one|ring|offer|option|deal|choice|match|swap|fit))?(?: (?:for (?:me|us)|here|then|now|overall|so far|of (?:them|these|those|all)(?: all)?))*\W*$/i;
/** "Who would my new landlord be?" */
const NEW_LANDLORD = /\bnew landlord\b|\blandlord (?:there|then|of (?:that|the new) (?:home|flat|one|place))\b|\bwho (?:would|will|do|must) (?:i|we)\b.*\b(?:rent from|pay (?:the )?rent to|sign with)\b|\bwho owns (?:it|that|the (?:new )?(?:home|flat|place))\b/i;
/** "Who gets my flat then?" */
const WHO_COMES = /\bwho\b.*\b(?:gets?|takes?|moves? (?:in|into)|moving (?:in|into)|comes? (?:in|into)|ends? up (?:in|with)|lives? in|swaps? into)\b.*\b(?:my|our) (?:\w+ )?(?:home|flat|house|place|one)\b/i;
/** "What's the difference in rent?", "How much more would I pay?", "And what about my rent?" */
export const RENT_THEN = /\bwhat (?:about|happens (?:to|with)|will happen (?:to|with)|becomes of|does (?:it|this|that) (?:do|mean) (?:to|for)) (?:my|our|the) rent\b|^\W*(?:and |so |but )?(?:is|will|would|does|what) (?:the |my |our |that )?rent (?:be |get |go )?(?:the same|higher|lower|different|chang\w+|up|down)\b|^\W*(?:and |so |but )?how much (?:more|less|extra|dearer|cheaper)\b(?!.*\b(?:time|homes?|rings?|notes?|room)\b)|\brents?\b.*\b(?:difference|more|less|extra|dearer|cheaper|compared?)\b|\bdifference\b.*\brents?\b|\b(?:pay|cost)\b.*\b(?:more|less|extra)\b.*\b(?:than|now|(?:a|per|each) month)\b|\b(?:pay|cost)\b.*\b(?:a|per|each) month\b.*\b(?:more|less|extra)\b|\b(?:more|less|dearer|cheaper|higher|lower)\b.*\bthan (?:(?:what )?(?:i|we) (?:\w+ )?(?:pay|do|have)|(?:my|our) (?:\w+ )?rent)\b/i;
/** "Why does only the Duartes' yes survive?", "Why do the others have to be asked again?" */
const WHOSE_YES = /\bwhy\b.*\b(?:yes(?:es)?|signatures?|answers?)\b.*\b(?:survives?|counts?|stands?|keeps?|kept|stays?|valid|carr(?:y|ies)|still|lapses?|lost|gone|only|void|transfer\w*)\b|\bwhy\b.*\b(?:only|just|not)\b.*\byes(?:es)?\b|\bwhy\b.*\b(?:ask|asked|asking|answer|agree|sign|say yes)\b.*\b(?:again|once more|twice|a second time|anew|afresh)\b|\bwhy\b.*\b(?:again|once more|twice)\b.*\b(?:ask\w*|answer|agree|sign)\b|\bwhy (?:only|just|not) (?:ask(?:ing)? )?(?:to )?(?:(?:those|these|them|the) (?:two|three|\d|few|others?)\b|(?:walter|noor|the duartes?|[a-z]{2} ?-?\d\d)\b)/i;
/** "Did you rerun the whole search?", "How did you find Noor?" */
const SEARCHED = /\b(?:rerun|re-?ran|redo|redid|recalculat\w*|recomput\w*|search(?:ed)? (?:again|everything|the whole|all)|start(?:ed)? (?:over|from scratch)|whole search|from scratch)\b|\bhow (?:did|do|does|have|was|were) (?:you|it|the (?:page|code)|this|that|she|he|they|noor|the (?:new )?ring)\b.*\b(?:find|found|come up with|came up|mend\w*|repair\w*|fix\w*|pick\w*|know about|discover\w*|get to)\b|\b(?:why|how come) (?:noor|sb-19)\b/i;
/** "How did you find this ring?", and not "How did they find out?" */
const HOW_FOUND = /\bhow (?:did|do|does|have|was|were) (?:you|it|the (?:page|code)|this|that|the (?:new )?ring)\b.*\b(?:find|found|come up with|came up|pick\w*|discover\w*)\b(?! out\b)/i;
/** "What did the others get to know about me?" */
const WHO_LEARNS = /\bwhat\b.*\b(?:others?|they|every(?:one|body)|households?|neighbours?|duartes?|walter|noor)\b.*\b(?:know|knew|learn\w*|see|saw|get|got|find|found)\b.*\b(?:about (?:me|us)|of (?:me|mine|us))\b/i;
/** "What did you ask the trust?" */
const WHAT_ASKED = /\bwhat\b.*\b(?:did|have) you\b.*\bask(?:ed)?\b|\bwhat (?:was|is) (?:the|your) (?:exact )?question\b/i;

/** "Show me once more who sleeps where", "Where does everybody end up?", "Can you lay it out?" */
export const WHO_WHERE = /\b(?:the|this|that|my|our) (?:whole|full|entire|complete) (?:ring|chain|circle|loop)\b|\ball (?:of )?the moves\b|\bwho\b.*\b(?:goes?|moves?|moving|sleeps?|ends? up|lives?|lands?|gets?)\b.*\b(?:where|which (?:home|flat|house|place|one))\b|\bwhere\b.*\b(?:every(?:one|body)|we all|they all|each (?:of|household|family)|those (?:\w+ )?people|all (?:of us|four|five))\b.*\b(?:goes?|moves?|sleeps?|ends? up|lives?|lands?)\b|^(?!.*\b(?:differen\w*|chang\w*|compar\w*|new about)\b).*\b(?:lay|spell|write|set|draw) (?:it|that|this|them|(?:all )?the (?:moves?|ring|swaps?|chain))(?: all)? out\b|\bstep by step\b.*\b(?:moves?|ring|swaps?)\b|\bwhere (?:do|does|would|will|are) (?:they|the (?:others?|rest)|every(?:one|body) else)(?: all)? (?:go|going|move|moving|end up|live)\b/i;

const ASKS = [WHO_WHERE, SHORTER, SO_MANY, COMPARES, OTHERS, WHICH_BEST, BEST, NEW_LANDLORD, WHO_COMES, RENT_THEN, WHOSE_YES, SEARCHED, WHO_LEARNS];
/** True when an English question is about the rings themselves. */
export const asksOfRings = (text) => { const said = inOurWords(text); return ASKS.some((one) => one.test(said)); };

/** How long the ring is, beside the others. */
const howLong = ({ best_rings: [best], possible_rings: all, fewest_homes: least }) => {
  const homes = countWord(best.homes);
  if (least && least < best.homes) return `There is a shorter one, with ${countWord(least)} homes. It stands further down the list because it suits somebody in it less well.`;
  return all > 1 ? `Of the ${all} rings that are possible for you now, none has fewer than ${homes} homes.` : `This is the only ring that is possible for you now, and it takes ${homes} homes.`;
};

/** The best rings side by side: what the visitor would get, who else moves, and when. */
const sideBySide = (facts) => {
  const { best_rings: best, possible_rings: all } = facts;
  const mine = best.map(({ moves }) => /^You would get ([^.]+)/.exec(moves)[1]);
  const isSame = new Set(mine).size === 1;
  const others = ({ moves }, i) => joined([...new Set(moves.match(/\b[A-Z]+-\d+\b/g))].filter((home) => !mine[i].startsWith(`${home}:`)));
  const which = best.length === all ? `These are all ${countWord(all)}` : `These are the best ${countWord(best.length)} of ${all}`;
  return `${which}. ${isSame ? `In each of them you would get ${mine[0]}. They differ in who else moves, and when` : "They differ in what you would get, who else moves, and when"}:\n${best.map((one, i) => `- **${one.ring}**: ${isSame ? "with" : `you would get ${mine[i]}, with`} ${others(one, i)}, ${datesOf(one.dates)}.`).join("\n")}\n${howRanked(facts)}`;
};

/** The visitor's own home and the one that they would get, with their rents. */
export const rents = ({ visitor: { is }, best_rings: [best] }) => {
  const [now, then] = [is, best.moves].map((words) => Number(/£(\d[\d,]*)/.exec(words)?.[1].replace(",", "")));
  const [, home] = /^You would get (\S+?):/.exec(best.moves) ?? [];
  return now && then && home ? `You pay £${now} now, and ${home} costs £${then}. That is ${now === then ? "the same" : `£${Math.abs(then - now)} a month ${then > now ? "more" : "less"}`}.` : "";
};

/** Every move of a ring, and when. */
export const movesOf = ({ moves, dates }) => `${moves}. Everybody moves once, ${datesOf(dates)}.`;

/** Each question about the rings with what the table's facts say. Without a ring there is nothing to say. */
export const RING_TALK = [
  [WHO_WHERE, ({ best_rings: [best] }) => movesOf(best)],
  [RENT_THEN, rents],
  [SHORTER, (facts) => (facts.best_rings[0].homes === 2 ? "This is the shortest that there can be: two households change places." : `${/^There is/.test(howLong(facts)) ? "" : "No. "}${howLong(facts)} ${MOVES_RIGHT}`)],
  [SO_MANY, (facts) => `${MOVES_RIGHT} The others make it fit. ${howLong(facts)}`],
  [WHICH_BEST, (facts) => {
    const { best_rings: [best], possible_rings: all } = facts;
    return best.said ? "" : `By what the cards say now, **${best.ring}**. ${best.moves}. ${all > 1 ? `Of ${countWord(all)} possible rings it comes first. ${howRanked(facts)}` : "It is the only one that is possible now."} A note that nobody has read yet, or a wish less, could still open a better one.`;
  }],
  [BEST, (facts) => (facts.best_rings[0].said ? "" : `By what the cards say now, yes. I looked at every ring of two to five homes that your card allows. ${facts.possible_rings > 1 ? `Of ${countWord(facts.possible_rings)} possible ones this comes first.` : "This is the only one."} ${howRanked(facts)} A note that nobody has read yet, or a wish less, could still open a better one.`)],
  [COMPARES, (facts) => (facts.best_rings[0].said ? "" : facts.best_rings.length < 2 ? "Only one ring is possible now, so there is nothing to compare it with. Reading more notes, or a wish less, may open another." : sideBySide(facts))],
  [OTHERS, (facts) => (facts.best_rings[0].said ? "" : facts.best_rings.length < 2 ? `One ring is possible now, and this is it:\n${ringLines(facts.best_rings)}\nReading more notes, or a wish less, may open another.` : `${sideBySide(facts)} All of them stand under “Notes and rings”.`)],
  [WHO_COMES, (facts) => {
    const [, home] = /\b([A-Z]+-\d+) gets your home\b/.exec(facts.best_rings[0].moves) ?? [];
    const known = home && [...theirNames(facts), ...Object.values(VISITORS)].find((one) => one.home === home);
    return home ? `The household in ${home}${known ? `, that is ${known.name},` : ""} would move into your home. ${EVERY_HOME_SUITS}` : "";
  }],
  [NEW_LANDLORD, ({ best_rings: [{ your_new_landlord: name }], lists }) => (!name ? "" : lists.some(({ landlord }) => landlord === name) ? `${name}. It has to agree in writing, like yours.` : `That is ${name}. The household there knows, and hands the ring in to that landlord itself. Ask for the name before you sign anything.`)],
  [WHO_LEARNS, ({ best_rings: [best] }) => (best.said ? "Each household in the ring has seen which homes are in it, who moves where and when, and your yes to your own move. Your name did not go along." : "Nothing yet. If you want this ring, each household in it sees which homes it joins, who moves where and when, and your yes to your own move. Your name does not go along.")],
  [WHOSE_YES, (facts) => {
    const { yes_still_counts: still, have_to_answer: open } = facts.best_rings[0];
    const rule = "A yes is for one exact move: out of this home, into that one, on these dates. Whoever keeps their move need not answer again. Whoever would now move into another home has not said yes to that one.";
    return still ? `${rule} ${people(still)} keep${still.length > 1 ? "" : "s"} the same move. ${people(open)} ${open.length > 1 ? "have" : "has"} to answer.` : saidNo(facts) || facts.best_rings[0].said ? rule : "";
  }],
  [SEARCHED, (facts, request) => {
    const no = saidNo(facts);
    const { best_rings: [{ yes_still_counts: still }], last_question: one } = facts;
    if (!no || !still) return HOW_FOUND.test(request) ? ABOUT.search : "";
    return `After ${no.name}'s no, code went through all the lists again without ${no.home}, and put first the rings that keep most of the moves.${one && /yes/.test(one.answer) ? ` One of them hung on a single question, so ${one.to} was asked, and said yes for ${one.about}.` : ""} So only ${people(facts.best_rings[0].have_to_answer)} ${facts.best_rings[0].have_to_answer.length > 1 ? "have" : "has"} to answer.`;
  }],
].map(([asks, answer]) => [asks, (facts, request) => (facts.best_rings?.length ? answer(facts, request) : "")]);

/** What was asked of a landlord, as far as the table remembers it. */
export const WHAT_WAS_ASKED = [WHAT_ASKED, ({ last_question: one }) => (one?.question ? `I asked ${one.to}: “${one.question}” It answered: “${one.words}”` : "")];
