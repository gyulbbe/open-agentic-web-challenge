// Does a message in plain English agree to the step that the page has just offered, or turn it
// down? "Go ahead and ask the landlords" says more than yes, but nothing else. A model sees that
// by itself. The demo voice looks at every word. A word too many costs nothing: before anything
// leaves the page, a sheet shows the exact words and asks once more.

import { mistyped } from "../lib/plain-english.js";
import { languageOf } from "../lib/language.js";
import { homeNumbersIn } from "../lib/swap-card.js";
import { evenly } from "../lib/spelling.js";
import { afterSigh, keepsQuiet, opening, plainAnswer } from "../lib/yes-no.js";
import { asksSomething, ORDERS, sentences } from "./asking.js";
import { OFFERED, tellsThem } from "./small-talk.js";
import { asPattern, calledBy } from "./table-talk.js";
import { onlyJudges } from "./worries.js";
import { VISITORS } from "./visitors.js";

const words = (text) => text.toLowerCase().replaceAll("’", "'").match(/[\p{L}']+|\d+/gu) ?? [];
/** One of these asks for the step. */
const DO = words("yes yeah yep yup yeh yea yess aye go do proceed continue start begin ask contact call get fetch put send read knock look try submit");
/** One of these is enough when nothing else is said. */
const GO = new Set([...DO, ...words("ya ok okay alright sure please great fine good perfect agreed agree let's definitely absolutely")]);
/** The words that may stand beside them. */
const ALONG = new Set([...GO, ...words("ahead on for it that so and then now they them everyone everybody all of the their those these this my landlord landlords list lists note notes other others ring rings door doors to me us i i'd i'm you we can could would should will love like want just right thanks thank that's sounds is with at both here fair enough well cool lovely brilliant mate her him she he already anyway instead exactly hm hmm um oh ah nice wonderful excellent fantastic awesome super finally off you're em quick quickly hurry up round")]);

/** What people say around a yes, as shorter words or as none. */
const POLITE = [
  [/\b(read (?:it|them|those|these|all|all of them)) (?:out loud|out|aloud|through|to me)\b/gi, "$1"], [/\bask away\b/gi, "ask"],
  [/\btry again\b|\b(?:(?:it['’]?s|that['’]?s|is|could be|might be) )?worth a (?:try|shot|go|look)\b/gi, "try"],
  [/\bhave a (?:look|read|go|peek)\b/gi, "look"],
  [/\b(?:whatever|what|as|however) you (?:think|like|want|see fit|prefer)(?:(?: is|['’]s)? (?:best|right|good|fit))?\b|\byou (?:choose|decide|know best)\b|\b(?:it['’]?s )?(?:up to you|your (?:call|choice))\b/gi, "go"],
  [/\bwhat (?:they|it|he|she) (?:says?|said|wrote)\b|\bhow (?:lovely|nice|wonderful|kind|sweet|exciting|great|good|cool|clever)\b|\b(?:very|so) much\b|\ba lot\b|\bwith pleasure\b|\bas soon as (?:possible|you can)\b|\basap\b|\bon second thoughts?\b|\bafter all\b/gi, ""],
  [/\bif (?:it|that) (?:helps|works)\b|\bif you (?:like|want(?: to)?|think so|must|can|could|would|please|don['’]?t mind|wouldn['’]?t mind)\b|\bif (?:possible|necessary|needed)\b|\bi (?:suppose|guess|think|reckon|hope)(?: so)?\b|\b(?:lol|omg|x+d|ha(?:ha)+|he(?:he)+|btw|bro|dude)\b/gi, ""],
  [/\b(?:pls|plz)\b/gi, "please"], [/\b(?:right|straight) away\b/gi, "now"],
  [/,? *\b(?:before|while) (?:it['’]?s|they['’]?re|(?:it|they) (?:is|are)|(?:some|any)(?:one|body)(?: else)?) [^.,;!?]+/gi, ""],
];

/** True when `typed` is the word `meant` with one letter wrong, missing or too many, or with two that changed places. */
const slipped = (typed, meant) => typed.length > 4 && meant.length > 4 && mistyped(typed, meant);

/** True when a text holds one of the words `needed`, and beside it only such as go along with a yes. */
function onlyYes(text, needed = GO) {
  const said = words(text).map((one) => (ALONG.has(one) ? one : [...ALONG].find((meant) => slipped(one, meant)) ?? one));
  return said.some((one) => needed.has(one)) && said.every((one) => ALONG.has(one));
}

/** Somebody whom the visitor calls by a name, or by "them", where the page's question is about their home or goes to everybody. */
export const askedByName = (text, question) => Object.values(VISITORS).reduce((said, { name, home }) => (question.includes(home) || /\bto everyone\?/.test(question) ? said.replace(new RegExp(`\\b(?:the )?${name.replace(/^The |s$/g, "")}s?\\b`, "gi"), "them") : said), text);
/** The same for the landlord to whom the page's question goes: "Ask the trust" and "ask St Brigid's" are a yes. */
const itsLandlord = (text, landlord) => (landlord ? text.replace(/\bst\.? (?=brigid)/i, "Saint ").replace(new RegExp(`\\b(?:the |my |their |her |his )?(?:${asPattern(calledBy(landlord))}(?: \\w+$)?|trust|council|co-?op|union|landlord)(?!\\p{L})`, "giu"), "them") : text);

/** Words that take a yes back, or put something in front of it. */
const TURNS = /\b(?:but|except|unless|if|first|instead|only|without|until|till|before|after|when|another|cancel|stop|wait|later|not|never|no|nobody|\w+n['’]t|(?:do|ca|wo|did)nt)\b|\d/i;

/** The end of what somebody says, or a comma in it. */
const STOPS = "(?= *(?:[.,!;:)]|$))";
const WITH_IT = "(?! with (?!(?:it|this|that|(?:the|your) (?:ring|plan|move|swap|idea|question))\\b)| that \\w)";
/** Whole ways to agree, which no single word gives away. */
const AGREED = new RegExp([
  "\\b(?:may|might) as well\\b", "\\bcount (?:me|us) in\\b", `\\b(?:i['’]?m|we['’]?re|i am|we are) (?:all |totally |definitely )?(?:in|up for (?:it|this|that)|game|on board|happy with (?:it|that|this))${STOPS}`, "\\b(?:works?|good|fine|ok|okay) (?:for|by|with) (?:me|us)\\b", `\\bsuits (?:me|us)${STOPS}`,
  `\\b(?:i|we) (?:hereby |fully |gladly |happily )?(?:agree|accept|approve|consent)\\b${WITH_IT}`, "\\byou (?:have|['’]ve got) (?:my|our) (?:permission|blessing|go[- ]ahead|consent|ok|okay|approval)\\b", "\\bpermission granted\\b", "\\byou have the green light\\b", `\\byou may(?:${STOPS}| (?:ask|go|proceed|do|send|put|read|knock|start|hand|submit|continue|begin|now)\\b)`,
  "\\bgo (?:ahead|on)\\b", "\\bbe my guest\\b", "\\bby all means\\b", "\\bfeel free\\b", "\\bgo for it\\b", "\\boff you go\\b", "\\bthumbs up\\b", "\\bgood to go\\b", "\\bready when you are\\b", `(?:^|[.,;!] *)(?:(?:ok|okay|right|fine|it['’]?s an?|that['’]?s an?) )*deal${STOPS}`,
  "\\b(?:asking|trying|it) (?:costs|hurts) (?:nothing|nobody|no ?one)\\b", "\\bnothing to lose\\b", "\\bno harm (?:in|done|trying|asking)\\b", "\\b(?:can['’]?t|cannot|won['’]?t|doesn['’]?t|wouldn['’]?t) hurt\\b", "\\bworth a (?:try|shot|go)\\b", `\\bdon['’]?t mind${STOPS}`,
  "\\b(?:i|we)(?:['’]d| should| would) be (?:very |most |so )?(?:glad|happy|grateful|delighted|pleased|thankful) if you (?:would|could|did|do)\\b", "\\bkindly (?:do|go|proceed|continue|start|ask|knock|read|send|put|submit|hand)\\b", "\\bplease (?:do|proceed|continue|go (?:on|ahead)|submit|start|begin)\\b",
  `\\b(?:do|try|send|submit) it(?:${STOPS}| (?:now|then|please|off|in|right|straight|already|today|quick\\w*|before|b4|while|asap|and)\\b)`, "\\b(?:let['’]?s|lets) (?:do|try|go for|have) (?:it|this|that)\\b",
].join("|"), "i");
/** A "not" that takes nothing back: "it can't hurt", "translate any that aren't in English", "when you're ready". */
const HARMLESS = /\bnothing to lose\b|\bnot (?:fussy|picky|fussed|bothered|shy|in a (?:hurry|rush))\b|\bnot even\b|\bhope (?:nobody|no ?one|none|(?:he|she|they|it) (?:does|do|wo)n['’]?t)\b|\b(?:when|once|after|as soon as) you(?:['’]ve| have) (?:finished|done|read|asked|got|heard)\b|\b(?:costs|hurts) (?:nothing|nobody|no ?one)\b|\bno (?:harm|problem|worries)\b|\b(?:some|any|every)(?:one|body) else\b|\b(?:can['’]?t|cannot|won['’]?t|doesn['’]?t|wouldn['’]?t) hurt\b|\bdon['’]?t mind\b|\b(?:that|which|who)(?:['’]re| are|['’]s| is| was| were)(?:n['’]?t| not)\b|\bwhen(?:ever)? you(?:['’]re| are)(?: ready)?\b|\bif you (?:would|could|did|do|like|want|please|must|can|have to)\b|\bbefore (?:they|he|she|it|(?:some|any)(?:one|body)|another|the)\b/gi;
/** What makes such a yes wait for something, or takes it back: "do it, but not yet", "only if I can see it first". */
const NOT_SO_FAST = /\b(?:but|except|unless|only|first|once|instead|until|till|before|wait|later|tomorrow|next (?:week|month|year)|another (?:day|time)|cancel|stop|never ?mind|as long as|provided|after|when|if|no|not|never|nothing|nobody|none|hardly|cannot|another|other|different|else|(?:show|tell|give) (?:me|us)|explain)\b|\b(?:is|was|does|do|did|has|have|had|could|would|should|wo|ca|are|were)n['’]?t\b/i;

/** True when an English message agrees in so many words, such as "might as well" or "count me in". */
export function agreesAtLength(text) {
  const plain = evenly(text).replace(/\bwhy not\b/gi, "yes");
  return AGREED.test(plain) && !NOT_SO_FAST.test(plain.replace(HARMLESS, " ")) && !asksSomething(plain) && !plainAnswer(text);
}

/** "Hand it in" is a yes to nothing but the last step. */
const HANDS_IN = /\bhand (?:it|this|that|them|everything|the (?:ring|papers|lot)) (?:in|over)\b/gi;
/** A text in fewer words, with "them" for whoever the page's question is about. */
const inShort = (text, question) => POLITE.reduce((said, [polite, by]) => said.replace(polite, by), itsLandlord(askedByName(/\bhand the ring in\b/.test(question) ? text.replace(HANDS_IN, "submit it") : itsHomes(text, question), question), OFFERED.exec(question)?.[2]));
/** "Try SB-19", when the page's question is about that home. */
const itsHomes = (text, question) => homeNumbersIn(text).reduce((said, home) => (question.includes(home) ? said.replaceAll(home, "them") : said), text);

/** "OK, show me the gardens" and "right, what now" only begin with a nod. */
const A_NOD = /^\W*(?:(?:ok|okay|k|right|alright|all right|fine|great|good|cool|nice|lovely|perfect|brilliant|well|so|oh|ooh|ah|hm+|um+)\W*)+$/i;
/** What somebody asks for besides: "and could you let Noor know", "might I trouble you for a copy". */
const A_FAVOUR = /\b(?:(?:would|could|can|will) you (?!(?:\w+ )?(?:tell|explain)\b)|(?:might|may|could|can) i (?:trouble|bother) you)/i;
/** What puts something in front of a yes, or takes it back: "yes, but only if there is a lift". */
const WAITS = /\b(?:unless|until|till|instead|cancel|stop|wait|hold (?:on|off)|later|tomorrow|provided|as long as|only|first|never ?mind|except|apart from|other than|all but|leave out|skip|without|not|another (?:day|time)|next (?:week|month|year)|if|once|when|before|after(?! (?:all|that|you)\b)|(?:say|says|said) no|(?:don['’]?t|never) (?:ask|tell|send|give|share|mention|put|knock|read|hand|say|show|write|let|include))\b|\bbut (?:no\b|let me|i(?:['’]d)? (?:want|need|have to|must|would|don['’]?t))/i;

/** "Ask everybody but Walter" */
const ALL_BUT = /\b(?:every(?:one|body)|any(?:one|body)|all|them|four|three)(?: of them)?,? but (?!(?:please|be|tell|say|make|let|mention|do|keep|go|ask)\b)/i;

/** "But what does it cost?" and "tell me more" want to hear something before the yes counts. "And tell me who was slowest" does not. */
const HEARS_FIRST = /^\W*(?:(?:and|so|please|then|well)\W+)*(?:but|though|although|however|only|first|if|unless|once|before|after|when(?! (?:do|does|did|is|are|will|would|can|could|should|shall)\b)|until|provided|as long as|wait|stop|hold on|hang on)\b|^\W*(?:(?:so|please|then|well)\W+)*(?:(?:can|could|would|will) you )?(?:please )?(?:tell|show|explain|describe|give|read) (?:me|us|it|that|them)\b/i;
/** What may stand beside a yes and takes nothing back: a question, "but don't tell them my name", and "tell them we'd like the first of March". */
const besideIt = (one) => (asksSomething(one) && !HEARS_FIRST.test(one)) || keepsQuiet(one) || (tellsThem(one) && !WAITS.test(one.replace(HARMLESS, " ")));

/**
 * True when an English message begins with a yes and goes on without taking it back: "Sure, all four. And be polite to Harbour Row."
 * With `mayAsk` it may ask something besides: "Yes! What is the cat called?"
 */
export function agreesFirst(text, question, mayAsk = false) {
  const [first, rest] = opening(afterSigh(text));
  if (!rest || languageOf(text) !== "en" || ALL_BUT.test(text) || otherStep(text, question)) return false;
  if (A_NOD.test(first)) return agreesTo(rest, question) || (mayAsk && agreesFirst(rest, question, true));
  const agrees = plainAnswer(first) === "yes" || agreesAtLength(first) || onlyYes(inShort(first, question), new Set(DO));
  const others = sentences(rest).filter((one) => !mayAsk || !besideIt(one));
  return agrees && !WAITS.test(others.join(" ").replace(HARMLESS, " ")) && !others.some((one) => asksSomething(one) && !A_FAVOUR.test(one));
}

/**
 * What the visitor wants to know together with a yes: "How long do they have?" in "Yes please. How long do they have?",
 * part by part. "Is that a problem?" keeps the sentence before it, which says what they mean.
 */
export function askedWithYes(text, question) {
  if (!agreesFirst(text, question, true)) return [];
  const [first, rest] = opening(afterSigh(text));
  if (A_NOD.test(first)) return askedWithYes(rest, question);
  const all = sentences(rest);
  return all.flatMap((one, i) => (besideIt(one) ? [i > 0 && onlyJudges(one) && !besideIt(all[i - 1]) ? `${all[i - 1]} ${one}` : one] : []));
}

/** The parts of a message: "My rent is £430 by the way, go ahead". */
const PARTS = /[.!?;:]+\s+|,\s+|\s+[-–—]\s+/;
/** Words that ask for the step itself. A plain yes beside a fact may be about the fact: "Yes, we have a cat". */
const GOES_ON = /\b(?:go|knock|proceed|continue|start|begin|do it|ask|read|fetch|look|search|carry on)\b/i;
/** True when a message that tells something also says to go on with the step on offer: "We can only move from March. Then go." */
export function goesOnAfter(text, question) {
  const parts = languageOf(text) === "en" ? text.split(PARTS).filter((one) => /\p{L}/u.test(one)) : [];
  return parts.length > 1 && [parts[0], parts.at(-1)].some((one) => GOES_ON.test(one) && agreesTo(one, question));
}

/** Words that want something to be done. */
const WANTS = /\b(?:show|tell|give|explain|find|ask|put|change|make|try|instead|another|other|different|else)\b/i;
/** True when an English message begins with a no and only goes on with why: "Nope. I need to sit down with a calculator first." */
export function refusesFirst(text) {
  const [first, rest] = opening(text);
  return Boolean(rest) && plainAnswer(first) === "no" && !asksSomething(rest) && !ORDERS.test(rest) && !WANTS.test(rest) && plainAnswer(opening(rest)[0]) !== "yes";
}

/** "My landlord agreed" and "Walter is fine with it" tell of a yes of somebody else. */
const THEY_AGREE = /^\W*(?:(?:and|also|well|ok|okay|my|our|the)\W+)*(?:them|they|he|she|everyone|everybody|(?!(?:i|we|all|that|this|it)\b)\w+)(?:['’](?:s|re|ve))? (?:(?:is|are|has|have|had|was|were|all|already|just|also|even|would be) )*(?:agreed|agrees?|(?:said|says?) (?:yes|ok|okay)|(?<=\b(?:is|are|was|were|be|['’]s|['’]re)\b.*)(?:fine|ok|okay|good|happy|in|up|game|on board))\b(?: (?:with|to|on|for|about) (?:it|this|that|the (?:ring|swap|plan|move|idea)))?(?: (?:too|already|now|as well))?\W*$/i;

/** The page's steps, by the words in which people ask for them. */
const STEP_WORDS = {
  knock: /\bknock\b|\b(?:fetch|get|ask for) (?:me )?(?:all |the |their |new )*lists\b|\b(?:look|search) for (?:(?:a|my|the|new|other|more|another) )*rings?\b/i,
  read: /\bread\b[^.!?;]*\b(?:notes?|cards|adverts?|noticeboard)\b/i,
  put: /\b(?:put|propose)\b[^.!?;]*\bring\b|\b(?:put|propose) (?:it|this|that) to (?:them|every(?:one|body)|all)\b/i,
  hand: /\bhand(?:ing)? (?:it|this|that|them|everything|the (?:ring|papers|lot)) (?:in|over)\b|\b(?:submit|send) (?:it|this|that|the (?:ring|papers)) to (?:my|the|our) (?:landlord|council|trust|co-?op)\b/i,
};
/** The step that an English message orders while the page's last `question` offers another one, or "": "OK, read the notes" is no yes to a ring. */
export function otherStep(request, question) {
  const [offered, step] = OFFERED.exec(question) ?? [];
  if (!offered || asksSomething(request) || (/\b(?:not|never|no need to|without|instead of)\b|\b(?:don|won|can|didn)['’]?t\b/i.test(request))) return "";
  const named = Object.keys(STEP_WORDS).filter((one) => STEP_WORDS[one].test(request));
  return named.includes(step ?? "ask") ? "" : named[0] ?? "";
}

/** "No rush", "no question about it" and "don't worry about the cat" take nothing back. */
const NO_HARM = /^\W*(?:(?:and|but|there['’]?s|with|i['’]?ve|i have|please) )*(?:(?:no|not a|zero) (?:rush|hurry|need|worr\w+|problems?|hard feelings|questions?|doubts?|objections?|hesitation|more|pressure|harm|stress|reason|issues?|other|further|strings|complaints?|regrets?)|(?:do not|don['’]?t) (?:worry|make (?:me|us|them)|keep (?:me|us|them)|let (?:me|us)|forget|hesitate|mind|wait))\b/i;
/** "Yes, I have a question", "OK, though I have questions", "yes, one question": the question comes first. */
const A_QUESTION = /\b(?:i|we)(?:['’]?ve|['’]?d| have| had| got| do)\b(?!.*\b(?:no|any|the|that|this|your)\b).{0,24}\bquestions?\b|^\W*(?:(?:just|with|a|an|one|two|some|few|quick|small|another|last|little|also|first|then|only|my) )*questions?\W*(?:$|(?:though|first|before|for|about|then|please)\b)/i;
/** True when a later part of a message takes back the yes at its beginning: "yes and also no", "Sure, sure. Whatever. Stop", "yes, let me think". */
function takesItBack(text) {
  if (languageOf(text) !== "en") return false;
  const [, ...later] = text.split(/[.,;:!?/–—]+|\.{3}|…|\b(?:and|but|though|actually)\b/i).map((part) => part.trim()).filter(Boolean);
  return later.some((part) => A_QUESTION.test(part) || (!NO_HARM.test(part) && plainAnswer(part.replace(/^(?:also|then|or|well|hm+|um+|sorry|so|maybe) /i, "")) === "no"));
}

/** True when an English message agrees to the offer at the end of the page's last `question`. */
export function agreesTo(said, question) {
  const request = afterSigh(said);
  if (THEY_AGREE.test(request) || otherStep(request, question) || takesItBack(evenly(request))) return false;
  if (plainAnswer(request) === "yes" || agreesAtLength(request) || agreesFirst(request, question)) return true;
  // "Why not ask them" wants no reason.
  const plain = evenly(request).replace(/\bwhy not\b/gi, "yes");
  if (asksSomething(plain)) return false;
  const text = inShort(plain, question);
  // "Oh how wonderful. Do ask them, please."
  return onlyYes(text) || (!TURNS.test(text) && sentences(text).some((one) => onlyYes(one, new Set(DO))));
}
