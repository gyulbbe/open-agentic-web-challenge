// Reads simple English about a home with patterns. The demo voice reads with it, so that
// people without a model can still type their own words, and the page tells a model with it what
// a message seems to be about. A whole story is read in story-reader.js. This file adds what a
// message means in a talk: an answer to the page's last question, or a word that puts it right.

import { nowOrNext } from "../lib/now-or-next.js";
import { PlainEnglish } from "../lib/plain-english.js";
import { FIELDS, homeNumbersIn, openIn } from "../lib/swap-card.js";
import { byMonth } from "../lib/rents.js";
import { asNumber, homeNumberIn } from "./area-names.js";
import { asksSomething } from "./asking.js";
import { blank, Story } from "./story-reader.js";

/** Words that ask for a home. "Tell me about MC-08" does not say where the writer lives. */
const ASKS_FOR = new RegExp([
  "\\b(?:tell|show|give) (?:me|us)\\b", "\\babout (?:home |flat )?[A-Z]{1,4}-\\d", "\\b(?:like|liked|love|loved|fancy|prefer|interested in|curious about)\\b(?! to (?:swap|exchange|trade|leave)\\b)", "\\d (?:sounds|looks|seems)\\b", "^\\W*(?:please |(?:can|could|would) you (?:please )?)?ask\\b",
  "(?<!\\p{L})(?:zeig|erzähl|muéstr|enséñ|cuént|montrez|mostr|pokaż|powiedz|vertel)\\p{L}*", "(?<!\\p{L})(?:sag|sagen|montre|dime|dimmi|dis-moi|dites-moi|diga-me|toon|laat)(?!\\p{L})",
].join("|"), "iu");
const clauses = (text) => text.split(/[.!?,;\n]/);

