// The line that the page adds under a visitor's message: which tool fits, what a yes would
// mean now, and how to answer. A small model does what stands first and loses its way among
// many choices, so code picks the line by what it can see in the message. Code only points.
// The model reads the message and decides what to file. docs/MODELS.md has the numbers.

import { saysAlso } from "../lib/also.js";
import { anyWillDo } from "../lib/any-will-do.js";
import { isForIt, saysNot, turnsDown } from "../lib/not.js";
import { aboutPermission, petsIn } from "../lib/pets.js";
import { answersIt } from "../lib/their-words.js";
import { plainAnswer, saysMore, stepsBack } from "../lib/yes-no.js";
import { aboutTopic } from "./about-asks.js";
import { agreesFirst, agreesTo, otherStep, refusesFirst } from "./agrees.js";
import { homesIn } from "./area-names.js";
import { asksSomething, asksWhatIf, asksWhatNext, endsAsking, onlyAsked, onlyDoubts } from "./asking.js";
import { stated } from "./others.js";
import { ANY } from "./filing.js";
import { lawTopic } from "./law.js";
import { putsRight, readPlainly } from "./plain-reader.js";
import { onlyPlaces, placesIn } from "./second-opinion.js";
import { aboutTheStep, ADDS_WORDS, CLEARS, isAtOnce, isSmallTalk, wantsItSimpler } from "./small-talk.js";
import { asksOfRings } from "./ring-talk.js";
import { asksAfterwards, asksTheTable, asksWhatGoes, steppedBack } from "./table-talk.js";
import { isWorry } from "./worries.js";

