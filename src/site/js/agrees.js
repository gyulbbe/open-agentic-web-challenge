// Does a message in plain English agree to the step that the page has just offered? "Go ahead and
// ask the landlords" says more than yes, but nothing else. A model sees that by itself. The demo
// voice looks at every word. A word too many costs nothing: before anything leaves the page,
// a sheet shows the exact words and asks once more.

import { mistyped } from "../lib/plain-english.js";
import { evenly } from "../lib/spelling.js";
import { plainAnswer } from "../lib/yes-no.js";
import { asksSomething, sentences } from "./asking.js";
import { OFFERED } from "./small-talk.js";
import { asPattern, calledBy } from "./table-talk.js";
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
  [/\btry again\b|\b(?:(?:it['’]?s|that['’]?s|is|could be|might be) )?worth a (?:try|shot|go|look)\b/gi, "try"],
  [/\bhave a (?:look|read|go|peek)\b/gi, "look"],
  [/\b(?:whatever|what|as|however) you (?:think|like|want|see fit|prefer)(?:(?: is|['’]s)? (?:best|right|good|fit))?\b|\byou (?:choose|decide|know best)\b|\b(?:it['’]?s )?(?:up to you|your (?:call|choice))\b/gi, "go"],
  [/\bwhat (?:they|it|he|she) (?:says?|said|wrote)\b|\bhow (?:lovely|nice|wonderful|kind|sweet|exciting|great|good|cool|clever)\b|\b(?:very|so) much\b|\ba lot\b|\bwith pleasure\b|\bas soon as (?:possible|you can)\b|\basap\b|\bon second thoughts?\b|\bafter all\b/gi, ""],
  [/\bif (?:it|that) (?:helps|works)\b|\bif you (?:like|want(?: to)?|think so|must|can|could|would|please|don['’]?t mind|wouldn['’]?t mind)\b|\bif (?:possible|necessary|needed)\b|\bi (?:suppose|guess|think|reckon|hope)(?: so)?\b|\b(?:lol|omg|x+d|ha(?:ha)+|he(?:he)+|btw|bro|dude)\b/gi, ""],
  [/\b(?:pls|plz)\b/gi, "please"], [/\b(?:right|straight) away\b/gi, "now"],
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
const HARMLESS = /\bnothing to lose\b|\b(?:costs|hurts) (?:nothing|nobody|no ?one)\b|\bno (?:harm|problem|worries)\b|\b(?:some|any|every)(?:one|body) else\b|\b(?:can['’]?t|cannot|won['’]?t|doesn['’]?t|wouldn['’]?t) hurt\b|\bdon['’]?t mind\b|\b(?:that|which|who)(?:['’]re| are|['’]s| is| was| were)(?:n['’]?t| not)\b|\bwhen(?:ever)? you(?:['’]re| are)(?: ready)?\b|\bif you (?:would|could|did|do|like|want|please|must|can|have to)\b|\bbefore (?:they|he|she|it|(?:some|any)(?:one|body)|another|the)\b/gi;
/** What makes such a yes wait for something, or takes it back: "do it, but not yet", "only if I can see it first". */
const NOT_SO_FAST = /\b(?:but|except|unless|only|first|once|instead|until|till|before|wait|later|tomorrow|next (?:week|month|year)|another (?:day|time)|cancel|stop|never ?mind|as long as|provided|after|when|if|no|not|never|nothing|nobody|none|hardly|cannot|another|other|different|else|(?:show|tell|give) (?:me|us)|explain)\b|\b(?:is|was|does|do|did|has|have|had|could|would|should|wo|ca|are|were)n['’]?t\b/i;

/** True when an English message agrees in so many words, such as "might as well" or "count me in". */
export function agreesAtLength(text) {
  const plain = evenly(text).replace(/\bwhy not\b/gi, "yes");
  return AGREED.test(plain) && !NOT_SO_FAST.test(plain.replace(HARMLESS, " ")) && !asksSomething(plain) && !plainAnswer(text);
}

/** True when an English message agrees to the offer at the end of the page's last `question`. */
export function agreesTo(request, question) {
  if (plainAnswer(request) === "yes" || agreesAtLength(request)) return true;
  // "Why not ask them" wants no reason.
  const plain = evenly(request).replace(/\bwhy not\b/gi, "yes");
  if (asksSomething(plain)) return false;
  const text = POLITE.reduce((said, [polite, by]) => said.replace(polite, by), itsLandlord(askedByName(plain, question), OFFERED.exec(question)?.[2]));
  // "Oh how wonderful. Do ask them, please."
  return onlyYes(text) || (!TURNS.test(text) && sentences(text).some((one) => onlyYes(one, new Set(DO))));
}