/** True when a text says that the writer lives in this home. "HR 12" is HR-12. */
export function namesOwnHome(text, number) {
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

/** "Sorry, 3", "make that 650", "I meant the Hill": somebody puts right what they have just said. */
const PUTS_RIGHT = /\b(?:sorry|oops|whoops|correction|typo|(?:i|we) mean(?:t)?|make (?:it|that)|change (?:it|that)(?: to)?|scratch that|should (?:be|have been))\b|^\W*no,? (?=\S{1,12}\W*$)/gi;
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

const ALSO = [
  "too(?!\\s+\\p{L})|also|as well|auch|ebenfalls|también|tambien|aussi|également|też|także|również|anche|pure|também|også|också|ook|de asemenea|dahi|ayrıca|myös|také|taky|tiež|aj|također|takođe|szintén|taip pat",
  "тоже|также|також|теж|също|επίσης|גם|أيضا|أيضًا|كذلك|هم|نیز|همچنین|بھی|भी|ਵੀ|cũng",
].join("|");
/** True when a text adds to what was said before: "We'd take Millrace too", "Millrace도 좋아요". */
export const saysAlso = (text) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${ALSO})(?![\\p{L}\\p{M}])|(?<=\\p{Script=Latin})(?:도|も|ও)|也|ด้วย|ก็ได้`, "iu").test(text);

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

/** A number of rooms or flights. "Another one" counts nothing. */
const FEW = "(?<![\\d£@-]|\\b(?:an?|the|this|that|another|which|any|no|bigger|smaller) )\\b(\\d|one)\\b(?!-\\D|-\\d\\d| ?(?:people|of us|pet|years?|weeks?|months?)\\b)";
/** A "no" that counts something, and not "no thanks" or "no idea". */
const NONE = "\\b(?:none|zero|nil|no\\b(?! (?:thanks?|thank you|idea|clue|way|problem|limit|preference|maximum|matter|more|less|worries|need|one|question|sorry|i|we|that|this|it)\\b))";
const ANY_NUMBER = "\\b(?:any(?: number)?|all of them|no (?:limit|preference|maximum|problem)|(?:don't|do not) (?:mind|care)|(?:doesn't|does not) matter|as many as)\\b";
/** Somebody who counts the steps to their door. A flight has about this many. */
const STEPS_IN_A_FLIGHT = 16;
const number = (said) => (/one/i.test(said) ? 1 : Number(said));

/** Answers to the page's own questions can be short: "3", "none", "£500". Each line has a field, what to look for, and the value that it stands for. */
const SHORT = [
  ["home_beds", FEW, ([, n]) => number(n)],
  ["home_beds", "\\b(?:none|zero|no (?:separate )?bed)\\b", () => 0],
  ["want_beds_max", ANY_NUMBER, () => FIELDS.want_beds_max.max],
  ["want_beds_min", ANY_NUMBER, () => 1],
  ["want_beds_max", `${FEW} ?(?:or|to|-|and|,) ?(?:maybe |even |perhaps )?(\\d)\\b`, ([, , most]) => number(most)],
  ["want_beds_max", `${FEW}(?! ?(?:\\+|(?:bed )?(?:or more|at least|min)))`, ([, n]) => number(n)],
  ["want_beds_min", FEW, ([, n]) => number(n)],
  ["home_stairs", "\\b(\\d{1,2}) stairs\\b", ([, n]) => Math.ceil(n / STEPS_IN_A_FLIGHT)],
  ["home_stairs", `\\b(?:ground|lift)\\b|${NONE}`, () => 0],
  ["home_stairs", "\\b(\\d)(?:st|nd|rd|th)?\\b|\\bone\\b", ([said, n]) => number(n ?? said)],
  ["want_stairs_max", ANY_NUMBER, () => 9],
  ["want_stairs_max", `\\bground\\b|${NONE}`, () => 0],
  ["want_stairs_max", "\\b\\d ?(?:or|to|-) ?(\\d)\\b|\\b(\\d)(?:st|nd|rd|th)?\\b|\\bone\\b", ([said, most, n]) => number(most ?? n ?? said)],
  ["home_rent", "(\\d{2,4})( a week)?", ([, n, week]) => (week ? byMonth(n) : n)],
  ["want_rent_max", "(?:\\d{3,4}\\D{1,5})?(\\d{2,4})( a week)?", ([, n, week]) => (week ? byMonth(n) : n)],
  ["want_areas", "\\b(?:any|anywhere|all)\\b", () => "any"],
  ["want_pets", "\\bno pet\\b", () => "no"],
  ["want_pets", "\\bpet\\b", () => "yes"],
  ["move_from", "\\b\\d{4}-\\d\\d(?:-\\d\\d)?\\b", ([day]) => (day.length === 7 ? `${day}-01` : day)],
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
const NOT_THAT_MANY = /\bnot (?:\d|one)\b(?!-)/gi;
/** What a message says to the page's questions about some `fields` with a number or a word alone. The words of the facts that it tells anyway do not answer them as well. */
function answersIn(story, fields, putsRight) {
  const { written } = story.plain;
  if (/\?|[A-Z]-\d/.test(written)) return [];
  const spaces = (words) => " ".repeat(words.length);
  const rest = [...story.facts.values()].reduce(blank, putsRight ? story.text.replace(PUTS_RIGHT, spaces) : story.text).replace(NOT_THAT_MANY, spaces);
  const text = written.length < FEW_WORDS ? rest : BEGINNING.exec(rest)?.[0] ?? "";
  return fields.filter((field) => !story.facts.has(field)).flatMap((field) => shortAnswer(field, text)).map(({ field, value, start, end }) => ({ field, value, quote: story.plain.quote(start, end) }));
}

/** "Kein Balkon", "балкона немає". */
export const WITHOUT = /(?<!\p{L})(?:no|not|none|without|nicht|keine?n?|ohne|sin|sans|pas|senza|sem|bez|nie|geen|zonder|fără|yok|немає|нет|без|بدون|لا|नहीं|নেই|없)(?!\p{L})/iu;

/**
 * Read what a text states. Returns facts with the exact words each one comes from.
 *
 * @param {string} written the visitor's message, or a note
 * @param {string} question what the page had just asked, if anything
 * @param {string[]} last the fields that the visitor's last message filled in, which this one may put right
 */
export function readPlainly(written, question = "", last = []) {
  const asked = Object.keys(FIELDS).find((field) => FIELDS[field].ask && question.includes(FIELDS[field].ask)) || "";
  // What the page has just said that nobody told it: these are all about the next home.
  const open = openIn(question);
  const right = putsRight(written, last, Boolean(asked));
  const wish = right.length ? right[0].startsWith("want_") : asked.startsWith("want_") || open.length > 0 || /\binstead\b/i.test(written);
  const story = new Story(written, { asked, wish, full: Boolean(question) && !asked && !right.length });
  let facts = story.read();
  // Whoever only asks something means a home of somebody else, unless they say that they live there.
  const named = asksSomething(written) && !facts.some(({ field }) => field.startsWith("home_")) ? undefined : clauses(written).filter((part) => !ASKS_FOR.test(part)).map(homeNumberIn).find(Boolean);
  const own = named ?? livesIn(written);
  const number = own ? [{ field: "home_number", value: asNumber(own), quote: own }] : [];
  // With the card filled in, an amount alone can be either rent.
  if (question && !asked && !open.length && !right.length && onlyAnAmount(written)) return number;
  if (asked.startsWith("want_") && sameAsNow(written)) facts = [{ field: asked, value: "same", quote: written.trim() }];
  else for (const one of answersIn(story, right.length ? right : asked ? [asked] : open, right.length > 0)) if (!facts.some(({ field }) => field === one.field)) facts.push(one);
  // An area alone is a wish, in any language, unless there is a "not" in the text or a word about the home now: "Millrace ginge auch".
  const [only] = facts;
  if (facts.length === 1 && !asked && !right.length && /_areas?$/.test(only.field) && story.isBare(only.field)) {
    const home = nowOrNext(written) === "home";
    if (!home && only.field === "home_area" && (written.length > 60 || WITHOUT.test(written) || /\b(?:never|\w+n't)\b/i.test(story.text))) return number;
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