const SAVE = "call website_save_card with";
const TABLE = "call website_read_table";
/** What a fact can be about. A small model finds more with a few plain words than with "every fact". */
const THINGS = "a pet, a room, stairs, a lift, a garden, an area, money or a date";
/** "This does not work" is no yes, whatever else it may be. */
const NEGATIVE = /\b(?:(?<!\bwhy )not|never|nobody|nothing|cannot|\p{L}+n['’]t)\b/iu;
/** Which tool knows what, for a question in another language. Code may have found no place for it, and a small model forgets the first ones. */
const KNOWS = ": website_what_if if they ask what a small change would open, door_knocker if they want the landlords asked, website_explain_page for this page, whether it is real, how it finds rings and what it costs, website_look_up_rights for the law, or website_read_table for the homes and rings here";
/** Questions about the rent, which a small model takes for one about the law. */
const RENT = /(?<!what if .*)\bpay (?:more|less)\b|\bhow much\b.*\b(?:rent|pay)\b/i;
/** Words about the home that somebody has, and not about one on offer. */
const THEIR_HOME = /\b(?:my|our) (?:rent|home|flat|house|place)\b|\b(?:i|we)(?:['’]ve| (?:(?:now|only|just|already) )?(?:have|live|pay))\b/i;
const CODE = /\b[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}\b/;
const PUT = /^\W*(?:(?:yes|ok(?:ay)?|no|please|then|now|and|so|let['’]s)\W+)*(?:put|propose|take|try|ask)\b/i;
/** "Why would they refuse?" is about the landlord, once everybody has said yes. */
const REFUSES = /\b(?:why|can|could|may|might|would|will|if|suppose)\b.*\b(?:they|he|she|it|(?:the|my) (?:landlord|council))\b.*\b(?:says? no|refuse[sd]?|reject(?:s|ed)?|objects?|declines?|turn(?:s|ed)? (?:it|us|me|this) down)\b/i;
/** "Fine by me, as long as they don't get my name" is a yes once that is answered. */
const CONDITION = /\b(?:(?:as|so) long as|provided|on (?:the |one )?condition)\b/i;
/** "Ask Saint Brigid's whether SB-19 takes four flights" wants a landlord asked, not the table read. */
const ASK_THEM = /(?:^|[,;] |\bplease |\byou (?:please )?)(?:ask|find out from|check with)\b|(?<!\p{L})(?:frage?n?|pregunt\p{L}+|demande[rz]?|chied\p{L}+|pergunt\p{L}+|zapyta\p{L}+|vra(?:ag|gen))(?!\p{L})/iu;

/** True for a message that code can read in any language: a yes, a no, a number, or the names of areas. */
export const saysItself = (message) => !/\p{L}/u.test(message) || onlyPlaces(message) || Boolean(plainAnswer(message) && !saysMore(message));

/** The calls for steps that somebody may ask for while the page offers another one. */
const STEPS = { knock: "door_knocker with this request: Fetch the lists and look for rings.", read: "card_reader with this request: Read the notes.", hand: "go_between with this request: Hand the ring in." };

/** The call that a yes agrees to, in words, up to the end of the sentence. */
export const stepWords = (call) => (call[1] ? call.join(" with this request: ").replace(/(?<![.?!])$/, ".") : `${call[0]}.`);

/** The tools that only look something up. */
export const LOOKS_UP = ["read_table", "what_if", "look_up_rights", "explain_page"];

/** The one tool that a line names, when it names no other, and what it should tell "about": { tool: "explain_page", about: "scams" }. */
export function toolIn(line) {
  const [, tool = "", about = ""] = /^[^:]+: call website_(\w+)(?: with about "(\w+)"[^.]*)?\. Then /.exec(line) ?? [];
  return { tool, about };
}

/**
 * @param {string} message what the visitor wrote
 * @param {{do:string, say:string, field?:string, call?:string[], papers?:boolean, to?:string, ready?:string}} next the page's
 *   next step: its question, the field that it asks for, the call that a yes agrees to,
 *   whether the visitor takes the papers to their landlord themselves, which landlord gets
 *   the ring or has it, and the code of a ring that waits while the page offers one more door
 * @param {{foreign?:string, language?:string, english?:string, last?:string[], turnedDown?:boolean, goesBack?:boolean, namesLandlord?:boolean, looks?:boolean, supposes?:boolean, goesAhead?:boolean, asksTwo?:""|"all"|"one", isNear?:boolean, isMeant?:boolean, isOpen?:boolean, isAnswered?:boolean, isKnown?:(fact:{field:string, value:string}) => boolean}} about
 *   the name of the visitor's language when it is not English, its code, what their model says that
 *   the message means in English, the fields that their last words filled in, whether this
 *   message has just turned down what was on offer, taken something back or named the visitor's
 *   landlord, whether it only looks through the homes on the lists, or tries a wish out, whether it says yes and the page
 *   answers what it asks besides, whether it asks two things and the page can answer "all" of them or "one", whether a
 *   known question comes near it, or the step on offer tells what its few words mean, or the page has no answer to it,
 *   or has one in whichever way, and which facts the card has already
 */
export function pageLine(message, { do: now, say, field, call, papers, to = "", ready = "" }, { foreign = "", language = "en", english = "", last = [], turnedDown = false, goesBack = false, namesLandlord = false, looks = false, supposes = false, goesAhead = false, asksTwo = "", isNear = false, isMeant = false, isOpen = false, isAnswered = false, isKnown = () => false } = {}) {
  /** What our patterns for English can read. Without a translation they still know a number, or the name of an area. */
  const said = english || message;
  const isEnglish = !foreign || Boolean(english);
  const cardIsOpen = now === "card";
  const facts = readPlainly(said, say, last);
  /** What the card does not say yet. While it is open, an answer may well say something once more. */
  const news = cardIsOpen ? facts : facts.filter((one) => !isKnown(one));
  const names = [...new Set(facts.map((one) => one.field))].join(" and ");
  // An agent has to copy the visitor's own words, so it does not get to see those of a translation.
  const quotes = english ? "" : `: ${facts.map((one) => `“${one.quote}”`).join(", ")}`;
  const asks = endsAsking(message) || (isEnglish && asksSomething(said));
  const onlyAsks = asks && !/[.!;。]\s/.test(message);
  /** The facts that somebody states. In "Is SB-30 on the ground floor?" nobody states any. */
  const told = !asks || !isEnglish ? facts : cardIsOpen ? facts.filter((one) => THEIR_HOME.test(said) || !onlyAsked(said, one.quote) || (one.field === field && onlyDoubts(said, one.quote))) : stated(said, news);
  const inParts = /[,;\n]|[.!] /.test(message);

  const then = foreign ? `Then translate all its sentences into ${foreign}. Write ${foreign} only.` : "Then repeat all its sentences.";
  const step = call && stepWords(call);
  const story = said.length > 140
    ? `The visitor describes their home and wishes here: ${SAVE} every fact. ${then}`
    : `The visitor describes their home, household or wishes here: ${SAVE} every fact they state, and with nothing else. If they state none, ${TABLE}. ${then}`;

  // "Put ring K7PQ-2MX4 to everyone" is what the button says, and what somebody says who comes back to a ring.
  const ring = PUT.test(message) && CODE.exec(message)?.[0];
  if (ring) return `The visitor wants ring ${ring} put to everyone: call go_between with this request: Put ring ${ring} to everyone. ${then}`;
  // "Just show me two beds in Canalside" is no wish for the card.
  if (looks) return `The visitor looks through the homes on the lists: ${TABLE}. ${then}`;
  // In "go back to the first one, Harbour is better for me" nobody states a wish.
  if (goesBack) return `The visitor wants to see something else: ${TABLE}. ${then}`;
  if (namesLandlord && !facts.length) return `The visitor names their landlord: ${TABLE}. ${then}`;
  if (turnedDown) {
    // "I don't like this ring, we need three bedrooms" tells a fact too. "The rent of £505 is too much" is about the ring.
    const theirs = [...new Set(facts.map((one) => one.field))].filter((name) => !name.startsWith("home_") || THEIR_HOME.test(said));
    return theirs.length ? `The visitor turns the last offer down and says something of their own: ${SAVE} ${theirs.join(" and ")}. ${then}` : `The visitor wants to see something else: ${TABLE}. ${then}`;
  }
  if (supposes || (isEnglish && facts.length < 4 && asksWhatIf(said))) return `The visitor asks what a small change would open: call website_what_if. ${then}`;
  // "Sorry, 3" is about what they said before, whatever the page has asked since.
  const right = putsRight(said, last, cardIsOpen).filter((name) => facts.some((one) => one.field === name));
  if (right.length) return `The visitor puts right what they said last: ${SAVE} ${right.join(" and ")}. ${then}`;
  // "Yes please. How long do they have to answer?" The answer goes along with what comes of the yes.
  if (goesAhead && call && !told.length) return `The visitor says yes to the last question: call ${step} ${then}`;
  if (asksTwo && !told.length) return `The visitor asks two things, and the page has an answer to ${asksTwo === "all" ? "each" : "one"}: ${TABLE}. ${then}`;
  // Once a landlord has the ring, "When will I hear?" is about that one, and no longer about landlords.
  // "What if they are slow?" is about the landlord too, as soon as everybody has said yes.
  const after = to && !papers && isEnglish && !told.length && !homesIn(message).length ? asksAfterwards(said, to) : "";
  if (after && now === "done" && ((asks && !isAtOnce(said)) || stepsBack(said) || steppedBack(said))) return `The visitor asks about the ring that they have handed in: ${TABLE}. ${then}`;
  // "What does that mean?" is then about what comes next, because nothing is on offer any more.
  if (now === "done" && isEnglish && !told.length && wantsItSimpler(said)) return `The visitor asks what comes next: ${TABLE}. ${then}`;
  if (now === "hand_in" && isEnglish && asks && !told.length && asksWhatGoes(said, to)) return `The visitor asks what goes to their landlord: ${TABLE}. ${then}`;
  // Some questions have an answer of their own, and one of their words would lead to the law or to a topic: "How long does that take?"
  const besides = isEnglish && !told.length && facts.length < 3 && !homesIn(said).length;
  const known = `The page has an answer to this: ${TABLE}. ${then}`;
  // "Put in that we'd like to move in April" is meant for papers that everybody has signed. On the card it would undo all their yeses.
  if (now === "hand_in" && isEnglish && ADDS_WORDS.test(said)) return `The visitor wants to add something to the signed papers: ${TABLE}. ${then}`;
  // "Please do, and translate any that aren't in English" and "Worth a shot. And someone tell Tomasz no hard feelings" agree first of all.
  const agreed = Boolean(call) && isEnglish && !news.length && !CONDITION.test(said) && ((facts.length ? agreesFirst : agreesTo)(said, say) || (isOpen && agreesFirst(said, say, true)));
  if (besides && (aboutTheStep(said, say, cardIsOpen) || (!agreed && (isAtOnce(said) || CLEARS.test(said) || isMeant || (isNear && asks))))) return known;
  if (besides && asks && ["propose", "hand_in", "done"].includes(now) && asksOfRings(said)) return `The visitor asks about the rings on the table: ${TABLE}. ${then}`;
  // "OK, read the notes" while a ring is on offer is no yes to the ring.
  const order = isEnglish && !facts.length && otherStep(said, say);
  const ordered = order === "put" ? ready && `go_between with this request: Put ring ${ready} to everyone.` : STEPS[order];
  if (ordered) return `The visitor asks for another step than the one on offer: call ${ordered} ${then}`;
  // Three facts or more: somebody describes a home, whatever they ask besides.
  const law = after === "silence" ? "time" : facts.length < 3 && (lawTopic(said) || (to && isEnglish && asks && REFUSES.test(said) ? "grounds" : ""));
  if (law) return `The visitor asks about the law: call website_look_up_rights with about "${law}", and with the country they name, or else England. ${then}`;
  // The patterns for that are English, and in Italian "scale" are stairs. So a longer text in
  // another language that asks nothing is somebody's story.
  const tells = !isEnglish && cardIsOpen && !asks && said.length > 60;
  // "What do I do now?" is about how a swap goes only as long as the page still asks for the card.
  const goesOn = !cardIsOpen && isEnglish && asksWhatNext(said);
  const topic = told.length || tells || goesOn || agreed ? "" : aboutTopic(said);
  if (topic) return `The visitor asks about this page: call website_explain_page with about "${topic}". ${then}`;
  // Code sees which area a message in another language names. Whether they want to live there, it can only guess.
  const places = foreign && (!cardIsOpen || field === "want_areas") && facts.every((one) => one.field === "want_areas") ? placesIn(message).map((name) => `“${name}”`).join(" or ") : "";
  // "Canalside" and "Hill ou Harbour" name what the page has asked for, and nothing else.
  if (places && field === "want_areas" && !saysNot(message) && onlyPlaces(message)) return `The visitor names where they would live: ${SAVE} want_areas ${places}. ${then}`;
  if (places && turnsDown(message)) return `The visitor turns ${places} down here: ${SAVE} not_areas ${places}. Only if they do want to live there, fill in want_areas ${places} instead. ${then}`;
  if (places && isForIt(message)) return `The visitor would live in ${places} here: ${SAVE} want_areas ${places}. Only if they turn it down, fill in not_areas ${places} instead. ${then}`;
  if (places && saysAlso(message, language) && !saysNot(message)) return `The visitor names one more area here: ${SAVE} want_areas ${places}. ${then}`;
  if (places) return `The visitor changes their wishes here: ${SAVE} not_areas ${places} if they do not want to live there, or with want_areas ${places} if they do. ${then}`;
  // A plain yes, no or "what now?" can only be about the step on offer. In "Nie mamy psa" a fact comes with the no.
  const answer = agreed ? "yes" : (!facts.length && (plainAnswer(message) || plainAnswer(said))) || (isEnglish && !news.length && refusesFirst(said) ? "no" : "");
  if (answer === "next" || (isEnglish && !told.length && asksWhatNext(said))) return `The visitor asks what comes next: ${TABLE}. ${then}`;
  if (call && answer && !(foreign && saysMore(message))) return `The visitor says ${answer} to the last question: call ${answer === "yes" ? step : "website_read_table."} ${then}`;
  if (besides && asks && !(cardIsOpen && facts.length) && (isSmallTalk(said) || isWorry(said))) return known;
  if (cardIsOpen && said.length > 60 && !onlyAsks && (foreign || !asks || told.length)) return story;
  if (asks && !told.length && isEnglish && !homesIn(message).length && asksTheTable(said)) return `The visitor asks about the homes, the rings, the answers or their card here: ${TABLE}. ${then}`;
  if (asks && RENT.test(said)) return `The visitor asks about a rent: ${TABLE}. ${then}`;
  if (homesIn(message).length && facts.length < 3) {
    if (ASK_THEM.test(message) || ASK_THEM.test(said)) return `The visitor wants a landlord asked about a home: call go_between with their question. ${then}`;
    if (onlyAsks || !told.length) return `The visitor asks about a home: ${TABLE}, or go_between if they want a landlord asked. ${then}`;
  }
  if (isAnswered && asks && !told.length) return known;
  // No word about the next step here: a small model takes it for the answer to any question.
  if ((asks && !told.length) || (onlyAsks && !isEnglish)) return `${english ? `The visitor asks: “${english}” ` : ""}Do not answer from memory. Call the one tool that knows${foreign ? KNOWS : ""}. ${then}`;
  // "Nie mamy psa" and "У нас є кіт". What a landlord allows has other words.
  if (foreign && !facts.length && !/[.!;\n] ?\p{L}/u.test(message) && message.length < 80 && petsIn(message) && !aboutPermission(message)) return `The visitor says here whether they have a pet: ${SAVE} want_pets. ${then}`;
  if (!cardIsOpen) {
    const fits = "Otherwise call the one tool that fits.";
    // "Put the Harbour down as well, would you?"
    if (isEnglish && facts.length && facts.every((one) => one.field === "want_areas") && saysAlso(said) && !saysNot(said) && !NEGATIVE.test(said)) return `The visitor names one more area here: ${SAVE} want_areas ${facts.map((one) => `“${one.quote}”`).join(" or ")}. ${then}`;
    if (facts.length) return `The visitor seems to state a fact about themselves${quotes}. If so, ${SAVE} ${names}.${call ? ` If they agree to the last question, call ${step}` : ""} ${fits} ${then}`;
    if (foreign && saysNot(message)) return `The visitor says here what they do not have, do not need or cannot do: ${SAVE} it. It can be about a person, ${THINGS}. ${then}`;
    // A small model takes the reader's step for the answer to anything, when its whole request stands here.
    const agrees = call ? `If it says yes to the last question, call ${now === "read" ? `${call[0]}.` : step} If it says no or wait, ${TABLE}. ${fits}` : fits;
    return `If the message tells something new about the visitor, such as a person, a baby, ${THINGS}, ${SAVE} it. ${call && NEGATIVE.test(said) ? `Otherwise ${TABLE}.` : agrees} ${then}`;
  }
  // The page has asked for one field, and this is a short message.
  const answers = `The visitor answers the question “${say}” here`;
  if (facts.some((one) => one.field === field)) {
    if (inParts) return `${answers}, and says more: ${SAVE} ${field} and every other fact they state. ${then}`;
    // "I have a three bed house and want to downsize to a one bed" is one sentence, and tells two things.
    const topic = (name) => name.replace(/_(?:min|max|ok)$/, "");
    return facts.some((one) => topic(one.field) !== topic(field)) ? `${answers}, and says more: ${SAVE} ${names}. ${then}` : `${answers}: ${SAVE} ${field}. ${then}`;
  }
  // "Me da igual" is an answer, and a small model takes it for none.
  if (ANY[field] && (anyWillDo(message) || anyWillDo(said))) return `${answers}, and any will do: ${SAVE} ${field} “${ANY[field]}”. ${then}`;
  if (inParts) return story;
  if (foreign && answersIt(field, message)) return `${answers}: ${SAVE} ${field}. ${then}`;
  if (facts.length) return `The visitor states a fact here${quotes}. So ${SAVE} ${names}. ${then}`;
  return `${answers}: ${SAVE} ${field}. If it is no answer, ${TABLE}. ${then}`;
}
