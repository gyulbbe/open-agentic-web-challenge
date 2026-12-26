// What the page itself can say about the table. A model reads the facts in the result of
// website_read_table and words its own answer. A script cannot, so these few patterns pick
// the fact that a plain English question is about. A model gets that answer too, and uses it
// when it fits.

import { dayWords, toDate } from "../lib/dates.js";
import { count, joined } from "../lib/numbers.js";
import { inOurWords } from "../lib/spelling.js";
import { NO_NUMBER } from "../lib/swap-card.js";
import { datesOf, EVERY_HOME_SUITS, RENT_THEN, RING_TALK, ringLines, theirNames, WHAT_WAS_ASKED, WHO_WHERE } from "./ring-talk.js";
import { aboutTheStep, AT_ONCE, GIVES_MY_NAME, SMALL_TALK } from "./small-talk.js";
import { VISITORS } from "./visitors.js";
import { daysAsked } from "./when.js";
import { isVague, worry, worryIn } from "./worries.js";

const homeLine = ({ home, landlord, is, wants, note_state: note }) => `- **${home}**${landlord ? ` (${landlord})` : ""}: ${is}${wants ? `. Looking for: ${wants}` : ""}${note ? `. The note was ${note}` : ""}.`;

/** What a question that wants a yes or a no begins with, and what makes it one about the household in that home. */
const IS_IT = /^\W*(?:(?:and|so|but|ok(?:ay)?|hm+|wait|also|then|great|nice|good)\W+)*(?:is|are|does|do|has|have|can|could|may|will|would)\b(?!.*\b(?:wants?|needs?|looking|accepts?|minds?|agreed?|says?|said|why|how|what)\b)/i;
/** The yes or the no to such a question about one home, by the words on its card: "Does CQ-05 allow pets?" */
function yesOrNo(request, { home, landlord, is }) {
  const { field, isGood = true } = worryIn(request) ?? {};
  if (!landlord || !(field || IS_IT.test(request))) return "";
  /** "Is a dog ok?" wants a yes where "is a dog a problem?" wants a no. */
  const yesIf = (isWell) => (isWell === isGood ? "Yes" : "No");
  const [flights] = /\b(?:one flight|\d+ flights) of stairs\b/.exec(is) ?? [];
  const [outside] = /\b(?:balcony|garden)\b/.exec(is) ?? [];
  if (/\b(?:pets?|cats?|dogs?|animals?|kittens?|pupp(?:y|ies))\b/i.test(request)) return /\bpets allowed\b/.test(is) ? `${yesIf(true)}. ${home} takes pets.` : /\bno pets\b/.test(is) ? `${yesIf(false)}. ${home} takes no pets.` : `The card of ${home} does not say whether pets are allowed.`;
  if (/\b(?:lift|elevator)\b/i.test(request)) return /\blift\b/.test(is) ? `Yes. ${home} has a lift to the door.` : /\bno steps\b/.test(is) ? `${home} needs none: there are no steps to the door.` : flights ? `No. It is ${flights} up to ${home}.` : "";
  const way = flights ? `It is ${flights} up to ${home}.` : /\blift\b/.test(is) ? `A lift goes to the door of ${home}.` : /\bno steps\b/.test(is) ? `There are no steps to the door of ${home}.` : "";
  if (field === "want_stairs_max") return way && `${yesIf(!flights)}. ${way}`;
  if (/\bsteps?[- ]?free\b|\b(?:stairs|steps|flights?)\b/i.test(request)) {
    const asksForNone = /\bsteps?[- ]?free\b|\b(?:no|without) (?:stairs|steps)\b/i.test(request);
    return way && `${asksForNone !== Boolean(flights) ? "Yes" : "No"}. ${way}`;
  }
  const [wanted] = /\b(?:balcony|garden)\b/i.exec(request.toLowerCase()) ?? [];
  if (wanted) return outside === wanted ? `Yes. ${home} has a ${wanted}.` : outside ? `${home} has no ${wanted}, but a ${outside}.` : `The card of ${home} names no ${wanted}.`;
  return "";
}

/** "How much is the rent there?" and "Has it got a lift?" are about the home that the visitor would get, and so is "can I bring the cat?" */
const THAT_HOME = /\b(?:(?:can|could|may) (?:i|we) (?:bring|keep|take|have) (?=(?:my|our|the|a) (?:pet|cat|dog))|there|it|that|this|they|(?:what|which) floor|the (?:new )?(?:home|flat|house|place|rent)|new (?:home|flat|house|place|rent)|(?:i|we)(?:'d|'ll| would| will) (?:get|pay|have)|(?:would|will) (?:i|we) (?:get|pay|have)|(?:would|will) (?:my|our) (?:new )?rent)\b/i;
const A_FACT = /\b(?:far|near|address|street|rent|pay|cost|big(?:ger)?|small(?:er)?|size|floors?|stairs?|(?<!\b(?:this|next|last|first|each|every|which|one|that) )steps?|lift|elevator|(?:bed)?rooms?|pets?|cats?|dogs?|garden|balcony|outside|pram|wheelchair|accessible|area|what .*\blike|nice|where)\b/i;
/** "Why did they", "what if Walter doesn't like it" and "does the rent work for Noor" are not about the visitor's own new home. */
const OF_OTHERS = new RegExp(`^\\W*(?:why|what if)\\b|\\b(?:locked|fixed|frozen|bump\\w*|whack\\w*|rais(?:e|ed|ing)|increas\\w*|(?:go(?:es|ing)?|put(?:ting)?) (?:it |the rent |my rent |the price )?up|benefits?|behind (?:on|with)|owe[sd]?|missed|(?:stop|keep|go on) paying|film\\w*|record\\w*|pull(?:ed)? (?:it |this )?back|swap(?:ping)?|arrears|into my)\\b|(?<!\\p{L})(?:${Object.values(VISITORS).map(({ name }) => name.replace(/^The |s$/g, "")).join("|")}|Tomasz)`, "iu");

/** True for a question about a home that nobody has named, such as "How big is it?" or "And the stairs?" */
export const asksOfSomeHome = (request) => { const said = inOurWords(request); return SOME_HOME.test(said) || SOME_FACT.test(said); };

/** The number of the home that a question means without naming it, or "". */
export function meantHome(request, { homes, best_rings: [best] = [] }) {
  const { field } = worryIn(request) ?? {};
  // "I have a dog, is that ok?" is about the next home, and "I pay £428, is that a lot?" about the one now.
  if (field !== undefined) return !homes.length && best && ["want_pets", "want_stairs_max"].includes(field) ? /^You would get (\S+?):/.exec(best.moves)?.[1] ?? "" : "";
  return !homes.length && best && !/\brings?\b|\btoo (?:much|high|steep|dear|expensive|pricey)\b/i.test(request) && !RENT_THEN.test(request) && !WHO_WHERE.test(request) && !OF_OTHERS.test(request) && ((THAT_HOME.test(request) && A_FACT.test(request)) || SOME_FACT.test(inOurWords(request))) ? /^You would get (\S+?):/.exec(best.moves)?.[1] ?? "" : "";
}

