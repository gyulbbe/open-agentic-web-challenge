// Does somebody ask something, although no question mark says so? And do they only ask what would
// be if they accepted more? For English messages. The patterns for other languages know less.

import { evenly, inOurWords } from "../lib/spelling.js";

const AUXILIARY = "(?:is|are|am|was|were|can|could|do|does|did|will|would|should|must|may|might|has|have|(?:is|are|was|were|ca|could|do|does|did|wo|would|should|has|have)n'?t)";
const SUBJECT = "(?:i|we|you|he|she|it|they|this|that|these|those|there|the|a|an|my|our|your|his|her|their|(?:any|some|every)(?:body|one|thing| of)|any|no(?:body| one)|people|tenants?|landlords?|councils?|neighbours?|swaps?|swapping|rings?|agents?|pets?|housing|[a-z]{2} ?-?\\d\\d|maya|walter|noor|tomasz|duartes?|harbour|millrace|saint|st|canal\\w*|ropewalks|northgate|hill)";
/** "Does Priya know about the stairs": what somebody else does is nothing that people tell without a name in front. "Does need a lift" leaves out who. */
const OF_SOMEBODY = "(?:does|did) (?!(?:not|nothing|already|so|well|fine|need|want|have|like|mind)\\b)[a-z]+(?: [a-z]+)? (?:know|have|want|need|get|pay|like|mind|agree|live|see|say|still|really|ever|allow|accept|take|let|permit|charge|cost|mean|answer|help|work|count)";
/** Small words with which people begin. */
const LEAD = "(?:(?:so|and|but|or|ok|okay|right|well|now|then|sorry|wait|hang on|hold on|hi|hiya|hello|hey|please|also|anyway|actually|just|oh|honestly|love|mate|dear|excuse me|(?:quick|one|silly|serious) question|out of interest|by law|in law|legally|dev here|go on)\\W+){0,4}";
const ASKS = "(?:how(?! (?:lovely|nice|kind|sweet|annoying|wonderful|exciting|great|good|cool|clever|sad|funny|awful|thoughtful|weird)\\b(?! " + AUXILIARY + "\\b))|what(?! (?:i|we|matters|a|an)\\b)|whats|hows|why|whos?(?!\\]| ?:)|whose|which|(?:when|where)(?! (?:i|we|he|she|they|it|you)\\b)(?=(?:'s| [a-z]*? ?" + AUXILIARY + ")\\b)|wheres)";
/** How a sentence begins that asks something, and how a part behind a comma does. There "who" and "which" may tell more about somebody. */
const [SENTENCE, PART] = [
  `^\\W*${LEAD}(?:(?:by|on|in|from|until|at|for|to|of|with|under|since) )?(?:${ASKS}\\b|${AUXILIARY} ${SUBJECT}\\b|${OF_SOMEBODY}\\b|any(?:one|body|thing)? (?:chance|news|idea|luck|joy|more|other|else|\\w+ (?:beds?|homes?|flats?)|homes?|rings?|answers?)\\b)`,
  `^\\W*(?:(?:and|but|so|then) )?(?:how (?:much|many|long|far|big|do|does|did|can|could|would|will|is|are|come)|what(?:'s| is| are| does| do| did| happens?| would| could| can| was| will)|why|${AUXILIARY} ${SUBJECT})\\b`,
].map((pattern) => new RegExp(pattern, "i"));
/** "If I took one more flight would that open anything": the question stands behind the "if", without a comma. */
const AFTER_IF = new RegExp(`\\b(?:if|suppose|say)\\b.*\\b(?:would|could|will|can|does|do|is|are) (?:it|that|this|there|i|we|they|he|she|you|my|any\\w*|some\\w*|more)\\b`, "i");
/** "I don't understand how it works", "I'm wondering about the notes": nobody says that who does not want to know. */
const WONDERS = /\b(?:i|we)(?:'m| am|'re| are|'d| would|'ve| have)? ?(?:(?:still|just|also|really|was|always) )?(?:(?:don't|do not|can't|cannot|didn't|never) (?:quite |really )?(?:understand|see|get|follow|know|work out|figure out)|(?:like|love|want|need|keen|curious) to (?:know|understand|see|hear|learn)|(?:like|want|need) (?:a|an|the|some) (?:list|idea|overview|summary|explanation|reason)|wonder(?:ed|ing)?|curious|asking myself|not (?:sure|clear))\b(?=[^.;]*\b(?:how|why|what|which|who|whose|whether|if|when|about)\b)/i;
/** Words that want to hear something: "tell me about it". */
const TELL = new RegExp(`^\\W*${LEAD}(?:(?:can|could|would|will) you )?(?:tell (?:me|us)|show (?:me|us)|explain|describe|talk (?:me|us) through|walk (?:me|us) through|read (?:me|us|(?:my|the) card|it|that|out)|remind (?:me|us)|give (?:me|us) (?:an? (?:idea|overview|summary|rundown)|the (?:details|gist)))\\b`, "i");
/** "Can you put me down for three?" tells something in the shape of a question, and so do "Show me two-bedroom homes" and "Put the Harbour down as well, would you?" */
export const ORDERS = /^\W*(?:(?:and|so|ok|okay|please|then|now|also|just|right|yes|no|oh)\W+){0,3}(?:put (?!simply|bluntly|another way|differently|it (?:simply|bluntly|another way|differently))|add |include |count |(?:make|change|take|write|set) (?:it|that|them|my|our|the|me|us|@)|(?:drop|remove|delete|scrap|cross|strike|leave out|leave (?!it\b|that\b|this\b|them\b)\w+(?: \w+)? out) )|\b(?:show|find|get) (?:me|us) (?:(?:an?|some|all|any|the) )?(?:homes?|flats?|houses?|places?|somewhere|something|anything|\d|one|two|three|four)\b(?!-\d)|\b(?:can|could|would|will) you (?:(?:please|just|also|kindly) )*(?:change|put|make|alter|amend|note|add|take|remove|delete|drop|scrap|leave (?:out|(?:the )?(?:harbour|ropewalks|canalside|millrace|northgate|hill) out)|correct|update|set|write|save|switch|swap (?:it|that|my|the)|lower|raise|knock on|ask|read the notes?)\b|\b(?:what|how) about (?:(?:only|just) (?:the |saint |st\.? )?(?:harbour|ropewalks|canalside|millrace|northgate|hill|brigid|\d\b|one|two|three|four)|(?:the )?(?:\w+ ){1,3}(?:only|instead)\b(?! of\b))/i;

/** A question mark in any script. The Greek one looks like a semicolon. */
const MARK = "(?:[?？؟፧՞\\u037e]|(?<=\\p{Script=Greek}[^\\n]*);)";
const LAST_MARK = new RegExp(`${MARK}[\\s\\p{P}]*$`, "u");
/** True when a text in any language ends with a question. */
export const endsAsking = (text) => LAST_MARK.test(text);

export const sentences = (text) => evenly(text).split(/(?<=[.!?;\n])\s*/).filter((one) => /\p{L}/u.test(one));

/** "Great, do it now please" and "have a look at them" begin like a question, and ask nothing. */
const DO_IT = /^\W*(?:(?:and|so|then|please|just|ok|okay|now|right|yes|do|go on)\W+)*have (?:a|another) (?:\w+ )?(?:look|go|read|peek|try|think|guess|chat|word|day|evening|weekend|christmas|one)\b|^\W*(?:(?:and|so|then|please|just|ok|okay|now|right|yes|let's|go on)\W+)*do (?:it|that|this|so)(?: (?:now|please|then|for (?:me|us)|right away|at once|already|too|as well))*\W*$/i;

/** True when a sentence already begins like a question, or like the wish to hear something. */
const beginsAsking = (sentence) => !DO_IT.test(sentence) && [SENTENCE, TELL, AFTER_IF, WONDERS].some((one) => one.test(sentence));
/** True when one sentence asks something. */
const isQuestion = (sentence) => /\?\W*$/.test(sentence) || beginsAsking(sentence) || sentence.split(/[,:]| - | – /).slice(1).some((part) => PART.test(part) && !DO_IT.test(part));

/** What a card has a line for. */
const AREA = "(?:the )?(?:harbour|ropewalks|canalside|millrace|northgate|(?:(?:st|saint)\\.? brigid'?s )?hill)";
const ON_A_CARD = `(?:£ ?\\d{3,4}|\\b(?:gardens?|balcon(?:y|ies)|outside space|lifts?(?! to\\b)|(?:\\d|one|two|three|four|five)[- ]?(?:st|nd|rd|th|or more|plus)?[- ]?(?:bed(?:room)?(?:s|ed)?|flights?|floors?)|(?:first|second|third|ground)[- ]floor|street level|(?:no|without)(?: any)? (?:stairs|steps)|${AREA}))`;
const NO_WISH = "\\b(?:if|than|(?:near|close to|next to|by) (?:\\w+ )?(?:schools?|shops?|work|stations?|park|hospital|bus(?:es)?|sea|beach|family|parents)|looks?|list|copy|picture|photos?|view|(?:this|that|the) (?:ring|one|swap)|out of|built|installed|fixed|repaired)\\b";
const SMALL = "(?:(?:also|still|please|maybe|even|just|possibly|perhaps) )*";
const COULD_WE = `(?:can|could|may|might) (?:i|we) ${SMALL}`;
/** How a wish begins that has the shape of a question, and the same wish as a statement. */
const WISHED = [
  [`(?:${COULD_WE}(?:have|get|find|add|ask for|go for)|(?:can|could|will|would) you (?:please )?(?:find|get) (?:me|us)|(?:is it|would it be) (?:at all )?possible (?:for (?:me|us) )?to (?:also )?(?:have|get|find)|(?:(?:is there|have (?:i|we)(?: got)?|do (?:i|we) have) )?(?:any|a) (?:chance|hope) (?:of|for)(?: (?:getting|having|finding))?)\\s+(?=[^.;!?]*${ON_A_CARD}\\b)`, "I want "],
  [`(?:${COULD_WE}|(?:is it|would it be) (?:at all )?possible (?:for (?:me|us) )?to (?:also )?)(?:move (?:in)?to|go (?:in)?to|live (?:in|on|at)|stay (?:in|on|at)|look (?:in|on|at)|try|include|take)\\s+(?=${AREA}\\b)`, "I want to live in "],
  [`${COULD_WE}(?:(?:go(?: up)?|stretch|pay)(?: up)?(?: to)?\\s+(?=£ ?\\d{3,4}\\b)|(?:go|stretch)(?: up)? to\\s+(?=[3-9]\\d\\d(?: (?:a|per|each) month| pcm)?\\W*$))`, "I could pay up to £"],
].map(([begins, says]) => [new RegExp(`^\\W*${LEAD}${begins}(?![^.;!?]*${NO_WISH})`, "i"), says]);
/** What somebody wishes for in the shape of a question, as a statement: "I want a garden" for "Can we have a garden?" and for "Any chance of a garden?", or "". */
export function askedFor(text) {
  for (const [begins, says] of WISHED) {
    const hit = begins.exec(text);
    if (!hit || sentences(text).length > 1) continue;
    // "Could we live in Northgate?" asks for one more area. "Could we live in Northgate instead?" does not.
    const more = /\balso\b/i.test(hit[0]) || (/live in $/.test(says) && !/\b(?:instead|only|just|as well|too)\b/i.test(text));
    return `${says}${text.slice(hit[0].length).replace(/[\s?!.]+$/, "")}${more ? " as well" : ""}`.replace("£ £", "£").replace("££", "£");
  }
  return "";
}

/** "Why not, go ahead" and "sure, why not" agree. */
const WHY_NOT = /\bwhy not\b(?=\s*[,.!;]|\s+then\b|\s*$)/i;
const asks = (sentence) => isQuestion(sentence.replace(WHY_NOT, "")) && !ORDERS.test(sentence) && !askedFor(sentence);

/** "What about the Hill? Put it in as well." */
const PUT_IT_IN = /\b(?:add|put|include|count|save|note) (?:it|that|them|this)\b/i;

const ABOUT_IT = new RegExp(`^(.*?\\w.*?)\\s*(?:[,;:]|\\s[-–—]\\s)\\s*(?:(?:and|but|so) )?${AUXILIARY} (?:that|this|it|they|those)\\b`, "i");
/** "Ground floor would be best, and can we move in March?" */
const THEN_ASKS = new RegExp(`^(.*?\\w.*?)(?:\\s*[,;]|\\s+[-–—])?\\s+(?:and|but|also|plus) (?:(?:also|then) )?${AUXILIARY} ${SUBJECT}\\b`, "i");
/** What makes a wish or a fact of the first half. */
const A_WISH = /\b(?:i|we)(?:['’](?:d|m|re|ve)| would| need| want| have| are| am| pay| live| can| could| prefer)\b|\b(?:my|our) \w+ (?:is|are|has|have)\b|\bwould be (?:\w+ )?(?:best|better|good|great|ideal|nice|lovely|perfect|easier|fine|helpful)\b/i;
/** Somebody of whom a sentence tells something. */
const TELLS_OF = /\b(?:i|we|my|our|it|its|there|he|she|they)\b/i;
/**
 * "I have a dog, would that be a problem?" and "It's a studio, does that count?" tell something
 * first, and then ask about it. "March or April, is that realistic?" does not, but "One bedroom,
 * is that enough?" does when it `answers` the page's own question.
 */
export function tellsFirst(sentence, words, answers = false) {
  return [[ABOUT_IT, TELLS_OF], [THEN_ASKS, A_WISH]].some(([halves, tells]) => {
    const [, first = ""] = halves.exec(sentence) ?? [];
    return first.includes(words) && first !== "" && (answers || tells.test(first)) && !isQuestion(first) && !/^\W*(?:(?:and|but|so) )?(?:if|suppose|say|with|for)\b/i.test(first);
  });
}

const ASKS_FOR = /^(.*?\w.*?)(?:\s*[,;]|\s+[-–—])?\s+(?:and|plus|also) (?:(?:also|then|please) )?(?:can|could|may) (?:i|we) (?:(?:also|then|please|maybe) )?(?:have|get|move|keep|bring|go|live|swap|pay)\b/i;
/** True when somebody wishes for one thing and asks for another in the same breath: "We need three bedrooms, and can we move in March?" */
const wishesOn = (sentence) => { const [, first = ""] = ASKS_FOR.exec(sentence) ?? []; return first !== "" && A_WISH.test(first) && !isQuestion(first); };

/** True when these words of an English text only stand in something that it asks or imagines: "Suppose it puts me on a fourth floor?" */
export function onlyAsked(text, words) {
  if (PUT_IT_IN.test(text)) return false;
  const inside = sentences(text).filter((one) => one.includes(evenly(words)));
  return inside.length > 0 && !inside.some((one) => wishesOn(one) || tellsFirst(one, evenly(words))) && inside.every((one) => asks(one) || /^\W*(?:suppose|supposing|imagine|hypothetically|what if)\b/i.test(one));
}

/** True when only a question mark makes a question of these words: "It's a bedsit, so zero??" */
export const onlyDoubts = (text, words) => !onlyAsked(text.replace(/\?/g, "."), words) || sentences(text).some((one) => tellsFirst(one, evenly(words), true));

/** True when a text ends in a question mark, and nothing else in it asks: "Two, I think?" */
export const onlyTheMark = (text) => /\?\W*$/.test(text) && !asksSomething(text.replace(/\?/g, " "));

/** True when an English text asks something, with or without a question mark. "Can you change my rent to £500?" asks for nothing but to be written down. */
export const asksSomething = (text) => sentences(text).some(asks);

const NICE = "(?:nice|great|good|cool|lovely|brilliant|perfect|amazing|fantastic|awesome|impressive|interesting|clever|neat|fab|fabulous|wonderful|excellent|super|sweet|smart|beautiful|fun)";
/** What somebody says of the page or of an offer before they ask something. */
const PRAISE = new RegExp(`^\\W*(?:(?:ok|okay|oh|wow|well|hm+|ah|aw|yeah|haha|lol)\\W+)*(?:${[
  "wow", "(?:many )?thanks(?: a lot| so much)?", "thank you(?: (?:so|very) much)?", "cheers", "(?:i|we) (?:really |do |just )?(?:like|love) (?:it|this|that|the idea)(?: (?:a lot|so much))?", "love (?:it|this|that|the idea)",
  `(?:(?:that|this|it)(?:['’]?s| is) )?(?:(?:an?|very|really|so|pretty|quite|absolutely|just) )*${NICE}(?: (?:one|idea|stuff|work|job|page|site|project|concept|thing))?`,
  // "Sounds good, when would we move?" says yes. "Sounds good, but …" does not.
  `(?:(?:that|this|it) )?(?:looks|sounds|seems|feels) (?:(?:very|really|so|pretty|quite) )*${NICE}(?=\\W+but\\b)`,
].join("|")})(?: (?:so far|though|already|mate))?(?:\\s*[,.!;:–—-]+\\s*(?:(?:but|and|so) )?| (?:but|and|so) )\\s*`, "i");

/** "It's free?" and "I can still say no?" are questions in the shape of statements. "It's two bedrooms?" may be an answer. */
const SAID_AS_ONE = /^\W*(?:(?:so|and|but|ok(?:ay)?|oh|wait|then|right)\W+)*(?:(it|this|that)(?:['’]?s| is)|(you)(?:['’]?re| are)|(i|we|you|they|it) (can|could|will|would|should)) (.{2,50}?)\?+\W*$/i;
const OF_A_HOME = /\d|£|\b(?:one|two|three|four|five|six|bed\w*|studio|floors?|flights?|stairs|steps|lift|rent|pets?|cats?|dogs?|gardens?|balcony|flat|house|harbour|canalside|ropewalks|millrace|northgate|hill)\b/i;

/**
 * The bare question in a short message. "Nice, how does it work?" asks "how does it work?", and
 * "so it's free?" asks "is it free?". Every other text stays as it is.
 */
export function asAsked(text) {
  const rest = text.replace(PRAISE, "");
  const asked = rest !== text && (asksSomething(rest) || askedFor(rest)) ? rest : text;
  const [, it, you, who, verb, what] = (!OF_A_HOME.test(asked) && SAID_AS_ONE.exec(asked)) || [];
  return what ? `${it ? `is ${it}` : you ? "are you" : `${verb} ${who}`} ${what}?` : asked;
}

/** Where a second question begins: "Is this real and who sees my rent?" */
const ANOTHER = `(?=(?:how|whats?|what's|why|whos?|who's|whose|which|where|when|${AUXILIARY} ${SUBJECT})\\b)`;
const JOINT = new RegExp(`(?:\\s*[,;:]|\\s+[-–—])?\\s+(?:and|but|also|plus|then|so)\\s+(?:(?:also|then|if so,?)\\s+)?${ANOTHER}|,?\\s+(?=or\\s+${AUXILIARY} ${SUBJECT}\\b)|(?:\\s*[,;:]|\\s+[-–—])\\s+${ANOTHER}`, "gi");
/** "Is that ok?" and "you know?" want no answer of their own. */
const TAG = /^\W*(?:(?:and|so|but|or) )?(?:(?:is|was|would|does|isn't|wasn't|won't) (?:that|this|it) (?:be )?(?:ok(?:ay)?|right|fine|alright|all right|enough|correct|good|clear|count|matter|help|do)|right|ok(?:ay)?|yes|no|you know|know what i mean|isn't it|innit|eh|huh|really|(?:what|anything) else|does that (?:help|make sense|count|work)|if that (?:makes sense|helps)|(?:can|could|will|would) you(?: do that)?)\W*$/i;
const isWorthIt = (question) => !TAG.test(question) && question.split(/\s+/).length > 1;
/** "Which parts were AI and which were scripted?" is one question. */
const WHICH = /^\W*which\b/i;
/** And so is "How many were written by AI and how many by people?", because the second half has no verb. */
const LEANS = /^\W*how (?:many|much|long|often|far) (?:by|for|from|of|in|on|with|to|at)\b/i;

/** One sentence, cut where both halves ask. */
const cutUp = (sentence) => {
  const parts = [];
  let from = 0;
  for (const { index, 0: { length } } of sentence.matchAll(JOINT)) {
    const [left, right] = [sentence.slice(from, index), sentence.slice(index + length)];
    if (!/\s/.test(left.trim()) || !asks(left) || !asks(right) || (WHICH.test(left) && WHICH.test(right)) || (LEANS.test(right) && /\bhow\b/i.test(left))) continue;
    parts.push(left);
    from = index + length;
  }
  return [...parts, sentence.slice(from)].map((one) => one.trim());
};

/** The questions in an English text, one by one. "Where does it go? A server, or this tab?" is one, because the second sentence only goes on. */
export const questionsIn = (text) => sentences(text).filter(asks).reduce((all, sentence) => {
  if (all.length && !beginsAsking(sentence)) all.push(`${all.pop()} ${sentence}`);
  else all.push(...cutUp(sentence));
  return all;
}, []).filter(isWorthIt);

/** "Is it free, or do I have to pay?" gets one answer to both halves, unless there is one for each. */
export const OR = /^\W*or\s+/i;

/** What the page's next line answers by itself, once some facts are filed: "Does that still work?", "Is there another one then?" */
const OF_THE_FACTS = /\b(?:is|are|will|would) there (?:(?:still|now|then) )?(?:an?|any|another|some|more|other|something|anything)\b|\b(?:does|do|did|will|would|is|can|could) (?:that|this|it|those|they)\b.*\b(?:still|change[sd]?|work|help|open|fit|affect|enough|better|possible|count|any (?:good|use)|(?:a|any) (?:problem|difference|match))\b|\bwhat (?:have you got|(?:do|can|could) (?:i|we) (?:get|have)|comes up|is (?:there|left))\b/i;
/** True when a question beside some facts waits for an answer of its own. */
export const isLeftOpen = (question) => { if (OR.test(question)) return false; const said = inOurWords(question); return beginsAsking(said) && !asksWhatNext(said) && !OF_THE_FACTS.test(said); };

/** The questions beside some facts, whose words are `quotes`: "It's a one bed, does that count for much?" */
export const questionsBeside = (text, quotes) => {
  const isFree = (part) => !quotes.some((quote) => quote && part.includes(evenly(quote)));
  return sentences(text).flatMap((one) => (isFree(one) ? questionsIn(one) : one.split(/[,;:]\s+|\s+[-–—]\s+|\s+(?:and|but|so) (?=(?:how|what|why|who|where|when|is|are|can|could|does?|will|would)\b)/i).filter((part) => isFree(part) && asks(part) && isWorthIt(part.trim())).map((part) => part.trim())));
};

/** "What happens now?", "What are we waiting for?" */
const NEXT = /^\W*(?:(?:ok(?:ay)?|and|so|right|well|yes|sure|fine|good|great)\W+)*(?:then|after that|afterwards)(?: what)?\W*$|^\W*(?:(?:ok(?:ay)?|and|so|hi|hello|well)\W+)*(?:is there )?any (?:news|updates?|progress)(?: (?:yet|so far|today|now|for (?:me|us)))*\W*$|^\W*(?:ok(?:ay)?\W+)?(?:so|and|well|what else|next)\W*$|^\W*(?:(?:ok(?:ay)?|and|so|right|well|yes|then)\W+)*now(?: then)?,? what (?:do|should|must|shall|can) (?:i|we)(?: (?:have|need) to)? do\W*$|\bwhat(?:'s| is| happens| comes| do (?:i|we|you)(?: have to| need to)?(?: do)?| (?:should|can|must|shall) (?:i|we) do| (?:am i|are we) (?:supposed|meant|expected) to do)?(?: \w+)? (?:now|next)\b\W*$|\bwhat are (?:we|you) (?:\w+ )?waiting for\b|\bwhat(?:'s| is) (?:the (?:hold-?up|next step)|happening)\b/i;
export const asksWhatNext = (text) => NEXT.test(inOurWords(text)) && !/\b(?:different|changed|new)\b/i.test(text);

const IF = /\b(?:if|suppose|supposing|hypothetically|imagine|let's say|were i to|were we to)\b|(?<!\b(?:not|to|rather|i|we|you|they|he|she|would|could|can|don't|didn't|does|do|did|will|cards?|notes?|lists?|that|this|it) )\bsay(?= (?:i|we|my|our|the|it|that|some(?:one|body)|they|he|she)\b)/i;
/** What somebody would take, pay or do without. */
const GIVES = /\b(?:i|we|me and [^,.?]{1,30})\b.{0,50}\b(?:tak(?:e|en)|took|accept(?:ed)?|managed?|climb(?:ed)?|pay|paid|stretch(?:ed)?|scrap(?:e|ed) together|f(?:i|ou)nd|go|went|squeezed?|wait(?:ed)?|h[au]ng on|h[eo]ld on|moved?|look(?:ed)?|try|tried|consider(?:ed)?|included?|add(?:ed)?|drop(?:ped)?|g[ai]ve|(?:do|did|live|lived|go|went) without|(?:live|lived|put) (?:up )?with|settled? for|make do with|made do with|replaced?|swapped?|extend(?:ed)?|say|said|agreed?|could|budged?|bent|widen(?:ed)?|open(?:ed)? up|willing|happy|ok|okay|fine)\b|\bon the table\b|\binstead of\b/i;
/** What they hope for. */
const GAINS = /\b(?:help|open|opens|opened|change|difference|more|better|odds|chances?|anywhere|luck|improve|increase|candidates?|possibilit(?:y|ies)|suit|(?:come|turn|show) up|get (?:me|us)|easier|sooner|quicker|faster|match(?:es)?|options|choice|any good|worth (?:it|my while)|rings?)\b/i;
/** "What if I say no?" is about a yes, and not about a wish. Knees can say no too. */
const A_YES = /\b(?:i|we|you|he|she|they|people|(?:some|any|every)(?:one|body)|landlords?|councils?|households?|famil(?:y|ies)|tenants?|person|one|to) (?:\w+ )?(?:say|says|said|saying) (?:yes|no)\b(?! to (?:one|two|three|another|more|fewer|less|an? (?:extra|higher|smaller|bigger|later|earlier))\b)|\b(?:press|sign|refuse|decline|pull out|back out|change my mind|cancel)/i;
/** "What could I give up?", "Am I too fussy?" */
const WHAT_TO_GIVE = new RegExp([
  "\\bwhat (?:would|could|can|might|should|do) (?:i|we) (?:(?:have|need) to )?(?:give up|give way on|bend on|budge on|drop|compromise on|do without|let go|offer|relax|change to)\\b",
  "\\bwhat (?:would|could|might|will|can) (?:help|make (?:it|things|this) (?:easier|work|move|possible)|open (?:a|more|another|something)|improve)\\b", "\\bwhat if (?:i|we) (?:gave|give|took|take|accepted?|could|paid|pay|went|managed|waited|moved|dropped|did without)\\b",
  "\\bwhat if (?:i|we) (?:also |even |just )?(?:look(?:ed)?|search(?:ed)?|tr(?:y|ied)|consider(?:ed)?|add(?:ed)?|includ(?:e|ed)|widen(?:ed)?|extend(?:ed)?|open(?:ed)? up)\\b.*(?:\\b(?:areas?|elsewhere|(?:some|any)where else|more|other|another|further|wider)\\b|\\b(?:in|at|on|around) (?:the )?(?:harbour|ropewalks|canalside|millrace|northgate|hill|saint|st)\\b)",
  "\\b(?:am i|are we|i'm|we're)(?: just| being| simply)* (?:too|that|so) (?:fussy|picky|choosy|demanding|particular|greedy)\\b", "\\b(?:which|what) (?:one )?of (?:my|our) (?:demands|wishes|wants|needs|conditions|requirements)\\b",
  "\\b(?:small|little|slight|tiny) change\\b.*\\b(?:open|help|ring|difference)", "\\b(?:loosen|relax|soften|lower|widen)(?:s|ed|ing)?\\b.*\\b(?:wish(?:es)?|demands?|conditions?|requirements?|criteria)\\b", "\\bgave a little\\b", "\\bwould (?:that|this|it) (?:change|improve|raise|better) (?:the|my|our) (?:odds|chances?)\\b", "\\b(?:bend|give(?! (?:me|us|you|it|him|her|them)\\b)|compromise|budge|flexible)\\b[^.;]*\\b(?:what|which|where|how)\\b",
  "\\b(?:what|how)\\b.*\\b(?:i|we)\\b.*\\b(?:increase|improve|raise|better) (?:my|our|the) (?:chances?|odds)\\b",
].join("|"), "i");
/** "Would taking a home without a lift help?", and not "How does a ring work?" */
const BY_GIVING = /^\W*(?:(?!(?:how|what|why|who|when|where|which)\b)\w+ )?(?:would|will|could|does|might) (?!an? (?:[\w-]+ ){0,3}(?:ring|swap|landlord|council|model|agent|page|site|desk|household|tenant|yes|no)\b)(?:allowing|accepting|taking|giving|going|doing|living|paying|dropping|adding|including|waiting|moving|agreeing|having|being|a |fewer|less|more|one|two|three|four|another|any (?:area|floor))\b(?!.*\bcosts?\b)/i;

/** True when an English sentence only asks what a wish less, or a higher limit, would bring: "Would it help if I took one more flight?" */
const isWhatIf = (text) => !A_YES.test(text) && (WHAT_TO_GIVE.test(text) || ((BY_GIVING.test(text) || (IF.test(text) && GIVES.test(text))) && GAINS.test(text)));
export const asksWhatIf = (text) => { const said = inOurWords(text); return (asksSomething(said) || /\bwhat if\b/i.test(said)) && isWhatIf(said); };
