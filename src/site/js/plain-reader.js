// Reads simple English about a home with patterns. The demo voice reads with it, so that
// people without a model can still type their own words, and the page tells a model with it what
// a message seems to be about. A whole story is read in story-reader.js. This file adds what a
// message means in a talk: an answer to the page's last question, or a word that puts it right.

import { nowOrNext } from "../lib/now-or-next.js";
import { PlainEnglish } from "../lib/plain-english.js";
import { FIELDS, homeNumbersIn, openIn } from "../lib/swap-card.js";
import { byMonth } from "../lib/rents.js";
import { asNumber, homeNumberIn, PEOPLE } from "./area-names.js";
import { askedFor, asksSomething, onlyAsked, onlyTheMark } from "./asking.js";
import { sizeNext, sizeWords } from "./next-size.js";
import { THE_WRITER, withoutOthers } from "./others.js";
import { countsThem, isRemark } from "./remarks.js";
import { blank, Story } from "./story-reader.js";
import { daysIn, daysOfMove } from "./when.js";

/** Words that ask for a home. "Tell me about MC-08" does not say where the writer lives. */
const ASKS_FOR = new RegExp([
  "\\b(?:tell|show|give) (?:me|us)\\b", "\\babout (?:home |flat )?[A-Z]{1,4}-\\d", "\\b(?:like|liked|love|loved|fancy|prefer|interested in|curious about)\\b(?! to (?:swap|exchange|trade|leave)\\b)", "\\d (?:sounds|looks|seems)\\b", "\\b(?:visit(?:ing)?|view(?:ing)?|inspect|see(?:ing)?|look(?:ing)? (?:at|round|around)|mov(?:e|ing) (?:in ?)?to|swap(?:ping)? (?:with|for)|get|want|take|choose|pick|offered?|new home,?|future home,?) (?:home |flat |the |your )?[A-Z]{1,4}-\\d", "^\\W*(?:please |(?:can|could|would) you (?:please )?)?ask\\b",
  "(?<!\\p{L})(?:zeig|erzähl|muéstr|enséñ|cuént|montrez|mostr|pokaż|powiedz|vertel)\\p{L}*", "(?<!\\p{L})(?:sag|sagen|montre|dime|dimmi|dis-moi|dites-moi|diga-me|toon|laat)(?!\\p{L})",
].join("|"), "iu");
const clauses = (text) => text.split(/[.!?,;\n]/);
/** With the card filled in, "poor cat", "the cat lady" and "the dog will hate it" may be about anybody's pet. */
const SOMEBODYS_PET = /\b(?:poor|lucky|her|his|their|your|\w+'s) (?:\w+ )?pets?\b|\b(?:the|that|this) (?:\w+ )?pets? (?:lady|woman|man|person|owner|lover|(?:will|would|won't|might|may) (?:\w+ )?(?:hate|love|like|mind|enjoy|miss|suffer|struggle)|says?|said|agrees?|disagrees?|thinks?|votes?|approves?|objects?)\b/i;
/** "Just ask Millrace" and "don't knock at Millrace" mean the landlord, and not the area. */
const TO_A_DOOR = /\b(?:ask|asking|call|calling|contact|contacting|email|emailing|phone|ring|visit|visiting|skip|write to|(?:knock|knocking) (?:on|at)) (?:(?:only|just|the) )*$/i;
/** "£498 is £70 more than I pay now" says what neither of the two homes costs alone. */
const COMPARED = /£? ?\d[\d.,]*(?: (?:a month|pcm|per month))?,? (?:is|would be|means|makes)(?: (?:about|only|just|nearly|almost|some|over))* £? ?\d[\d.,]*(?: (?:a month|pcm|per month|pounds|quid))? (?:more|less|higher|lower|dearer|cheaper)\b|£? ?\d[\d.,]*(?: (?:a month|pcm|per month))?,?(?:['’]s| is| would be| sounds| seems)(?: \w+){0,4} (?:more|less|higher|lower|dearer|cheaper|(?:up|down) on)(?: than)? (?:what )?(?:(?:i|we)(?:['’](?:m|re|ve))? \w*\s?(?:pay|paid|have|had|been)|(?:my|our) \w+)/i;
/** "We had a row about Canalside" and "tell me about the Hill" wish for nothing. */
const TALKED_ABOUT = /(?<!\b(?:how|what)) about (?:the )?$/i;
/** "Don't put me down for a proper bedroom" */
const NOT_PUT_DOWN = /\b(?:don['’]?t|do not|never|not to) (?:put|count|list|write|note|file|set) (?:me|us|it|that|this)(?: \w+){0,4} $/i;
/** "One bedroom is wrong, it's two" and "the £428 isn't right": what stands before is no fact, and what follows may be the right one. */
const IS_WRONG = /["”’' ]+(?:(?:is|are|was|were|sounds?|looks?|seems?)(?: (?:just|simply|also|plain|plainly|quite|totally|completely))? (?:wrong|incorrect|false|untrue|a mistake|an error|not (?:right|true|correct))|(?:is|are|was|were)n['’]?t (?:\w+ )?(?:right|true|correct))\b/i;
/** "Canalside floods every winter" and "Northgate has no shops" tell what an area is like. Only what speaks well of it is a wish. */
const REMARK = /^ (?:(?:always|often|still|also|really|just|never|only|usually) )*(?:floods?|smells?|stinks?|has|had|gets?|used to|lacks?|feels?|looks?|sounds?|seems?|is|was|isn't|wasn't|hasn't)\b(?! (?:(?:also|perfectly|quite|really|just|so|very|too|absolutely|totally|a|the|my|our|like) )*(?:fine|ok|okay|good|great|nice|lovely|perfect|ideal|best|better|brilliant|beautiful|pretty|all ?right|possible|option|choice|favourite|dream|first|where (?:i|we)|what (?:i|we)|heaven|paradise|works?)\b)/i;

/** A home number that stands by itself, at one end of a message: "HR-12, one bedroom", "it's HR 12", "£428 a month, HR-12". */
const APART = new RegExp(`^\\W*(?:(?:no|yes|sorry|home|flat|house|number|it's|its|hi|hello|${PEOPLE}|here)\\W+)*[a-z]{1,4}[ -]?\\d{1,5}(?: ?[,.:;\\n]|\\W*$)|[,;:.] ?[a-z]{1,4}[ -]?\\d{1,5}\\W*$`, "i");

/** True when a text says that the writer lives in this home. "HR 12" is HR-12. With a number on their card (`known`), an English text has to speak of the writer too: "MC-08 has three bedrooms" does not. */
export function namesOwnHome(text, number, known = false) {
  if (known && !THE_WRITER.test(text) && !APART.test(text)) return false;
  const named = new RegExp(`\\b${number.replace("-", "[ -]?")}\\b`, "i");
  return clauses(text).some((part) => named.test(part) && !ASKS_FOR.test(part));
}

/** What somebody says of the home "#" when it is their own. "Can I live in MC-08?" asks for another one. */
const THEIRS = new RegExp([
  "(?<!\\b(?:can|could|may|might|would|will|shall|should|do|did|if|when|to|where) )\\b(?:i|we)(?:['’]m| am|['’]re| are)?(?: (?:now|currently|still|also|just))*(?: (?:the )?(?:live|living|rent|renting|stay|staying|tenants?)\\b[^#]{0,25}| (?:in|at) )(?:(?:home|flat|house|number) )*#",
  "\\b(?:my|our) (?:(?:own|current|present) )?(?:home|flat|house|place|address|door|number)(?: (?:now|number))?(?:['’]s| is)?(?: (?:number|in|at))?[: ]*#",
  "#(?: is|['’]s) (?:mine|ours|(?:my|our) (?:(?:own|current|present) )?(?:home|flat|house|place)|where (?:i|we) live)\\b",
].join("|"), "i");

/** The number of the home in which an English text says that the writer lives, or "". The landlord may be nobody we know. */
export function livesIn(text) {
  for (const part of clauses(text)) {
    const written = homeNumberIn(part) ?? homeNumbersIn(part)[0];
    if (written && !ASKS_FOR.test(part) && THEIRS.test(part.replace(written, "#"))) return asNumber(written);
  }
  return "";
}

/** "The same as now", "same area", "stay here": the next home is to be like this one. */
const SAME = /^\W*(?:(?:i|we)(?:['’]d| would)? (?:like|want|need|prefer)(?: to (?:stay|be|live))? )?(?:(?:in|on|at|about) )?(?:the )?same(?: (?:area|place|neighbourhood|one|number|rent|size|amount|again|as|like|now|today|here|before|mine|this one|i (?:have|pay)))*\W*$|^\W*(?:as|like) now\W*$|^\W*(?:no change|(?:stay )?(?:here|in the area|where (?:i|we) (?:live|am|are)(?: now)?))\W*$/i;
/** True when somebody wants the next home to be like the one they have, in what the page has just asked. */
export const sameAsNow = (text) => SAME.test(text);

/** "Sorry, 3", "make that 650", "I meant the Hill", "no, I said 650", "OK forget that, back to £560": somebody puts right what they have just said. */
const PUTS_RIGHT = /\b(?:sorry|oops|whoops|correction|typo|(?:i|we) mean(?:t)?|make (?:it|that)|change (?:it|that)(?: to)?|scratch that|should (?:be|have been)|(?:forget (?:that|it)\W+)?(?:(?:go|let['’]s go|put (?:it|that)) )?back to (?=£? ?\d|one\b|two\b|three\b))\b|^\W*no,? (?=\S{1,12}\W*$)|^\W*(?:(?:no|wait|but)\W+)+(?:i|we) (?:said|wrote|told you) /gi;
/** Without a question on the table these words do it too. */
const PERHAPS = /^\W*(?:actually|rather|better|(?:it|that)(?:['’]s| is))\b/i;
/** More facts than this at once, and nobody can tell which of them is put right. */
const A_FEW = 3;

/** The fields that a message puts right: those that were noted last, or none. */
export function putsRight(text, last, isAsked) {
  if (!last.length || last.length > A_FEW || text.length > 60) return [];
  return text.search(PUTS_RIGHT) >= 0 || (!isAsked && PERHAPS.test(text)) ? last : [];
}

/** An amount and nothing that says whether it is the rent now or the most that somebody could pay. */
const ONLY_AN_AMOUNT = /^\W*(?:(?:actually|ok|okay|maybe|about|around|yes|and|say|like|make it)\W+)*£?\d{2,4}(?: a (?:month|week))?\W*$/i;
export const onlyAnAmount = (text) => ONLY_AN_AMOUNT.test(new PlainEnglish(text).text);

/** A limit is a wish, also when nothing there says "want": "up to £590". */
const LIMIT = /\b(?:up to (?=£|\d|about|around|maybe|roughly|a )|at most|(?:no|not) more than|no higher than|max(?:imum)?|tops|budget)\b|\bunder £/i;
/** True when an English text speaks of the next home. */
export const speaksOfNext = (text) => { const story = new Story(text); return LIMIT.test(story.text) || story.cues.some(({ about, weight }) => about === "want" && !weight); };

/** What somebody says of all areas at once, as Story.everywhere tells it: the areas, and the words. A question says nothing. */
export function anywhere(text, asked = "") {
  const story = new Story(text, { asked });
  const all = story.everywhere();
  if (!all || all.ofHome || (all.value === "any" && story.text[story.sentence(all)[1]] === "?")) return null;
  const { value, out, others } = all;
  return { quote: story.plain.quote(all.start, all.end), value, ...(out && { out, others }) };
}

/** What may stand behind an answer of one word: "any will do", "a couple, please". In "any time" and "a couple of weeks" it is about something else. */
const ENDS_THERE = "(?= ?(?:$|[.,;:!)]|(?:will|would|is|are|you|really|as long|if|and|or|but|please|thanks|thank you|now|at all|at (?:the )?most|max|maybe|ok|okay|fine|works?|suits?|does|do|goes)\\b))";
const [ROOMS, FLIGHTS] = ["bed|size", "stairs|flight|floor|height"];
/** What a number counts that is no room and no flight of stairs. */
const SOMETHING_ELSE = "people|of us|pets?|child(?:ren)?|cats?|dogs?|(?:of )?(?:years?|weeks?|months?|days?)|more|extra|less|fewer|(?:for|per) (?:each|every)";
/** "We are a couple" counts nothing here. */
const COUPLE = `(?<!\\b(?:we|are|we're|be|being|as|for|not|young|old|elderly|married|retired) (?:a )?)(?:a )?couple(?: of (?:them|${ROOMS}|${FLIGHTS})\\b)?${ENDS_THERE}`;
/** A number of rooms or flights. "Another one" counts nothing, and "one more" is a number only for somebody who knows how many there are now. */
const FEW = `(?<![\\d£@-]|\\b(?:an?|the|this|that|another|which|any|no|bigger|smaller|second|spare|extra|other) )\\b(\\d|one|${COUPLE})\\b(?!-\\D|-\\d\\d| ?(?:${SOMETHING_ELSE})\\b| bed (?:more|extra|less|fewer)\\b)`;
/** A "no" that counts something, and not "no thanks" or "no idea". */
const NONE = "\\b(?:none|zero|nil|no\\b(?! (?:thanks?|thank you|idea|clue|way|problem|limit|preference|maximum|matter|more|less|worries|need|one|question|sorry|i|we|that|this|it)\\b))";
/** "I can't manage any" is the opposite of "any", and "I don't mind, any" is not. */
const NOT = "\\b(?:not|\\w+n't|cannot|never|hardly|barely|scarcely|without|no)(?: (?!(?:but|if|mind|care|matter|bothered|fussed)\\b)\\w+){0,4} ";
const any = (kind) => `\\bany(?: (?:number|amount))?(?: of)?(?: (?:them|those|these|${kind}))?${ENDS_THERE}`;
const notAny = (kind) => `(?<=${NOT})${any(kind)}`;
const anyNumber = (kind) => `(?<!${NOT}|\\bthere )${any(kind)}|\\b(?:all of them|no (?:limit|preference|maximum|problem)|(?:don't|do not) (?:mind|care)(?= ?(?:$|[.,;:!]|(?:and|but|at all|either way|really|much|any|if|as long|how|what|which|about)\\b))|(?:doesn't|does not) matter|as many as)\\b`;
const ANY_AREA = `(?<!${NOT}|\\b(?:at|that's|that is|this is|is) )\\b(?:any|anywhere|all)(?: of)?(?: the)?(?: 6)?(?: (?:them|those|these|areas?|places?|parts?|sides?))?${ENDS_THERE}`;
/** Somebody who counts the steps to their door. A flight has about this many. */
const STEPS_IN_A_FLIGHT = 16;
const ORDINAL = ["first", "second", "third", "fourth", "fifth", "sixth"];
const number = (said) => (/one/i.test(said) ? 1 : /couple/i.test(said) ? 2 : ORDINAL.indexOf(said.toLowerCase()) + 1 || Number(said));
/** Flights, or the floor that they lead to: "2", "third", "a couple". */
const COUNTED = `\\b(\\d)(?:st|nd|rd|th)?\\b(?! ?(?:bed|${SOMETHING_ELSE})\\b)|\\bone\\b(?! ?(?:bed|${SOMETHING_ELSE})\\b)|\\b${COUPLE}|(?<=^\\W*(?:(?:on|the|up|to|it's|at|about|max|maximum) )*)(?:${ORDINAL.join("|")})\\b(?= ?(?:$|[.,;!]|(?:at most|max|with|without|no|and|or)\\b))`;
/** Behind an amount: "50 more than now" is not the whole of a rent. */
const WHOLE = "(?!\\d)(?! ?(?:more|extra|less|higher|lower|on top)\\b(?! or less))";

/** Answers to the page's own questions can be short: "3", "none", "£500". Each line has a field, what to look for, and the value that it stands for. */
const SHORT = [
  ["home_beds", FEW, ([, n]) => number(n)],
  ["home_beds", "\\b(?:none|zero|no (?:separate )?bed)\\b", () => 0],
  ["want_beds_max", anyNumber(ROOMS), () => FIELDS.want_beds_max.max],
  ["want_beds_min", anyNumber(ROOMS), () => 1],
  ["want_beds_max", "\\bmax(?:imum)?(?: of)? (\\d)\\b", ([, n]) => number(n)],
  ["want_beds_max", `${FEW} ?(?:or|to|-|and|,|/) ?(?:maybe |even |perhaps )?(\\d)\\b`, ([, , most]) => number(most)],
  ["want_beds_max", `(?<!\\b(?:at least|min(?:imum)?(?: of)?|(?:no|not) (?:less|fewer) than|(?<!\\b(?:no|not) )more than) )${FEW}(?! ?(?:\\+|(?:bed )?(?:or more|at least|min)))`, ([, n]) => number(n)],
  ["want_beds_min", "(?<!\\b(?:no|not) )\\bmore than (\\d|one)\\b", ([, n]) => number(n) + 1],
  ["want_beds_min", FEW, ([, n]) => number(n)],
  ["home_stairs", "\\b(\\d{1,2}) stairs\\b", ([, n]) => Math.ceil(n / STEPS_IN_A_FLIGHT)],
  ["home_stairs", `\\bground\\b|\\blift\\b(?![^.;!?]*\\b(?:broken|breaks|breaking|broke|out of (?:order|service)|not working|doesn't work)\\b)|${NONE}|${notAny(FLIGHTS)}`, () => 0],
  ["home_stairs", COUNTED, ([said, n]) => number(n ?? said)],
  ["want_stairs_max", anyNumber(FLIGHTS), () => 9],
  ["want_stairs_max", `\\bground\\b|${NONE}|${notAny(FLIGHTS)}`, () => 0],
  ["want_stairs_max", `\\b\\d ?(?:or|to|-) ?(\\d)\\b|${COUNTED}`, ([said, most, n]) => number(most ?? n ?? said)],
  ["home_rent", `(\\d{2,4})( a week)?${WHOLE}`, ([, n, week]) => (week ? byMonth(n) : n)],
  ["want_rent_max", `(?:\\d{3,4}\\D{1,5})?(\\d{2,4})( a week)?${WHOLE}`, ([, n, week]) => (week ? byMonth(n) : n)],
  ["want_areas", ANY_AREA, () => "any"],
  ["want_pets", "\\bno pet\\b", () => "no"],
  ["want_pets", "\\bpet\\b", () => "yes"],
  ["move_from", "(?<!\\b(?:by|before|until|till|to|and|or) )\\b\\d{4}-\\d\\d(?:-\\d\\d)?\\b", ([day]) => (day.length === 7 ? `${day}-01` : day)],
].map(([field, words, value]) => ({ field, pattern: new RegExp(words, "i"), value }));

/** What a few words in plain English say to a question about one line of the card, as {field, value, start, end}. The fewest and the most bedrooms belong together. */
function shortAnswer(field, text) {
  const found = [];
  for (const one of SHORT) {
    if (one.field.replace(/_m(?:in|ax)$/, "") !== field.replace(/_m(?:in|ax)$/, "") || found.some((other) => other.field === one.field)) continue;
    const hit = one.pattern.exec(text);
    if (hit) found.push({ field: one.field, value: String(one.value(hit)), start: hit.index, end: hit.index + hit[0].length });
  }
  return found;
}

/** Shorter texts can answer the page's question with a number or a name alone. Longer ones can begin with the answer: "Five, which is far too many". */
const FEW_WORDS = 48;
const BEGINNING = /^[^.,;:!?\n]{1,40}?(?=[.,;:!\n]| (?:and|but|if|though|because|since|which)\b)/;
const NOT_THAT_MANY = /\bnot (?:an? )?(?:£?\d{1,4}|one)\b(?!-)/gi;
/** "Just the one." */
const THE_ONE = /(?<=\b(?:just|only) )the (?=(?:one|1)\b)/gi;
/** "42 bedrooms and two pools" has said how many bedrooms, and it is more than a card can hold. */
const TOO_MANY = /\b\d{2,} ?(?:bed|size)/;
/** "Four. No wait, three": what stands behind these words puts right what stands before them. */
const CORRECTS = /^.{1,60}?(?<!\p{L})(?:no,? wait|wait,? no|(?:no,? )?sorry,? (?:i mean(?:t)?|no)|i mean(?:t)?|or rather|scratch that|correction)(?!\p{L})[^\p{L}\d£]*/isu;
/** "Any, but with a lift" is not any number of stairs. The page asks again, about the stairs alone. */
const IF_THERE_IS_A_LIFT = /\b(?:with|has|have|having|if|as long as|provided|only|needs?|must)\b[^.;!?]*\blift\b(?! ok\b)/i;
/** "2?" and "studio, so none really?" are answers of somebody who is not sure. */
const A_NUMBER_FIRST = /^[^\p{L}\d]*(?:(?:about|maybe|like|just|only|i think|it's|its|an?|erm*|um+) )*(?:£?\d+(?![\p{L}\d])|(?:one|none|zero|ground)(?!\p{L})).{0,30}$/iu;
/** The number with what it counts at most, and not "154 homes came in from 4 desks". */
const A_NUMBER_ALONE = /^[^\p{L}\d]*(?:(?:about|maybe|like|just|only|i think|it's|its|an?|erm*|um+) )*(?:£?\d+|one|none|zero|ground)(?: (?:bed(?:room)?s?|rooms?|flights?|floors?|stairs|steps|up|quid|pounds|(?:a|per) (?:month|week)|pcm|pw|of (?:them|us)|i think|at the moment|right now|now|please|max|at most|tops|or so))*\W*$/iu;
/** What a message says to the page's questions about some `fields` with a number or a word alone. The words of the facts that it tells anyway do not answer them as well. */
function answersIn(story, fields, putsRight) {
  const { written } = story.plain;
  if (/[A-Z]-\d/.test(written)) return [];
  const spaces = (words) => " ".repeat(words.length);
  let rest = [...story.facts.values()].reduce(blank, putsRight ? story.text.replace(PUTS_RIGHT, spaces) : story.text).replace(NOT_THAT_MANY, spaces).replace(THE_ONE, spaces);
  if (IF_THERE_IS_A_LIFT.test(story.text)) rest = rest.replace(/\bany\b/gi, spaces);
  const beginning = BEGINNING.exec(rest)?.[0] ?? "";
  // "Three. It was four people, now it's me and the dog. Does a dog matter?" answers first, and then asks.
  const asks = /\?/.test(written) && !(onlyTheMark(written) && A_NUMBER_FIRST.test(story.text));
  if (asks && !A_NUMBER_ALONE.test(beginning)) return [];
  const text = written.length < FEW_WORDS && !asks ? rest : beginning;
  return fields.filter((field) => !story.facts.has(field) && !(field.includes("_beds") && TOO_MANY.test(rest))).flatMap((field) => shortAnswer(field, text)).map(({ field, value, start, end }) => ({ field, value, quote: story.plain.quote(start, end) }));
}

/** "Two bedrooms instead, please." At the end of a longer story, an "instead" tells nothing of its beginning. */
const BEGINS_INSTEAD = /^[^.!?;\n]*\binstead\b/i;

/** "Kein Balkon", "балкона немає". */
export const WITHOUT = /(?<!\p{L})(?:no|not|none|without|nicht|keine?n?|ohne|sin|sans|pas|senza|sem|bez|nie|geen|zonder|fără|yok|немає|нет|без|بدون|لا|नहीं|নেই|없)(?!\p{L})/iu;

/** What "something bigger" and "one more" say of the next home, beside the `facts` of a message. When it does not tell how many bedrooms there are now, the card may, so the words stand for the number. */
function nextSize(written, facts, asked) {
  if (facts.some(({ field }) => field.startsWith("want_beds"))) return [];
  const quote = sizeWords(written, asked === "want_beds_min");
  if (!quote || onlyAsked(written, quote)) return [];
  const beds = facts.find(({ field }) => field === "home_beds")?.value;
  if (beds !== undefined) return sizeNext(quote, beds);
  // "One more than now" may be a flight of stairs, when the page has asked about those.
  const isMeant = asked === "want_beds_min" || (asked && asked !== "home_beds" && /bed|room|siz|bigg|larg|small/i.test(quote));
  return isMeant ? [{ field: "want_beds_min", value: quote, quote }] : [];
}

/**
 * Read what a text states. Returns facts with the exact words each one comes from.
 *
 * @param {string} written the visitor's message, or a note
 * @param {string} question what the page had just asked, if anything
 * @param {string[]} last the fields that the visitor's last message filled in, which this one may put right
 */
export function readPlainly(written, question = "", last = []) {
  const asked = Object.keys(FIELDS).find((field) => FIELDS[field].ask && question.includes(FIELDS[field].ask)) || "";
  // "A studio?" is an answer too.
  if (asked && onlyTheMark(written) && A_NUMBER_FIRST.test(new PlainEnglish(written).text)) return readPlainly(written.replace(/\?/g, " "), question, last);
  // "Can we move to the Harbour?" is a wish. The words "in the Harbour", which nobody wrote, are no quote.
  const wished = askedFor(written);
  const wishes = wished ? readPlainly(wished, question, last).map((fact) => ({ ...fact, quote: [fact.quote, fact.quote.replace(/^\w+ /, ""), fact.quote.replace(/^.*£ ?/, "")].find((words) => written.includes(words)) })).filter(({ quote }) => quote) : [];
  if (wishes.length) return wishes;
  const wrong = IS_WRONG.exec(written);
  const front = wrong ? written.slice(0, wrong.index).trimEnd() : "";
  // What it denies may well be the page's own words, so they are read here without its question.
  const denied = front && readPlainly(front, asked ? question : "", last).find(({ quote }) => front.endsWith(quote));
  if (denied) return [...readPlainly(front, question, last).filter(({ field }) => field !== denied.field), ...readPlainly(written.slice(wrong.index + wrong[0].length), FIELDS[denied.field].ask)];
  const [before = ""] = (asked && CORRECTS.exec(written)) || [];
  const better = before ? readPlainly(written.slice(before.length), question, last) : [];
  if (better.some(({ field }) => field === asked)) return [...readPlainly(before, question, last).filter(({ field }) => !better.some((one) => one.field === field)), ...better];
  // What the page has just said that nobody told it: these are all about the next home.
  const open = openIn(question);
  const days = daysIn(written, open);
  if (days.length && days[0].quote === written.trim()) return days;
  const right = putsRight(written, last, Boolean(asked));
  const wish = right.length ? right[0].startsWith("want_") : asked.startsWith("want_") || open.length > 0 || BEGINS_INSTEAD.test(written);
  const story = new Story(written, { asked, wish, full: Boolean(question) && !asked && !right.length });
  const [compared = ""] = COMPARED.exec(written) ?? [];
  const leading = (quote) => written.slice(0, written.indexOf(quote));
  let facts = story.read().filter(({ field, quote }) => !(/_areas?$/.test(field) && TO_A_DOOR.test(leading(quote))) && !(field.includes("_rent") && compared.includes(quote)) && !NOT_PUT_DOWN.test(leading(quote)));
  const full = Boolean(question) && !asked;
  if (full) {
    // Whoever tells a whole story tells who is in it, and may well say once more what the page has said.
    const isStory = story.facts.size > A_FEW;
    facts = withoutOthers(written, facts, { somebody: facts.length <= A_FEW }).flatMap((fact) => {
      if (!isStory && isRemark(written, fact, question)) return [];
      if (fact.field === "people") { const they = story.facts.get("people"); return isStory || countsThem(story.text.slice(they.start, they.end), story.beside(they)) ? [fact] : []; }
      if (!/_areas?$/.test(fact.field) || !TALKED_ABOUT.test(leading(fact.quote))) return [fact];
      // "Not bothered about Harbour, really want Canalside"
      return fact.value.includes(",") ? readPlainly(written.slice(written.indexOf(fact.quote)).replace(/^(?:the )?\S+/i, ""), question).filter(({ field }) => field === fact.field) : [];
    });
  }
  // Whoever only asks something means a home of somebody else, unless they say that they live there.
  const named = asksSomething(written) && !facts.some(({ field }) => field.startsWith("home_")) ? undefined : clauses(written).filter((part) => !ASKS_FOR.test(part)).map(homeNumberIn).find(Boolean);
  const own = named && namesOwnHome(written, asNumber(named), full) ? named : livesIn(written);
  const number = own ? [{ field: "home_number", value: asNumber(own), quote: own }] : [];
  if (full && !THE_WRITER.test(story.text)) facts = facts.filter(({ field, value }) => !(field === "want_pets" && value === "yes" && SOMEBODYS_PET.test(story.text)));
  if (!facts.some(({ field }) => field.startsWith("move_"))) facts.push(...(days.length ? days : daysOfMove(written).filter(({ quote }) => !onlyAsked(written, quote))));
  // With the card filled in, an amount alone can be either rent.
  if (full && !open.length && !right.length && onlyAnAmount(written)) return number;
  if (asked.startsWith("want_") && sameAsNow(written)) facts = [{ field: asked, value: "same", quote: written.trim() }];
  else for (const one of answersIn(story, right.length ? right : asked ? [asked] : open, right.length > 0)) if (!facts.some(({ field }) => field === one.field)) facts.push(one);
  if (question) facts.push(...nextSize(written, facts, asked));
  // An area alone is a wish, in any language, unless there is a "not" in the text or a word about the home now: "Millrace ginge auch".
  const [only] = facts;
  if (facts.length === 1 && !asked && !right.length && /_areas?$/.test(only.field) && story.isBare(only.field)) {
    const home = nowOrNext(written) === "home";
    if (!home && only.field === "home_area" && (written.length > 60 || WITHOUT.test(written) || /\b(?:never|\w+n't)\b/i.test(story.text))) return number;
    if (!home && REMARK.test(story.text.slice(story.facts.get(only.field)?.end))) return number;
    facts = [{ ...only, field: home ? "home_area" : "want_areas" }];
  }
  return [...number, ...facts];
}

/** The same facts the way website_save_card takes them. */
export const asArguments = (facts) => Object.fromEntries(facts.map(({ field, value, quote }) => [field, field === "home_number" ? value : { words: quote, value: String(value) }]));

/** The same facts the way website_file_note takes them: every field, empty when not stated. */
export const asWholeNote = (facts) => ({ ...Object.fromEntries(Object.keys(FIELDS).map((name) => [name, { words: "", value: "" }])), ...asArguments(facts) });

/** The value of one field in a few words about it, or undefined. */
export function valueIn(field, words) {
  const story = new Story(words, { wish: field.startsWith("want_") });
  return (story.read().find((one) => one.field === field) ?? shortAnswer(field, story.text).find((one) => one.field === field))?.value;
}