/** True when a request names somebody. "The Duartes" are also "the Duarte family". */
const names = (request, name) => new RegExp(`(?<!\\p{L})${asPattern(name.replace(/^The |s$/g, ""))}`, "iu").test(request);
/** What the people whom a request names have answered. */
const theirAnswers = (facts, request) => theirNames(facts).filter(({ name }) => names(request, name)).map(itsWords);
/** What somebody said, and in which words. */
const itsWords = ({ home, name, said, words, still_counts: still }) => `${name} (${home}) said ${said}${words ? `: “${words}”` : still ? `, and that still counts: ${still}.` : ""}`;
/** What a landlord said to the last question about one of its homes. */
const itsAnswer = ({ to, about, words }) => `${to} answered about ${about}: “${words}”`;
/** Which home each of the people whom a request names would get. */
const theirMoves = (facts, request) => {
  const moves = facts.best_rings?.[0]?.moves ?? "";
  const known = new Map([...Object.values(VISITORS), ...theirNames(facts)].map(({ name, home }) => [home, name]));
  return [...known].filter(([, name]) => names(request, name)).map(([home, name]) => [name, home, new RegExp(`\\b${home} gets (your home|[A-Z]+-\\d+)`).exec(moves)?.[1]]).filter(([, , next]) => next).map(([name, home, next]) => `${name} (${home}) would move into ${next}.`).join(" ");
};
/** The four people whom the page introduces by itself, and what their landlord has said about them. */
const theirLines = (request, { last_question: one } = {}) => Object.values(VISITORS).filter(({ name }) => names(request, name)).map(({ name, home, line }) => (one?.about === home ? `${name} lives in ${home}. ${itsAnswer(one)}` : `${name} (${home}): ${line}`));
/** The desks that a request names. "St Brigid's" is Saint Brigid's, and "Net Loft" is Net Loft Homes. */
const landlordsIn = (request, lists) => {
  const plain = (text) => inOurWords(text).toLowerCase().replace(/\bst\.? /g, "saint ").replace(/['’]/g, "");
  return lists.filter(({ landlord }) => plain(request).includes(calledBy(plain(landlord))));
};
/** The lists that have come in. */
const cameIn = ({ lists }) => lists.filter(({ homes }) => Number.isInteger(homes));
const noRing = (facts) => {
  if (!cameIn(facts).length) return "I have not looked yet, because no list has come in.";
  if (facts.set_aside_by_the_visitor) return `No other ring is possible yet. You set ${facts.set_aside_by_the_visitor.join(" and ")} aside.`;
  const [no] = theirNames(facts).filter(({ said }) => said === "no");
  return no ? `${no.name} (${no.home}) said no, so that ring is over. No other one closes with what is known so far.` : "No ring is possible yet.";
};
/** The desks as a list of links. */
const doorLines = (lists) => lists.map(({ landlord, link, homes }) => `- [${landlord}](${link}): ${homes === "not asked yet" ? homes : `${homes} homes on its list`}`).join("\n");

/** Questions about the rings, or about what came out for the visitor. */
const RINGS = new RegExp([
  "\\b(?:which|what) (?:home|house|flat|place)\\b.*\\b(?:for (?:me|us)|mine|ours|is (?:my|our)|do (?:i|we))\\b", "\\bwho\\b.*\\bmov(?:es?|ing)\\b.*\\bwhere\\b", "\\bwhere\\b.*\\b(?:they|those|people|every(?:one|body)|each|the (?:five|four|others?|family|rest))\\b.*\\b(?:move|go|end up|live)\\b",
  "\\b(?:where|which home|what home|what)\\b.*\\b(?:i|we)\\b.*\\b(?:move|get|go|end up|live)\\b", "\\bwho\\b.*\\b(?:my|our|mine)\\b", "\\bwho (?:moves|goes|gets)\\b",
  "\\b(?:other|another|more|which|how many|best|show me|see|list|is there an?|any)\\b.*\\brings?\\b(?! road)", "\\bbest (?:one|choice|option)\\b", "\\b(?:other|another|different|second) (?:one|choice|option|possibility)\\b", "\\b(?:did|have) you (?:find|found)\\b", "\\bany (?:luck|results?)\\b", "^\\W*(?:so |and |but )?(?:nothing|none|no(?:thing)? (?:rings?|luck|match(?:es)?|results?|yet))(?: (?:yet|at all|so far))?\\W*$",
  "\\b(?:can|could|would|does|will|is there) (?:any|some)(?:body|one)\\b.*\\b(?:swap|wants?|takes?)\\b", "\\b(?:can|could|may)\\b.*\\b(?:i|we)\\b.*\\b(?:swap|move|exchange)\\b",
].join("|"), "i");

/** The best ring in a sentence or two. */
function ringLine(facts) {
  const [best] = facts.best_rings ?? [];
  return best ? `**${best.ring}** joins ${best.homes} homes. ${best.moves}. Everybody moves once, ${datesOf(best.dates)}.` : noRing(facts);
}

/** What the visitor's card says now. */
const cardLine = ({ visitor: { home, is, wants, dates: days } }) => {
  if (![is, wants, days].some((words) => /\d|[A-Z]|studio|no steps|pets/.test(words))) return "Your card is still empty. Tell me about your home in your own words, and I fill it in.";
  const open = days === "open" ? "The dates are open." : `Dates: ${days.replace(/\d{4}-\d\d-\d\d/g, (day) => dayWords(day)).replace(/^not stated to /, "until ").replace(/^(.+) to not stated$/, "from $1")}.`;
  return `Your card${home === NO_NUMBER ? "" : `, ${home},`} says: ${is}. You are looking for: ${wants}. ${open} If something is wrong, just say it again, or change it by hand under “Your card”.`;
};
const FACT = "(?:bedrooms?|rooms|beds|stairs|flights?|rent|areas?|pets?|people|lift|balcony|garden)";
/** "What does my card say?" and "How many bedrooms do I have?" */
const MY_CARD = new RegExp([
  "\\bwhat\\b.*\\b(?:you|have you|did you) (?:saved?|wr[io]te|written|note[d]?|know|got|understand|understood|remember)\\b", "\\b(?:show|read|what(?:'s| is)|see|check)\\b.*\\b(?:my card|the card(?: first|$))\\b", "\\b(?:which|what|how (?:much|many))\\b.*\\b(?:did|have) (?:you|i|we) (?:put|note|write|written|enter(?:ed)?|fill(?:ed)?|save|saved)\\b", "\\bmy card\\b.*\\b(?:say|right|correct|complete)\\b", "\\babout (?:me|us)\\b", "\\bwhat(?:'s| is| has been| was| stands)\\b.*\\b(?:written|noted|saved|stands?|on)\\b.*\\bmy card\\b",
  "\\bwhat (?:did|have) (?:i|we) (?:say|said|tell|told|write|written)\\b", `\\b(?:how many|how much|which|what)\\b.*\\b${FACT}\\b.*\\b(?:do|did) (?:i|we) (?:have|need|want|pay|say|said)\\b`, "\\bwhat(?:'s| is| are) my (?:rent|area|wish(?:es)?|home|dates?)\\b", "\\bhow much (?:do|can) (?:i|we) pay\\b",
  `^\\W*(?:but |so |and |wait )?(?:is|are|does|do|has|have)\\b.*\\b${FACT}\\b.*\\b(?:my|our) (?:home|flat|house|place)\\b`, `^\\W*(?:but |so |and |wait )?(?:is|are|does|do|has|have)\\b.*\\b(?:my|our) (?:home|flat|house|place)\\b.*\\b${FACT}\\b`, `\\b(?:say|says|written)\\b.*\\b${FACT}\\b.*\\bin mine\\b`,
].join("|"), "i");

/** "Has anybody said yes yet?" */
const ANSWERS = /\b(?:who|what)\b.*\b(?:said|answered|signed|agreed|replied|say yes|say no)\b|\b(?:every(?:one|body)|they(?: all)?|all(?: of them)?|the others)\b.*\b(?:agree[ds]?|sign(?:ed|s)?|sa(?:id|ys?) (?:yes|no))\b|\bevery(?:one|body) (?:is )?(?:happy|ok(?:ay)?|fine|in|on board|good|agreed)\b|\b(?:who|which|whose|how many)\b.*\bwaiting (?:for|on)\b|(?<!\b(?:my|one|who|that|it|which|(?:some|no|any|every)body|(?:no|any|every) ?one) )\banswers\b|\b(?:has|have|did) (?:(?:any|every|some)(?:body|one)|they all|all of them|the others)\b(?! (?:\w+ )?(?:ask(?:ed)?|told|checked|tried|used|tested)\b)/i;
/** "Does Walter have to say yes again?" and "Is this the same ring?", after a ring was mended. */
const ONCE_MORE = new RegExp(`^(?!.*\\b(?:what if|at the same time)\\b).*(?:${[
  "\\b(?:who|which|how many)\\b.*\\b(?:still|now|else|left|yet|missing)\\b.*\\b(?:say|sign|agree|answer|yes|need)\\b", "\\bhow many (?:yes(?:es)?|signatures|answers)\\b", "\\b(?:need|needs|have|has|want|wants) (?:asking|to be asked)\\b", "\\bdid (?:walter|noor|the duartes?|they|he|she|every(?:one|body))\\b.*\\b(?:agree|say yes|sign)\\b", "\\b(?:who|does|do|must|will|should)\\b.*\\b(?:has|have|needs?|must)\\b.*\\b(?:say|sign|agree|answer)\\b", "\\b(?:say|says|sign|signs|agree|agrees|asked|ask|answer)\\b.*\\b(?:again|once more|twice|a second time|anew)\\b",
  "\\b(?:same|new|different) (?:ring|code|one)\\b", "\\bcompar\\w*\\b.*\\b(?:the|that|our|my|with|to) (?:first|old|last|previous|earlier|original) (?:ring|one)\\b", "\\bcompar\\w*\\b.*\\b(?:ring|one) (?:from )?before\\b", "\\bwhat(?:'s| is| has)?\\b.*\\b(?:changed?|new|different)\\b", "\\b(?:how (?:is|does)|what(?:'s| is))\\b.*\\bdiffer\\w*\\b.*\\b(?:first|old|last|previous|earlier|original|before|now|then)\\b", "\\byes(?:es)?\\b.*\\b(?:(?:still|count|valid|stand|lost|gone|transfer)s?|carr(?:y|ies|ied))\\b",
  "\\b(?:i|we) (?:(?:never|didn't|did not|haven't|have not) )(?:\\w+ )?(?:say|said|sign(?:ed)?|agree[d]?|give|given|gave)\\b",
  "\\b(?:is|are|was|were|does|do|did|will|would) (?:walter|noor|the duartes?|they|he|she|every(?:one|body))\\b.*\\b(?:(?:ok(?:ay)?|fine|happy) (?:with|about|to)|minds?|accepts?|agrees?|knows?|likes?|wants?|told)\\b.*\\b(?:somewhere else|another (?:home|flat|house|place|one)|(?:new|different|other) (?:home|flat|house|place|one|move|ring)|the change|chang(?:ed|es?|ing))\\b",
].join("|")})`, "i");
const CHANGED = /\b(?:differ\w*|changed?|changes|new|compar\w*|somewhere else|another (?:home|flat|house|place))\b/i;
/** "What did they say?", when the last to say anything was a landlord. */
const HEARD = /^(?!.*\b(?:by (?:letter|post|email|phone|text)|in writing|on paper|what (?:have|did|do|should|must|can) (?:i|we))\b).*(?:\b(?:see|show|read|hear|repeat)\b.*\b(?:answers?|repl(?:y|ies)|exact words)\b|\bwhat\b.*\b(?:did|was|were|is|has|have|does|do)\b.*\b(?:say|said|answer(?:ed)?|repl(?:y|ied)|told|tell)\b|\bwhat (?:was|is) (?:the|their|her|his|its) (?:answer|reply)\b|\b(?:did|has|have|would|will|does) (?:they|she|he|it|the (?:landlord|trust|council|co-?op))\b.*\b(?:say|said|agree[ds]?|answer(?:ed)?|repl(?:y|ied)|take|want|accept|mind)\b)/i;
/** Small words, which say nothing about what a question is about. */
const SMALL = new Set("all yes sorry shall harbour row homes home ring the and for with that this what can could she her they them their his him keep take would will have has had not any may you your who whom why how when where does did are was were but yes there here about one fine long allowed".split(" "));
/** "What cat?" is about a landlord's answer that has the word. */
const plainWords = (text) => (text.toLowerCase().replace(/\b(?:cat|dog|kitten|puppy|animal|pet)s?\b/g, "pet").match(/\p{L}{3,}/gu) ?? []).map((one) => one.replace(/s$/, "")).filter((one) => !SMALL.has(one));
const sharesAWord = (request, words) => { const its = new Set(plainWords(words)); return plainWords(request).some((one) => its.has(one)); };
/** "Has Walter handed it in yet?" and "do his landlord too": the other households see to their own landlords. */
const THEIR_LANDLORDS = /^(?!.*\b(?:say|says|said|answer(?:s|ed)?)\b).*(?:\b(?:the|my) (?:two|three|\d) others?\b.*\b(?:hand|told|tell|know|landlords?)\b|\bwhy\b.*\bonly (?:my|mine|our|one|harbour row|millrace|saint brigid['’]?s|the (?:trust|co-?op|council))\b|\b(?:hand(?:ed|s|ing)?|submit(?:ted|s)?|sen[dt])\b.*\b(?:theirs|the others?|the rest|every(?:one|body) else)\b|\b(?:the others?|the rest|every(?:one|body) else|walter|noor|duartes?)\b.*\bhand(?:ed|s|ing)?\b.*\bin\b|\b(?:all|each|every|both)(?: of)?(?: the| my| three| four| \d)* landlords\b|\b(?:walter|noor|duartes?|his|her|their)(?:'?s)? (?:own )?landlords?\b|\bwho else\b.*\bhand(?:s|ed|ing)?\b|\bhand(?:s|ed|ing)?\b.*\b(?:just|only) me\b)/i;
/** "Noor changed her mind, what now?" */
const STEPS_BACK = /\b(?:chang(?:es?|ed|ing) (?:my|his|her|their|its|our) minds?|want(?:s|ed)? (?:to (?:get |be )?)?out\b(?! of (?:the|this|that|my|our|his|her|their|here|\w+ (?:flat|home|house)))|no longer (?:wants?|agrees?|interested)|(?:do|does|is|are|am|will|wo)(?:n['’]?t| not) (?:interested|want (?:it|this|that|to)|moving|coming) any ?more|dropp?(?:s|ed|ing)? out|get(?:ting)? out of (?:it|this|that|the ring)|back(?:s|ed|ing)? out|pull(?:s|ed|ing)? out|withdr[ae]w[ns]?|step(?:s|ped)? back|cancel\w*|undo|(?:pull|take|call|get|fetch|ask for) (?:it|this|that|them|the (?:ring|papers|application)) (?:back|off))\b/i;
/** "Can I correct a mistake now?", once the landlord has the ring. */
const PUTS_RIGHT = /\b(?:mistakes?|typos?|errors?|(?<!\b(?:go|goes|going|gone|went) )wrong|incorrect|forgot|correct(?:ion|ed)?|amend\w*|chang(?:e|ed) (?:something|anything|it|a (?:date|fact|detail))|(?:add|attach) (?:something|anything|a (?:note|line|letter|document)))\b/i;
/** "Is Walter still going there?" */
const MOVES = /\b(?:gets?|moves?|moving|goes?|going|go|ends? up|lives?|living)\b/i;
/** "What does that code mean?" */
const ITS_CODE = /^(?!.*\b(?:open|source|fork\w*|github|repo\w*|licen[cs]e\w*)\b).*(?:\b(?:code|[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4})\b.*\b(?:mean|stand|for|password|secret|random\w*|hash\w*|fingerprint|checksum|encod\w*|generated|made (?:up|of|from)|com(?:e|es|ing) from)\b|\b(?:what(?:'s| is)|why)\b.*\bcode\b|\bwhat (?:do(?:es)?|are) (?:these|those|the) letters\b)/i;
const MONTHS = "(?:january|february|march|april|may|june|july|august|september|october|november|december|easter|christmas|spring|summer|autumn|winter)";
/** "Can we move a bit later?", "Could we postpone it by a month?", "I need two more weeks" */
const OTHER_DAYS = /\b(?:can|could|may|might|shall|should|possible|want|like|need|have|rather|prefer)\b.*\b(?:mov(?:e|ing)|swap(?:ping)?|go|do (?:it|this|that)|moving date|dates?|days?)\b.*\b(?:later|earlier|sooner)\b(?! (?:answer|reply|on)\b)|\b(?:postpone|delay|put (?:it |this |that |the move )?off|push (?:it |this |that |the move )?back|bring (?:it |this |that |the move )?forward)\b|\b(?:need|want|have|get) (?:\w+ )?more (?:time|weeks?|days|months?)\b.*(?:\bmov\w*\b|(?<=(?:weeks?|days|months?))\W*$)|\b(?:my|our|the) (?:moving |move )?dates? (?:changes?|don['’]?t (?:fit|suit|work)|(?:is|are) (?:bad|wrong|no good))\b|\b(?:change|make|set|choose|pick|shift|move) (?:the |my |our |a |another |other )*(?:moving |move )?dates?\b/i;
/** What to do for other days: before there is a ring, with a ring, and once it is at the landlord's. */
const otherDays = ({ handed_in: one, best_rings: [best] = [] }) => {
  if (one) return `Another date makes it a new ring, and everybody has to say yes to that once more. Talk to the others and to ${one.to} first, with your reference ${one.reference}.`;
  return best ? `The days that suit all ${best.homes} households in this ring are ${datesOf(best.dates).replace(/^between /, "those between ")}. If you need others, say it like this: “We can move from March to June”. Then I check at once which rings still fit. New dates need a new yes from everybody.` : "Say when you could move, such as “From March to May”, and I look only for rings that fit.";
};
/** "Is March still possible?", "Can I move in January?" */
const MONTH = new RegExp(`\\b${MONTHS}\\b.*\\b(?:still|work|ok(?:ay)?|possible|realistic|fine|right|true|hold)\\b|(?:^|[.!?;]\\s+)\\W*(?:(?:and|so|but|ok(?:ay)?|actually|well|wait|sorry|hm+)\\W+)*(?:can|could|may|might|would|will|is it possible|would it be possible) .*\\b(?:move|in|there|do|have|happen|go|swap|be|start|wait)\\b.*\\b(?:in|at|on|by|before|until|during|from|after|around|like|be) (?:(?:the|early|mid|late|start|beginning|middle|end|first|second|last|half|week|of|\\d{1,2}(?:st|nd|rd|th)?)[ -])*${MONTHS}\\b|^\\W*(?:(?:and|so|but|ok(?:ay)?|actually|well)\\W+)*(?:what|how) about (?:(?:in|by|after|before|the|early|mid|late|start|beginning|middle|end|first|second|last|half|week|of|\\d{1,2}(?:st|nd|rd|th)?)[ -])*${MONTHS}\\b`, "i");
/** Whether the days that a question asks for are among those that suit the whole ring. */
const onThoseDays = (request, facts) => {
  const [best] = facts.best_rings ?? [];
  // In "The baby might come in March. Can the move be January?" only the question counts.
  const question = best && request.split(/(?<=[.!?;])\s+/).find((part) => MONTH.test(inOurWords(part)));
  const asked = question && daysAsked(question);
  if (!asked) return "";
  const [from, to] = best.dates.split(" to ").map((day) => toDate(day) ?? "");
  const those = datesOf(best.dates).replace(/^between /, "those between ");
  const isOut = (from && asked.last && asked.last < from) || (to && asked.first && asked.first > to);
  if (isOut) return `Not with this ring. ${otherDays(facts)}`;
  const isIn = (!asked.first || !from || asked.first >= from) && (!asked.last || !to || asked.last <= to);
  return `${isIn || !asked.first || !asked.last ? "Yes, that is possible" : "Only in part"}. The days that suit all ${best.homes} households in this ring are ${those}. On which of them everybody moves, the landlords agree together.`;
};
/** True for a question about certain days for the move: "Could it be at the end of April?" */
export const asksForDays = (request) => MONTH.test(inOurWords(request)) && daysAsked(request) !== null;
/** Why no ring closes yet, for this visitor. */
const whyNone = ({ best_rings: best, homes_that_suit: homes = 0, households_that_your_home_suits: takers = 0 }) => {
  if (!best || best.length) return "";
  const theirs = homes && takers
    ? `${count(homes, "home")} would suit you, and your home would suit ${count(takers, "household")}, but no chain of moves leads from the one to the other`
    : homes ? `${count(homes, "home")} would suit you, but nobody is sure to want your home the way it is`
      : takers ? `your home would suit ${count(takers, "household")}, but no home is sure to suit you` : "no home is sure to suit you, and nobody is sure to want yours";
  return `In a ring every home has to fit the household that moves in: bedrooms, stairs, area, rent, pets and dates, and the landlords' house rules. On what is known so far, ${theirs}.`;
};

/** "Why can nobody swap with me directly?" */
const DIRECTLY = /\bwhy\b.*\b(?:swap\w*|exchang\w*|trad(?:e|ing))\b.*\b(?:direct(?:ly)?|two-?way|one[- ](?:to|on|for)[- ]one|with (?:just |only )?one (?:person|family|household|home|flat|of (?:them|those)))\b|\bwhy\b.*\b(?:direct|two-?way|one[- ](?:to|on|for)[- ]one|straight) (?:swap|exchange)\b/i;
const directly = (facts) => {
  const { best_rings: [best] = [], fewest_homes: least = best?.homes, homes_that_suit: homes, households_that_your_home_suits: takers } = facts;
  if (!cameIn(facts).length || best?.said || least === 2) return "";
  const known = homes === undefined || takers === undefined ? "" : ` On what is known so far, ${count(homes, "home")} would suit you, and your home would suit ${count(takers, "household")}${homes && takers ? ", but nobody stands on both sides" : ""}.`;
  return `For that, one and the same household has to want your home and have one that suits you.${known} So I look for rings of three, four and five homes too.`;
};

/** "What does the landlord get to see?", "What exactly ends up in their inbox?" */
const GOES_THERE = /^(?!.*\b(?:grounds?|reasons?|refus\w*|reject\w*|turn(?:ed)? (?:it|us|me|this) down)\b).*(?:\bwhat (?:the|my|this|that|their) (?:letter|papers?|message|form|application|e-?mail)s? (?:says?|looks? like|contains?)\b|\bwhat\b.*\bends? up (?:in|with|at|on)\b|\b(?:what|which|how much)\b.*\b(?:landlords?|council|trust|they|them|he|she)\b.*\b(?:see|get|learn|know|receive|find out)\b|\b(?:what|which)\b.*\b(?:send|sent|hand(?:ed)?|tell|give|goes?|share)\b.*\b(?:landlords?|council|them|there)\b|\b(?:does|will|can) (?:the|my) (?:landlord|council)\b.*\b(?:see|know|learn|find out)\b|\bwhat (?:you're|you are|we're|we are|i'm|i am) (?:sending|giving|telling|handing|saying)\b|\bwhat (?:you|we)(?:'ll| will)? (?:send|give|tell|hand|say|pass on)\b|\bwhat(?:'s| is) in (?:it(?! for\b)|there|the (?:paper|letter|papers|message))\b)/i;

/** The first two words of a landlord's name, which is what people call it. */
export const calledBy = (landlord) => landlord.split(" ").slice(0, 2).join(" ");
/** Words as a pattern that finds just them, with or without an apostrophe. A visitor's own desk may be called "Homes (North)". */
export const asPattern = (words) => words.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&").replace(/['’]/g, "['’]?");
/** True when somebody asks what goes to their landlord with the ring. They may call it by its name. */
export function asksWhatGoes(text, landlord) {
  const said = inOurWords(text);
  return GIVES_MY_NAME.test(said) || GOES_THERE.test(landlord ? said.replace(new RegExp(asPattern(calledBy(landlord)), "i"), "the landlord") : said);
}

/** "How many homes are there?" */
const HOW_MANY = /\bhow many (?:homes|flats|houses|cards|households|people)\b(?!.*\brings?\b(?! road))/i;
const HOW_MANY_RINGS = /\bhow many (?:[\w-]+ ){0,3}(?:rings?|circles?|groups?|chains?|loops?|match(?:es)?)\b/i;

/** True when an English question can only be about the homes, the rings, the answers or the card on this table. */
export const asksTheTable = (text) => { const said = inOurWords(text); return [MY_CARD, ANSWERS, HOW_MANY, HOW_MANY_RINGS, ITS_CODE, ONCE_MORE].some((one) => one.test(said)); };

/** What people ask once their landlord has the ring. */
const REFERENCE = /\b(?:reference|receipt|ref (?:no|number)|case (?:no|number))\b|^(?!.*\b(?:phone|mobile|telephone|chang\w*|house|door|flat)\b).*\b(?:the|that|my|this) number\b/i;
/** "Where do I find it again if I close the tab?" */
const LATER = /\b(?:close|closed|shut|leave|again|later|find|lose|lost|tomorrow|write|note)\b/i;
const WAITS = /^(?!.*\b(?:laws?|legal\w*|allowed|rights?|england|wales|scotland|ireland)\b).*(?:\bwhen\b.*\b(?:hear|know|find out|answer(?:s|ed)?|repl(?:y|ies)|decide[sd]?|decision|get back|respond|be told|agrees?)\b|\bhow (?:long|soon|much longer|many (?:days|weeks|months))\b|\b(?:by|until) (?:when|(?:what|which) (?:day|date))\b)/i;
const OTHERS = /\b(?:what|how|who|why|do|does|did|must|should|when)\b.*\b(?:the (?:others?|rest)|every(?:one|body) else|the other (?:\w+ )?(?:households?|tenants?|people|landlords?|families|homes?))\b|\b(?:all|each|every|both)(?: of)?(?: the| my| three| four| \d)* landlords?\b|\b(?:walter|noor|the duartes?|his|her|their)(?:'?s)? (?:own )?landlords?\b/i;
const DONE = new RegExp([
  "\\b(?:is|was) (?:that|this|it) (?:it|all|everything|the end|done|finished|over|enough|in)\\b", "\\b(?:are|am|have) (?:we|i|you) (?:\\w+ )?(?:done|finished|through)\\b", "\\b(?:anything|something) (?:else|more|left)\\b", "^\\W*(?:(?:and|so|ok|okay|are we|we're|all) )*(?:done|finished|sorted|complete)\\W*$", "\\b(?:i|we) (?:just |only )?(?:(?:have to|must|need to|should) )?wait\\b", "\\bwhat(?: else| more)? (?:do|should|must|can|shall|will) (?:i|we)\\b.*\\b(?:do|now|next|then)\\b", "\\bwhat(?: else| more)? (?:happens?|comes?|is left|remains|will happen)\\b",
  "\\b(?:pack(?:ing|ed)?|boxes|movers|removals?|notice|keys)\\b", "\\bwho (?:\\w+ )?(?:has|have|needs?|must)(?: to)? (?:agree|sign|say yes)\\b", "\\b(?:did|do|does|have|has|if) (?:they|it|the (?:landlord|council)|my (?:landlord|council|ring|application)|the ring)\\b.*\\b(?:g[eo]t|have|received?|arrived?|gone|go(?:ne)? through|come)\\b", "\\b(?:status|progress|application)\\b",
].join("|"), "i");
/** "And if they never answer?" is what the time limit in the law is about. */
const SILENCE = /\b(?:if|when|suppose|and)\b.*(?:n't|\bnot|\bnever|\bnobody|\bno one)\b.*\b(?:writes?|rings?(?= (?:me|us|back)\b)|calls?|answers?|repl(?:y|ies)|responds?|get back|hear|heard|write back)\b|\b(?:haven't|have not|never) (?:heard|(?:got|had) an? (?:answer|reply))\b|(?:n't|\bnot|\bnever) (?:answered|replied|responded|got back)\b|\bno (?:answer|reply)\b|\bignor(?:e[sd]?|ing) (?:me|us|it)\b|\b(?:says?|hear|heard|do|does) nothing\b|\bsilen(?:t|ce)\b|\b(?:if|when)\b.*\b(?:slow|too long|takes? (?:ages|forever|months|their time)|drag)\b/i;

/** "Tomasz has changed his mind": the household that has said no is in no ring any more. */
const comesBack = ({ answers, best_rings: [best] = [] }, request) => {
  const who = Array.isArray(answers) && answers.find(({ name, home, said }) => /^no/.test(said) && name && new RegExp(`\\b${asPattern(name)}\\b`, "i").test(request) && !best?.moves.includes(home));
  if (!who || /\bwhy\b/i.test(request) || !/(?<!\bto )\bchang\w* (?:his|her|their) minds?\b|\bwants? (?:to (?:be|come|get|join) )?(?:back )?in\b|\b(?:comes?|be|get|(?:let|take|put|have|bring|want)(?: (?:him|her|them|tomasz))?) (?:come )?back\b|\brejoin|\bsays? yes\b(?! to\b)|\bafter all\b/i.test(request)) return "";
  return best ? `${who.name} (${who.home}) is not in this ring. It closes without that home, so nothing changes for you.` : `This page plays ${who.name}, and that no stays. If it were a real household, you could put the same ring to everybody once more.`;
};

/** "Walter wants out, what now": somebody else steps back. */
export const steppedBack = (text) => /\b(?:walter|noor|tomasz|(?:the )?duartes?|he|she|they|(?:some|any)(?:one|body)|one of (?:them|us)|the others?|(?:one|another) household)\b/i.test(text) && STEPS_BACK.test(inOurWords(text));

/** What to do about that, or "" when nobody can know yet: "What if Noor changes her mind?" is about any ring. */
export function newsOfThem(text, facts) {
  const { handed_in: one, to_hand_in: next, best_rings: [best] = [] } = facts;
  if (!steppedBack(text)) return "";
  const back = comesBack(facts, text);
  if (back) return back;
  if (one) return `${/\b(?:can|could|may) (?:they|he|she|walter|noor|the)\b/i.test(text) ? "Yes, until every landlord has agreed in writing. " : ""}Then this ring cannot go ahead, because every household in it has to want it. Tell ${one.to}, with your reference ${one.reference}, and the others in the ring.`;
  if (!best || /\b(?:if|suppos\w+|imagine|in case|before|b4|unless|until|can|could|may|might|will|would|does|do|when)\b/i.test(text)) return "";
  return next ? "Then do not hand this ring in, because every household in it has to want it. To look for something else, tell me what to change on your card." : "Then this ring will not close, because every household in it has to say yes. Say “another one” to see a different ring.";
}

/** What somebody asks about the ring that their landlord has: "silence" for the law's time limit, "ring" for what the table tells, or "". */
export function asksAfterwards(text, landlord = "") {
  const said = inOurWords(text);
  if (SILENCE.test(said)) return "silence";
  return [REFERENCE, WAITS, OTHERS, DONE, STEPS_BACK, PUTS_RIGHT].some((one) => one.test(said)) || asksWhatGoes(text, landlord) ? "ring" : "";
}

/** Whether a request names a landlord, by the first two words of its name or by the last one: "the trust". */
const callsIt = (request, landlord = "") => [calledBy(landlord), landlord.split(" ").at(-1)].some((words) => words && new RegExp(`\\b${asPattern(words)}\\b`, "i").test(request));

/** What there is to say about the landlords of the other households. */
const theirLandlords = ({ handed_in: one, best_rings: [best] = [] }, request) => (one?.next || best?.said ? `${one && /\b(?:yet|already)\b|^\W*(?:(?:and|so|but) )?(?:has|have|did)\b/i.test(request) ? "I cannot see that from here. " : ""}Each of the other households hands the same ring in to its own landlord. Send them the link under “${one ? "Hand it in" : "Everyone's answer"}”, below the picture: it brings every signature along.` : "");

/** Where somebody finds one home that they ask for. */
const singleHomes = ({ lists }) => (lists.some(({ homes }) => Number.isInteger(homes))
  ? `Say what you are looking for, such as “Show me two bedrooms in Canalside”, and I look through the lists that came in. But a home here is only free when its household gets another one, so what counts is a ring. Each website shows its own list, too: ${links(lists)}.`
  : `I look for rings, not for single homes, because a home here is only free when its household gets another one. Each website can search its own list: ${links(lists)}.`);

/** "Is there a garden?", "How big is it?", while no home is on the table. */
/** The same in two or three words, once a home is on the table: "What about the balcony?", "Any stairs?" */
const SOME_FACT = /^\W*(?:(?:and|so|but|ok(?:ay)?|hm+|also|well)\W+)*(?:(?:what|how) about (?:the |its |an? |any )?|(?:is there |are there )?(?:the |an? |any )|how many )?(?:garden|balcony|lift|elevator|stairs|steps|flights(?: of stairs)?|(?:bed)?rooms|outside space|area|size|floor)(?: (?:there|are there|is there))?\W*$/i;
const WHICH_HOME = "Which home do you mean? None is on the table yet, because there is no ring. When one closes for you, I tell you what is known of your next home: its bedrooms, stairs or lift, area, rent, pets and outside space.";
const SOME_HOME = /^\W*(?:(?:and|so|but|ok(?:ay)?|hm+|also)\W+)*(?:(?:is|are) there (?:an? |any |some )?(?:\w+ )?(?:garden|balcony|lift|elevator|stairs|outside space|outdoor space)|(?:does|has|is|will) (?:it|that|this|the (?:flat|home|house|place)) (?:\w+ ){0,3}(?:garden|balcony|lift|elevator|stairs|bedrooms?|rooms?|big|small|large|nice|quiet)|how (?:big|small|large|nice|far|high(?: up)?) is (?:it|that|this|the (?:flat|home|house|place))|how many (?:bed)?rooms (?:does|has|are|is) (?:it|there|that|the (?:flat|home|house|place))(?: have| got)?|(?:what|which) (?:floor|area|part of town) is (?:it|that|this|the (?:flat|home|house|place))(?: on| in)?|where (?:exactly )?is (?:it|that|the (?:flat|home|house|place)))\W*$/i;

/** Who else is in the ring: by name once they have answered, and by their homes until then. After a no the ring is a new one, with somebody else in it. */
const theOthers = (facts) => {
  const { yes_still_counts: still, have_to_answer: open } = facts.best_rings?.[0] ?? {};
  const line = (says) => (one) => `- **${one.replace(/(?= \()|$/, "**")}: ${says}`;
  if (still) return [...still.filter((one) => one !== "You").map(line("yes, and that still counts")), ...open.map(line("has to answer, because that move is new"))].join("\n");
  const answered = theirNames(facts).filter(({ said }) => !/earlier/.test(said)).map(({ home, name, said }) => `- **${name}** (${home}): ${said}`).join("\n");
  const [best] = facts.best_rings ?? [];
  return answered || `The lists carry no names. People give theirs with their answer, when a ring is put to them.${best ? ` Until then I know the others by their homes. ${best.moves}.` : ""}`;
};

const theirDoors = (lists) => `Each door on the ring road has a website of its own, with its list, its house rules and an assistant that answers:\n${doorLines(lists)}`;

/** What hangs on the tenants' board. */
const theBoard = ({ lists }) => { const board = lists.find(({ landlord }) => /Canal Quarter/.test(landlord)); return `People pinned up notes in their own words, in 15 languages, on [the board of ${board.landlord}](${board.link}). Only those that could close a ring for you are read, if they say the right thing. Every note that has been read stands under “Notes and rings”, with the words that count marked.`; };

/** Marks an answer by one word of the question, such as "note" or "landlord". It is better than none for the demo voice, and a model finds a closer one in the facts. */
const LOOSE = true;

/** Each question with the answer that the table's facts give, or "" when they give none. */
const TALK = [
  [DIRECTLY, directly],
  ...RING_TALK,
  WHAT_WAS_ASKED,
  // "Does my landlord see any of this?" Once a ring is handed in, it does.
  [/\b(?:do|does|did|will|would|can|could|is|has)\b.*\b(?:my|our) (?:own )?(?:landlords?|council|housing (?:officer|association))\b.*\b(?:see|sees|know|knows|known|hear|hears|heard|find(?:s|ing)? out|found out|learn|notice|told|informed|involved|aware|get (?:to know|wind)|look(?:ing)? at)\b|\b(?:tell|telling|told|inform\w*)\b.*\b(?:my|our) (?:own )?(?:landlord|council)\b.*\?/i,
    ({ handed_in: one }) => (one ? `${one.to} has your ring, with ${one.got}. Of this chat it sees nothing.` : "No. Your landlord hears nothing from this page. When everybody in a ring has agreed, you hand the ring in yourself, in your landlord's own window. Until then nobody there knows that you are looking.")],
  // "Is Noor's cat allowed in my flat?"
  [/\b(?:pets?|cats?|dogs?|animals?)\b.*\b(?:allowed|permitted|ok(?:ay)?|fine|welcome|(?:come|live|move|stay)s?|a problem)\b.*\b(?:in|into|at|to) (?:my|our|this) (?:own |old )?(?:home|flat|house|place)\b|\b(?:allow|take|accept|permit)s?\b.*\b(?:pets?|cats?|dogs?|animals?)\b.*\b(?:in|into|at) (?:my|our|this) (?:own |old )?(?:home|flat|house|place)\b|\b(?:my|our|this) (?:own |old )?(?:home|flat|house|place) (?:allow|take|accept)s?\b.*\b(?:pets?|cats?|dogs?|animals?)\b/i,
    ({ visitor: { home, is } }) => { const mine = home === NO_NUMBER ? "your home" : home; return /\bpets allowed\b/.test(is) ? `Yes. Your card says that pets are allowed in ${mine}.` : /\bno pets\b/.test(is) ? `No. Your card says that no pets are allowed in ${mine}.` : "Your card does not say yet whether pets are allowed in your home. Tell me, and I note it."; }],
  // "Was his no scripted?" Before anybody has answered, this would give the story away.
  [/\b(?:staged?|scripted|planned|rigged|(?:a|was (?:it|this|that|he|his no)|is (?:it|this|that)|all) set-?up|pre-?written|rehearsed|on purpose|part of (?:the|a|your) (?:story|script|demo|show|plan)|always (?:say|says|the same|happen\w*|comes?)|every time|bound to|meant to|supposed to)\b/i,
    ({ answers }, request) => (Array.isArray(answers) && answers.some(({ said }) => /^no/.test(said)) && !/\b(?:real|life|site|page|town)\b/i.test(request) ? "Tomasz's no is part of the story: it comes every time, and the words of the others were written beforehand too. Not staged are the lists, the search that finds the next ring, the calls to the landlords' sites and the signatures." : "")],
  // "Is the reference worth anything?"
  [/\b(?:reference|receipt)\b.*\b(?:worth|proof|prove\w*|good for|for\?|valid|mean\w*|guarantee\w*|binding|count\w*|do with|help\w*)\b|\bwhat (?:good|use) is\b.*\b(?:reference|receipt|number)\b|\b(?:proof|guarantee|worth)\b.*\b(?:reference|receipt)\b/i,
    ({ handed_in: one }) => (one ? `It shows that ${one.to} took in a complete ring on that day, and by that number it finds the ring again. It is no permission yet: nobody moves before every landlord in the ring has agreed in writing.` : "")],
  // "They answer by 6 February, but we move from 1 February?"
  [/\b(?:answers?|reply|replies|decides?|decision|agrees?)\b.*\b(?:february|after|later|too late|before)\b.*\b(?:mov(?:e|es|ing)|starts?|february|dates?)\b|\b(?:mov(?:e|es|ing)|starts?|dates?|february)\b.*\b(?:before|earlier than|sooner than|but)\b.*\b(?:answers?|reply|replies|decides?|decision|agrees?|february)\b/i,
    ({ best_rings: [best] = [], handed_in: one }) => (best && one?.answers_by ? `The dates say when everybody in the ring could move, not when they will: ${datesOf(best.dates)}. ${one.to} answers by ${dayWords(one.answers_by)}, and nobody moves before every landlord has agreed. So the first of those days may pass while they decide.` : "")],
  // Before a ring is put to anybody, only the desks can have answered.
  [/\b(?:did|have|has)\b.*\b(?:all|every|each|any|one|four|they)\b.*\b(?:answer\w*|repl\w+|respond\w*|open\w*|ignor\w*|let (?:you|us) in)\b/i, (facts) => {
    const came = cameIn(facts);
    return Array.isArray(facts.answers) || !came.length ? "" : `${came.length === facts.lists.length ? `All ${came.length}` : `${came.length} of ${facts.lists.length}`} answered and sent their lists: ${joined(came.map(({ landlord, homes }) => `${homes} homes from ${landlord}`))}.`;
  }],
  // "And if they never answer?"
  [SILENCE, ({ handed_in: one }) => (one ? `In England a landlord that has not said no within 42 days can no longer use the grounds in the Act. But nobody moves before it has agreed in writing. So ask after it, with your reference ${one.reference}. If that does not help, a tenants' advice service can. This is information, not legal advice.` : "")],
  [/\b[A-Z]?\p{L}{3,}\b/iu, comesBack],
  [STEPS_BACK, (facts, request) => (facts.handed_in && (/\b(?:i|we|my|our)\b/i.test(request) || !steppedBack(request)) ? facts.handed_in.to_step_back : newsOfThem(request, facts))],
  [PUTS_RIGHT, ({ handed_in: one }) => (one ? `Not from this page. Tell ${one.to}, with your reference ${one.reference}. If a home, a move or a date changes, it is a new ring, and everybody in it has to say yes once more.` : "")],
  [THEIR_LANDLORDS, theirLandlords],
  [/\bwho(?:['’]s| is| was) (?:my|our) landlord\b|\b(?:which|what) landlord (?:do (?:i|we) have|is (?:mine|ours|my|our))\b/i, ({ visitor: { home, landlord } }) => (landlord ? `Your landlord is ${landlord}.${home === NO_NUMBER ? "" : ` That is what the number ${home} says.`}` : "You have not told me who your landlord is. Say it at any time, such as “My landlord is Harbour Row Homes”.")],
  // "Who answered for the trust?"
  [/\bwho\b.*\b(?:answer(?:ed|s)?|sp(?:oke|eaks?)|repl(?:ied|ies))\b.*\b(?:for|on behalf of) (?!(?:him|her|them|tomasz|walter|noor|me|us|the duartes?)\b)|\bwho (?:was|is) (?:that|it|this)\b.*\b(?:answer(?:ed|ing)?|speaking|repl(?:ied|ying))\b|\b(?:did|was|is|has) (?:that |it |this |the answer )?(?:from |by |written by )?(?:an? |the |any)(?:(?:real|actual|human|living) )?(?:person|human|body|one|agent|assistant|bot|ai|robot|machine|computer) (?:(?:who|that|really|actually|just) )*(?:answer(?:ed)?|repl(?:y|ied)|decided?|sa(?:y|id))\b/i, ({ last_question: one }) => (one ? `The assistant that ${one.to} publishes on its own website. It ran here in your tab, looked into that landlord's own data about ${one.about}, and answered: “${one.words}”` : "")],
  // "Did an AI read their answer?"
  [/\b(?:answer|reply|it|they|that|sentence)\b.*\b(?:read by|misunderst\w+|misread|understood|interpret\w*)\b|\bwho (?:read|understood|checked) (?:the|that|its|their) (?:answer|reply)\b|\b(?:ai|llm|model|machine|computer|script|bot)\b.*\b(?:reads?|interpret\w*|underst(?:and|ood)|misread|misunderst\w+)\b.*\b(?:answers?|repl(?:y|ies)|sentence|response)\b/i, ({ last_question: one }) => (one ? `${itsAnswer(one)} Beside that sentence, their website sent a plain yes or no, which code reads. So nobody has to interpret it.` : "")],
  [ITS_CODE, () => "A ring's code stands for exactly these homes, moves and dates: it is a short fingerprint of them, a hash. Change one of them, and the code changes too. So everybody can tell that they mean the same ring."],
  [/\bsame (?:flat|home|house|place|rent|move)\b/i, ({ best_rings: [best] = [] }) => { const [mine] = /^You would get [^.]+/.exec(best?.moves ?? "") ?? []; return mine ? `${best.yes_still_counts?.some((name) => /^You/.test(name)) ? "Yes, your move stays the same. " : ""}${mine}.` : ""; }],
  [/^(?!.*\bsignatures?\b).*\b(?:did|have|do) you (?:\w+ )?check(?:ed)?\b|\b(?:works?|fits?|suits?|ok(?:ay)?|right|fine|enough) (?:for )?(?:him|her|them|noor|walter|the duartes?|every(?:one|body)|the others?)\b/i, ({ best_rings: [best] = [] }) => (best ? `${EVERY_HOME_SUITS} You can check that under “Notes and rings”.` : "")],
  // Once a ring is over, nobody of it moves.
  [/\bwhat (?:happens?|will happen|becomes?|about|does (?:this|that|it|his no) mean for)\b.*\b(?:walter|noor|the duartes?|the others?|them|him|her|me|us)\b|\b(?:still in|lose|lost)\b|\b(?:start|begin) (?:over|again|from (?:the )?(?:start|scratch|beginning))\b/i, (facts) => (facts.best_rings?.length === 0 && theirNames(facts).some(({ said }) => said === "no") ? "That ring is over, so for now everybody stays at home, and nobody has lost anything. A new ring can keep most of the moves, and then few people have to be asked again." : "")],
  [/\b(?:the|my|our|that|this) (?:new|next) (?:flat|home|house|place)\b/i, (facts) => (facts.best_rings?.length === 0 ? `${noRing(facts)} So there is no new home yet.` : "")],
  [REFERENCE, ({ handed_in: one }, request) => (one ? `Your reference is ${one.reference}. ${one.to} gave it to you when it took your ring in.${one.out_of_date ? " You have changed your card since then, so tell them about it." : ""} It stands under “Hand it in”, below the picture.${LATER.test(request) ? " Write it down, or keep the tab open: this page forgets everything when you close it." : ""}` : "You have no reference yet. Your landlord gives you one when it takes a ring in.")],
  [WAITS, ({ handed_in: one }) => (one ? one.answers_by ? `${one.to} answers by ${dayWords(one.answers_by)}. The other landlords in the ring give answers of their own. Nobody moves before all of them have agreed in writing.` : `${one.to} has not said by when it answers. Ask it, with your reference ${one.reference}.` : "")],
  [/\bwho (?:lives|lived|is) (?:there|in)\b|\bwho are the (?:other|others|rest|(?:two|three|four|\d))\b(?! (?:\w+ )?(?:landlords?|doors?|desks?|agents?|sites?|websites?|councils?|trusts?)\b)|\bwho else\b.*\b(?:rings?|swap|in it)\b/i, theOthers],
  [/\bmend(?:s|ed|ing)?\b.*\b(?:means?|is what)\b|\b(?:mean\w*|what(?:['’]s| is))\b.*\bmend/i, () => "When somebody says no, their ring is over. To mend it is to find a new one that keeps most of the moves, so that fewer people have to be asked again."],
  // After a ring was mended, the table knows whose yes still counts.
  [ONCE_MORE, (facts, request) => {
    const { yes_still_counts: still, have_to_answer: open, moves, said } = facts.best_rings?.[0] ?? {};
    const [no] = theirNames(facts).filter((one) => /^no/.test(one.said));
    if (said && no && CHANGED.test(request)) return `After ${no.name}'s no, the ring goes another way, and everybody in it has said yes: ${moves}.`;
    if (!still) return /\bagain\b|\byes(?:es)?\b.*\b(?:still|count|valid)/i.test(request) && theirNames(facts).some(({ said }) => said === "no") ? "Only those whose move changes. Whoever keeps the same move on the same dates has said yes already, and that still counts." : "";
    const { new_in_it: [first, ...more] = [], no_longer_in_it: gone = [] } = facts.best_rings[0];
    const instead = first && gone.length ? ` ${joined([first, ...more])} ${more.length ? "take" : "takes"} the place of ${joined(gone).replace(/(?<=^|\w )The /g, "the ")}.` : "";
    return `This ring is new.${instead} ${joined(still).replace(/(?<=\w )The /g, "the ")} said yes to the one before. That still counts, because ${still.length > 1 ? "their moves stay" : "that move stays"} the same. ${joined(open).replace(/(?<=\w )The /g, "the ")} ${open.length > 1 ? "have" : "has"} to answer.${CHANGED.test(request) ? ` Now it goes like this: ${moves}.` : ""}`;
  }],
  [/./, ({ to_hand_in: one, handed_in: had }, request) => (!(one ?? had) || !asksWhatGoes(request, (one ?? had).to) ? "" : one ? `${one.to} gets ${one.gets}. You read the exact words before they go. Your name and your tenancy number you type into their own window.` : `${had.to} got ${had.got}. What you typed into its own window went to nobody else.`)],
  // "What did they say?" The people of a ring that is on the table now have spoken last.
  [HEARD, (facts, request) => {
    const { last_question: one, handed_in: had, best_rings: [best] = [] } = facts;
    if (theirAnswers(facts, request).length) return "";
    // Once a landlord has the ring, "they" are that one, and "the trust" is still the one that was asked before.
    const isMeant = had ? callsIt(request, one?.to) && !callsIt(request, had.to) : (best && !best.said) || /\b(?:landlord|council|trust|co-?op)\b/i.test(request);
    if (one && isMeant) return itsAnswer(one);
    return /\b(?:they|others|every(?:one|body))\b/i.test(request) ? theirNames(facts).filter(({ said }) => said !== "waiting").map((one) => `- ${itsWords(one)}`).join("\n") : "";
  }],
  // "What does Walter get?", "What happens to Noor's cat?"
  [/\b(?:what|where|which)\b.*\b(?:gets?|moves?|goes?|go|ends? up|lives?)\b|\bwhat (?:happens?|will happen|becomes?) (?:to|of|with)\b/i, (facts, request) => {
    const moves = theirMoves(facts, request);
    return moves && /\b(?:pets?|cats?|dogs?|animals?)\b/i.test(request) ? `${moves} A household with a pet only gets a home that takes pets.` : moves;
  }],
  // "Who is Noor?", "Why are the Duartes leaving?"
  [/\bwho(?:['’]s| is| are| was| were)\b|\btell me (?:more )?about\b|\bwhy\b.*\b(?:leav(?:e|es|ing)|mov(?:e|es|ing)|wants? (?:out|to (?:go|leave|move|swap))|giv(?:e|es|ing)\b.*\bup|swap(?:s|ping)?)\b/i, (facts, request) => [...theirLines(request, facts), ...theirAnswers(facts, request)].join("\n")],
  // "Why did Tomasz say no?" Somebody who has not been asked yet has only said what they need. In a long question a name may stand for anything.
  [/\bwhy\b.*\b(?:say|said|no|refused?)\b|\b(?:say|says|said|answer(?:s|ed)?|agree[ds]?|refused?|happy|repl(?:y|ied))\b/i, (facts, request) => theirAnswers(facts, request).join(" ")],
  [/./, (facts, request) => theirAnswers(facts, request).join(" ") || theirLines(request, facts).join("\n"), LOOSE],
  [/\btomasz\b/i, (facts) => theirNames(facts).some(({ name }) => name === "Tomasz") ? "" : "Nobody of that name is on the table yet. The lists carry no names, and people give theirs only with their answer, when a ring is put to them."],
  [ANSWERS, ({ answers }) => (Array.isArray(answers) ? answers.map(({ home, name, said }) => `- **${name === "not known yet" ? home : name}**: ${said === "waiting" ? "no answer yet" : said}`).join("\n") : answers)],
  [MY_CARD, cardLine],
  [/^\W*(?:but |so |and )?(?:is|are|was|were) (?:this|that|it|these|they) (?:really |any |a |all )*(?:good|ok(?:ay)?|fine|right|suitable|worth it|fair)\b(?! (?:if|that|to|i|we)\b)/i, ({ best_rings: [best] = [] }) => (best ? `${EVERY_HOME_SUITS} ${best.moves}.` : "")],
  // "Why February to April?", "Why these dates?"
  [new RegExp(`\\bwhy\\b.*\\b(?:dates?|days|months?|${MONTHS})\\b`, "i"), ({ best_rings: [best] = [] }) => (best ? `Those are the days that suit all ${best.homes} households in the ring, by what their cards say: ${datesOf(best.dates)}. A household that names no dates can move on any day.` : "")],
  [/\bwhy\b.*\b(?:this|that|the first) (?:one|ring|choice|order)\b|\bwhy (?:me|us|them|these)\b/i, ({ best_rings: [best] = [] }) => (best ? "Because every home in it suits the household that moves in, on all of the facts that people gave. When several rings are possible, I put first the one in which the least lucky household still does best, and then the shorter one." : "")],
  [MONTH, (facts, request) => onThoseDays(request, facts)],
  [OTHER_DAYS, otherDays],
  [new RegExp(`\\bwhen\\b.*\\b(?:move|moving|start|happen|keys?|sleep\\w*|liv(?:e|ing) (?:in|there)|be (?:in|there|settled))\\b|\\b(?:what|which) (?:date|day|month)s?\\b|\\bhow soon\\b|\\bhow long\\b.*\\b(?:until|till|before)\\b.*\\bmove\\b|${MONTH.source}`, "i"), ({ best_rings: [best] = [] }) => (best ? `You would move ${datesOf(best.dates)}, if ${best.said ? "" : "everybody says yes and "}every landlord agrees in writing. Those are the days that suit all ${best.homes} households in the ring.` : "There is no ring yet, so there is no date. The days that suit every household in a ring come from their cards. Say when you could move, such as “From March to May”, and I look only for rings that fit.")],
  // "What do I do until February?"
  [/\bwhat\b.*\b(?:do|should|can|must|shall)\b.*\b(?:until|till|meantime|meanwhile|while (?:i|we) wait|before (?:then|that|they))\b/i, ({ handed_in: one }) => (one ? `Wait, and change nothing yet: give no notice, book no van and pay nobody before every landlord has agreed in writing. ${one.answers_by ? `${one.to} answers by ${dayWords(one.answers_by)}. ` : ""}Send the others the link under “Hand it in”, below the picture, so that they can hand the same ring in.` : "")],
  [OTHERS, theirLandlords],
  [DONE, ({ handed_in: one }) => one?.next ?? ""],
  [/\bwhose (?:notice)?board\b|\bwhat(?:['’]s| is| do(?:es)?) (?:in |on )?(?:the|these|those) (?:notes?|adverts?|board)\b|\b(?:can|could|may|let) (?:i|we|me|us) (?:\w+ )?(?:see|read|view|open|look at|(?:have|take|get) an? (?:\w+ )?(?:look|peek|glance|read) (?:at|of|through)) (?:(?:all|some|any|one|a few) )?(?:of )?(?:the|these|those|their|your) (?:\w+ )?(?:notes?|adverts?|(?:notice)?board)\b/i, theBoard],
  [/\bnotes?\b|\badverts?\b|\b(?:notice)?board\b|\bwho wrote\b|\bread(?:ing)? (?:them|these|those)\b|\bin english\b|\b(?:what|which) languages?\b/i, theBoard, LOOSE],
  [/\bcheck\w*\b.*\bsignatures?\b|\bsignatures?\b.*\bcheck/i, ({ handed_in: to }) => (to ? `Yes. ${to.to} checked every signature again, in its own window, before it gave you the reference ${to.reference}.` : "This page checks every signature as soon as it is there. Your landlord checks them all again when you hand the ring in.")],
  // "How many of the 154 are in Canalside?" and "What is the most expensive one?" are for the search of each website.
  [/\b(?:how many|is any|are any)\b.*\b(?:homes|flats|houses|of (?:the|them|those|these))\b.*\b(?:in|near|with|without|under|below|over|have|has)\b(?!.*\b(?:rings?|lists?|town|all|total)\b)|\b(?:most|least) expensive\b|\b(?:cheapest|dearest|priciest|biggest|largest|smallest|nicest) (?:one|home|flat|house|place)\b|\bbrowse\b|\b(?:look|go|scroll|flick|click) through (?:(?:all|every|each|of|the|these|those|whole|your|their) )*(?:homes?|flats?|houses?|lists?|places)\b/i, singleHomes],
  [/\b(?:how many|(?:a |such a |quite a )?lots? of|so many|that many) (?:homes|flats|houses|cards|households|people)\b(?!.*\brings?\b(?! road))|\bhow big is (?:the|this) town\b|\b(?:most|fewest|biggest|largest|longest|smallest|shortest)\b.*\b(?:homes|flats|list|landlord)\b|\b(?:landlord|list|desk|door)s?\b.*\b(?:most|fewest|biggest|largest|longest|smallest)\b/i, (facts) => { const came = cameIn(facts); return came.length ? `${came.reduce((sum, { homes }) => sum + homes, 0)} homes are on the lists that came in: ${came.map(({ landlord, homes }) => `${homes} from ${landlord}`).join(", ")}.` : "No list has come in yet, so I know of no homes."; }],
  // A code that is on nobody's table, such as the one of a ring that has fallen apart.
  [/\b[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}\b/, ({ best_rings: best = [] }, request) => { const [code] = /\b[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}\b/.exec(request); const ring = best.find((one) => one.ring === code); return ring ? ringLines([ring]) : `There is no ring ${code} on the table now.`; }],
  [/\bhow many (?:homes|flats|houses|cards|households|families|people|moves)\b.*\brings?\b(?! road)/i, ringLine],
  [RINGS, (facts) => {
    const { possible_rings: count = 0, best_rings: best = [] } = facts;
    if (!best.length) return noRing(facts);
    if (best[0].said) return `This is the ring to which everybody has said yes:\n${ringLines(best)}`;
    return `${count === 1 ? "One ring is" : `${count} rings are`} possible. ${best.length > 1 ? "These suit you best" : "It goes like this"}:\n${ringLines(best)}`;
  }, LOOSE],
  // "Why did he say no?"
  [/\bwhy\b.*\b(?:say|said|answer(?:ed)?|refused?|drop(?:ped)?|out|br[eo]a?ke?n?|fail(?:ed)?|f[ae]ll(?:en)? apart)\b|\bwhat(?:['’]s| is| has| went| happened| did| broke)?\b.*\b(?:wrong|happened|broke)\b/i, (facts, request) => theirNames(facts).filter(({ said }) => said === "no" || (/^no\b/.test(said) && /\b(?:why|wrong|broke)\b/i.test(request))).map(itsWords).join(" ")],
  [/\bwhy\b.*(?:n't|\b(?:no|not|none|nothing|nobody))\b|\b(?:not (?:a single )?one|none|nobody|nothing)\b.*\b(?:fits?|match(?:es)?|suits?|works?|good|for (?:me|us|her))\b/i, whyNone],
  [/\b(?:is|was) (?:that|it|this) (?:it|over|the end)(?: now| then)?\W*$|\b(?:fail(?:ed|ure)?|hopeless|dead|waste of time|give up|no (?:good|use|luck)|(?:didn't|doesn't|not|won't) work(?:ing)?)\b/i, (facts) => (facts.best_rings?.length ? "" : noRing(facts))],
  // The rent of "that home" is on its card. Without a ring there is no such home.
  [/\b(?:how much|what)\b.*\b(?:rent|pay)\b/i, ({ best_rings: best = [] }) => (best.length ? "" : "That depends on the ring. When one closes for you, I can tell you the rent of the home that you would get.")],
  [/\bhand(?:ing)?\b.*\bin\b|\bsubmit\b/i, () => "The ring goes to your own landlord's website once everybody has said yes. Their assistant opens their own window, and there you check the ring and type your name and your tenancy number. What you type there goes to them and never reaches me."],
  [/\b(?:the|this|that|my|our|your|an?) (?:\w+ )?ring\b(?! road)/i, ringLine, LOOSE],
  [/\bwhat (?:just |has )?happened\b/i, ({ best_rings: [best] = [] }) => (best?.said ? `Everybody has said yes to this ring:\n${ringLines([best])}` : "")],
  [/^(?!.*\b(?:my|our) (?:\w+ )?(?:homes?|flats?|houses?)\b|.*\bwhat if\b|.*\bhouse rules\b).*(?:\b(?:any|which|what|find|show|list|are there|do you have|see)\b.*\b(?:homes?|flats?|houses?|bed(?:room)?s?)\b|\b(?:is|are) there\b.*\b(?:one|any(?:thing)?|something|some)\b.*\b(?:with|without|in|near|under|below|on)\b|\b(?:do you have|have you got|got)\b.*\b(?:any(?:thing)?|something|one)\b.*\b(?:with|without|in|near|under|below|on)\b)/i, singleHomes],
  [/^\W*(?:(?:so|and|ok(?:ay)?|but)\W+)*(?:which|what|who are the|name the|list the) (?:four )?(?:landlords?|desks?|doors?)\b(?: (?:are|is) (?:there|they|these|those|here|it)| do you (?:have|know|ask))?\W*(?:name them|tell me|please)?\W*$/i, ({ lists }) => theirDoors(lists)],
  [SOME_HOME, ({ best_rings: [best] = [] }) => (best ? "" : WHICH_HOME)],
  [SOME_FACT, (facts) => (facts.best_rings?.[0] || !cameIn(facts).length ? "" : WHICH_HOME)],
  // "Day shifts?" repeats a word of an answer.
  [/^(?!.*\b(?:names?|called)\b)\W*(?:[^\s]+\s+){0,4}[^\s]+\W*$/, (facts, request) => { const one = facts.last_question; return one && sharesAWord(request, one.words) ? itsAnswer(one) : theirNames(facts).filter(({ words }) => words && sharesAWord(request, words)).slice(0, 1).map(itsWords).join(""); }],
  [/./, ({ lists }, request) => {
    const named = landlordsIn(request, lists);
    if (!named.length && !/\b(?:landlords?|desks?|doors?|websites|council|co-?op|trust|union|noticeboard|rules|ring road|who are they|which list|the lists)\b/i.test(request)) return "";
    return theirDoors(named.length ? named : lists);
  }, LOOSE],
];

function links(lists) {
  return lists.map(({ landlord, link }) => `[${landlord}](${link})`).join(", ").replace(/, ([^,]*)$/, " and $1");
}

/** "Is there any other ring without SB-19?" */
const RING_WITHOUT = /\brings?\b(?! road).*\b(?:without|not (?:with|through|via)|other than|besides|except|instead of|leaves? out|that (?:skips?|avoids?))\b|\b(?:without|leave out|skip|avoid)\b.*\brings?\b(?! road)/i;

/** An answer that is always there, or that only needs a look at the table. */
const worded = (answer, facts) => (typeof answer === "function" ? answer(facts) : answer);

/**
 * An answer from the table's facts, or "" when none of them fits the question.
 *
 * @param {string} request the visitor's question
 * @param {object} facts the result of website_read_table
 * @param {[RegExp, string | function(object): string][]} always answers that need no facts, or hardly any. They go before the table's own.
 * @param {boolean} closeOnly whether to leave out the loose ones
 */
export function tableTalk(request, facts, always = [], closeOnly = false) {
  if (facts.homes.length && RING_WITHOUT.test(inOurWords(request))) {
    const others = (facts.best_rings ?? []).filter(({ moves }) => !facts.homes.some(({ home }) => moves.includes(home)));
    return others.length ? `Yes. Without ${joined(facts.homes.map(({ home }) => home))} ${others.length > 1 ? "these are" : "this one is"} possible:\n${ringLines(others)}` : `Not with what is known so far. ${noRing(facts)}`;
  }
  if (facts.homes.length) {
    const moves = MOVES.test(request) && theirMoves(facts, request);
    if (moves) return moves;
    const [board] = facts.homes.filter(({ who_lets: who }) => who);
    if (board && /\blandlord|\bowns?\b|\brent from\b/i.test(request)) return `The landlord of ${board.home} is ${board.who_lets}. The household there knows, and hands a ring in to that landlord itself. Ask for the name before you sign anything.`;
    const [unknown] = facts.visitor.home === NO_NUMBER ? facts.homes.filter(({ landlord }) => !landlord) : [];
    const answer = facts.homes.length === 1 ? yesOrNo(request, facts.homes[0]) : "";
    return `${answer && `${answer}\n`}${facts.homes.map(homeLine).join("\n")}${unknown ? `\n\nIf ${unknown.home} is your own home, say “I live in ${unknown.home}”.` : ""}`;
  }
  const said = inOurWords(request);
  const [, ready] = always.find(([asks]) => asks.test(request) || asks.test(said)) ?? [];
  if (ready) return worded(ready, facts);
  const sure = worry(request, facts);
  if (sure && !isVague(sure)) return sure;
  for (const [asks, answer, isLoose] of TALK) {
    const found = !(isLoose && closeOnly) && (asks.test(request) || asks.test(said)) && answer(facts, request);
    if (found) return found;
  }
  return sure;
}

/**
 * What the page would say to a question by itself, or "".
 *
 * @param {string} request the question, in English
 * @param {object} facts the result of website_read_table
 * @param {string} offer the page's next question
 * @param {boolean} isCard whether that one is about the card
 */
export function ownAnswer(request, facts, offer, isCard) {
  return aboutTheStep(request, offer, isCard) || (facts.homes.length ? worded(AT_ONCE.find(([asks]) => asks.test(inOurWords(request)))?.[1], facts) : tableTalk(request, facts, [...AT_ONCE, ...SMALL_TALK], true)) || "";
}
