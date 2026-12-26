// Does somebody ask something, although no question mark says so? And do they only ask what would
// be if they accepted more? For English messages. The patterns for other languages know less.

import { evenly, inOurWords } from "../lib/spelling.js";

const AUXILIARY = "(?:is|are|am|was|were|can|could|do|does|did|will|would|should|must|may|might|has|have|(?:is|are|was|were|ca|could|do|does|did|wo|would|should|has|have)n'?t)";
const SUBJECT = "(?:i|we|you|he|she|it|they|this|that|these|those|there|the|a|an|my|our|your|his|her|their|(?:any|some|every)(?:body|one|thing| of)|any|no(?:body| one)|people|tenants?|landlords?|councils?|neighbours?|swaps?|swapping|rings?|agents?|pets?|housing|[a-z]{2} ?-?\\d\\d|maya|walter|noor|tomasz|duartes?)";
/** "Does Priya know about the stairs": what somebody else does is nothing that people tell without a name in front. */
const OF_SOMEBODY = "(?:does|did) [a-z]+ (?:know|have|want|need|get|pay|like|mind|agree|live|see|say|still|really|ever)";
/** Small words with which people begin. */
const LEAD = "(?:(?:so|and|but|or|ok|okay|right|well|now|then|sorry|hi|hiya|hello|hey|please|also|anyway|actually|just|oh|honestly|love|mate|dear|excuse me|(?:quick|one|silly|serious) question|out of interest|by law|in law|legally|dev here|go on)\\W+){0,4}";
const ASKS = "(?:how(?! (?:lovely|nice|kind|sweet|annoying|wonderful|exciting|great|good|cool|clever|sad|funny|awful|thoughtful|weird)\\b(?! " + AUXILIARY + "\\b))|what(?! (?:i|we|matters|a|an)\\b)|whats|hows|why|whos?(?!\\]| ?:)|whose|which|(?:when|where)(?! (?:i|we|he|she|they|it|you)\\b)(?=(?:'s| [a-z]*? ?" + AUXILIARY + ")\\b)|wheres)";
/** How a sentence begins that asks something, and how a part behind a comma does. There "who" and "which" may tell more about somebody. */
const [SENTENCE, PART] = [
  `^\\W*${LEAD}(?:(?:by|on|in|from|until|at|for|to|of|with|under|since) )?(?:${ASKS}\\b|${AUXILIARY} ${SUBJECT}\\b|${OF_SOMEBODY}\\b|any(?:one|body|thing)? (?:chance|news|idea|luck|joy|more|other|else|\\w+ (?:beds?|homes?|flats?)|homes?|rings?|answers?)\\b)`,
  `^\\W*(?:(?:and|but|so|then) )?(?:how (?:much|many|long|far|big|do|does|did|can|could|would|will|is|are|come)|what(?:'s| is| are| does| do| did| happens?| would| could| can| was| will)|why|${AUXILIARY} ${SUBJECT})\\b`,
].map((pattern) => new RegExp(pattern, "i"));
/** "If I took one more flight would that open anything": the question stands behind the "if", without a comma. */
const AFTER_IF = new RegExp(`\\b(?:if|suppose|say)\\b.*\\b(?:would|could|will|can|does|do|is|are) (?:it|that|this|there|i|we|my|any\\w*|some\\w*|more)\\b`, "i");
/** "I don't understand how it works", "I'm wondering about the notes": nobody says that who does not want to know. */
const WONDERS = /\b(?:i|we)(?:'m| am|'re| are|'d| would|'ve| have)? ?(?:(?:still|just|also|really|was|always) )?(?:(?:don't|do not|can't|cannot|didn't|never) (?:quite |really )?(?:understand|see|get|follow|know|work out|figure out)|(?:like|love|want|need|keen|curious) to (?:know|understand|see|hear|learn)|wonder(?:ed|ing)?|curious|asking myself|not (?:sure|clear))\b(?=[^.;]*\b(?:how|why|what|which|who|whose|whether|if|when|about)\b)/i;
/** Words that want to hear something: "tell me about it". */
const TELL = new RegExp(`^\\W*${LEAD}(?:(?:can|could|would|will) you )?(?:tell (?:me|us)|show (?:me|us)|explain|describe|talk (?:me|us) through|walk (?:me|us) through|read (?:me|us|(?:my|the) card|it|that|out)|remind (?:me|us)|give (?:me|us) (?:an? (?:idea|overview|summary|rundown)|the (?:details|gist)))\\b`, "i");
/** "Can you put me down for three?" tells something in the shape of a question, and so do "Show me two-bedroom homes" and "Put the Harbour down as well, would you?" */
export const ORDERS = /^\W*(?:(?:and|so|ok|okay|please|then|now|also|just|right|yes|no|oh)\W+){0,3}(?:put (?!simply|bluntly|another way|differently|it (?:simply|bluntly|another way|differently))|add |include |count |(?:make|change|take|write|set) (?:it|that|them|my|our|the|me|us|@)|(?:drop|remove|delete|scrap|cross|strike) )|\b(?:show|find|get) (?:me|us) (?:(?:an?|some|all|any|the) )?(?:homes?|flats?|houses?|places?|somewhere|something|anything|\d|one|two|three|four)\b(?!-\d)|\b(?:can|could|would|will) you (?:(?:please|just|also|kindly) )*(?:change|put|make|alter|amend|note|add|take|remove|delete|drop|scrap|correct|update|set|write|save|switch|swap (?:it|that|my|the)|lower|raise|knock on|ask|read the notes?)\b/i;

/** A question mark in any script. The Greek one looks like a semicolon. */
const MARK = "(?:[?？؟፧՞\\u037e]|(?<=\\p{Script=Greek}[^\\n]*);)";
const LAST_MARK = new RegExp(`${MARK}[\\s\\p{P}]*$`, "u");
/** True when a text in any language ends with a question. */
export const endsAsking = (text) => LAST_MARK.test(text);

export const sentences = (text) => evenly(text).split(/(?<=[.!?;\n])\s*/).filter((one) => /\p{L}/u.test(one));

/** "Great, do it now please" and "have a look at them" begin like a question, and ask nothing. */
const DO_IT = /^\W*(?:(?:and|so|then|please|just|ok|okay|now|right|yes|do|go on)\W+)*have (?:a|another) (?:\w+ )?(?:look|go|read|peek|try|think|guess|chat|word|day|evening|weekend|christmas|one)\b|^\W*(?:(?:and|so|then|please|just|ok|okay|now|right|yes|let's|go on)\W+)*do (?:it|that|this|so)(?: (?:now|please|then|for (?:me|us)|right away|at once|already|too|as well))*\W*$/i;

/** True when one sentence asks something. */
const isQuestion = (sentence) => /\?\W*$/.test(sentence) || (!DO_IT.test(sentence) && [SENTENCE, TELL, AFTER_IF, WONDERS].some((one) => one.test(sentence))) || sentence.split(/[,:]| - | – /).slice(1).some((part) => PART.test(part) && !DO_IT.test(part));

/** "Why not, go ahead" and "sure, why not" agree. */
const WHY_NOT = /\bwhy not\b(?=\s*[,.!;]|\s+then\b|\s*$)/i;
const asks = (sentence) => isQuestion(sentence.replace(WHY_NOT, "")) && !ORDERS.test(sentence);

/** "What about the Hill? Put it in as well." */
const PUT_IT_IN = /\b(?:add|put|include|count|save|note) (?:it|that|them|this)\b/i;

/** True when these words of an English text only stand in something that it asks or imagines: "Suppose it puts me on a fourth floor?" */
export function onlyAsked(text, words) {
  if (PUT_IT_IN.test(text)) return false;
  const inside = sentences(text).filter((one) => one.includes(evenly(words)));
  return inside.length > 0 && inside.every((one) => asks(one) || /^\W*(?:suppose|supposing|imagine|hypothetically|what if)\b/i.test(one));
}

/** True when only a question mark makes a question of these words: "It's a bedsit, so zero??" */
export const onlyDoubts = (text, words) => !onlyAsked(text.replace(/\?/g, "."), words);

/** True when a text ends in a question mark, and nothing else in it asks: "Two, I think?" */
export const onlyTheMark = (text) => /\?\W*$/.test(text) && !asksSomething(text.replace(/\?/g, " "));

/** True when an English text asks something, with or without a question mark. "Can you change my rent to £500?" asks for nothing but to be written down. */
export const asksSomething = (text) => sentences(text).some(asks);

/** "What happens now?", "What are we waiting for?" */
const NEXT = /^\W*(?:(?:ok(?:ay)?|and|so|right|well|yes|sure|fine|good|great)\W+)*(?:then|after that|afterwards)(?: what)?\W*$|\bwhat(?:'s| is| happens| comes| do (?:i|we|you)(?: have to| need to)?(?: do)?| (?:should|can|must|shall) (?:i|we) do| (?:am i|are we) (?:supposed|meant|expected) to do)?(?: \w+)? (?:now|next)\b\W*$|\bwhat are (?:we|you) (?:\w+ )?waiting for\b|\bwhat(?:'s| is) (?:the (?:hold-?up|next step)|happening)\b|\bnothing(?:'s| is)? (?:\w+ )?(?:moving|happening)\b|\bis (?:it|this|anything|the page) (?:stuck|frozen|still (?:working|there))\b/i;
export const asksWhatNext = (text) => NEXT.test(inOurWords(text));

const IF = /\b(?:if|suppose|supposing|say|hypothetically|imagine|let's say|were i to|were we to)\b/i;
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
  "\\b(?:am i|are we|i'm|we're)(?: just| being| simply)* (?:too|that|so) (?:fussy|picky|choosy|demanding|particular|greedy)\\b", "\\b(?:which|what) (?:one )?of (?:my|our) (?:demands|wishes|wants|needs|conditions|requirements)\\b",
  "\\b(?:small|little|slight|tiny) change\\b.*\\b(?:open|help|ring|difference)", "\\b(?:loosen|relax|soften|lower|widen)(?:s|ed|ing)?\\b.*\\b(?:wish(?:es)?|demands?|conditions?|requirements?|criteria)\\b", "\\bgave a little\\b", "\\b(?:bend|give(?! (?:me|us|you|it|him|her|them)\\b)|compromise|budge|flexible)\\b[^.;]*\\b(?:what|which|where|how)\\b",
  "\\b(?:what|how)\\b.*\\b(?:i|we)\\b.*\\b(?:increase|improve|raise|better) (?:my|our|the) (?:chances?|odds)\\b",
].join("|"), "i");
/** "Would taking a home without a lift help?", and not "How does a ring work?" */
const BY_GIVING = /^\W*(?:(?!(?:how|what|why|who|when|where|which)\b)\w+ )?(?:would|will|could|does|might) (?!an? (?:[\w-]+ ){0,3}(?:ring|swap|landlord|council|model|agent|page|site|desk|household|tenant|yes|no)\b)(?:allowing|accepting|taking|giving|going|doing|living|paying|dropping|adding|including|waiting|moving|agreeing|having|being|a |fewer|less|more|one|two|three|four|another|any (?:area|floor))\b(?!.*\bcosts?\b)/i;

/** True when an English sentence only asks what a wish less, or a higher limit, would bring: "Would it help if I took one more flight?" */
const isWhatIf = (text) => !A_YES.test(text) && (WHAT_TO_GIVE.test(text) || ((BY_GIVING.test(text) || (IF.test(text) && GIVES.test(text))) && GAINS.test(text)));
export const asksWhatIf = (text) => { const said = inOurWords(text); return (asksSomething(said) || /\bwhat if\b/i.test(said)) && isWhatIf(said); };
