// Everything the page knows: the visitor's card, the lists that came in, what the notes
// say, the rings, and who has said yes. The page draws it, the agents change it through
// website actions, and nothing in here talks to a model or to another site.

import { areaKey } from "../lib/areas.js";
import { checkMove, MOST_RINGS, RingFinder } from "../lib/ring-finder.js";
import { dayWords, today, toDate } from "../lib/dates.js";
import { count, countWord } from "../lib/numbers.js";
import { accessWords, bedWords, blankCard, cardProblems, copyCard, fromTable, homeLine, homeWords, isHomeNumber, leftOpen, LONGEST_LIST, NO_NUMBER, openIn, openQuestions, parseValue, readField, SOFT_TOPICS, wantsLine, writeField } from "../lib/swap-card.js";
import { checkFacts, checkWarnings, NO_SENSE, plainWarnings, warningWords } from "../lib/quotes.js";
import { isLanguage, languageName, languageOf } from "../lib/language.js";
import { flightsTo } from "../lib/their-words.js";
import { plainAnswer, stepsBack, undoes, wantsAnother, wantsBack } from "../lib/yes-no.js";
import { makeSigner, moveTerms, ringCode, signYes, checkPapers } from "../lib/ring-terms.js";
import { ABOUT } from "./about.js";
import { agreesFirst, askedWithYes, goesOnAfter, refusesFirst } from "./agrees.js";
import { homesIn, learnDesk } from "./area-names.js";
import { asAsked, asksSomething, asksWhatNext, questionsIn, sentences } from "./asking.js";
import { Filing, withLift } from "./filing.js";
import { homesLike } from "./homes-like.js";
import { landlordNamed, SOMEBODY_ELSE } from "./landlords.js";
import { lawTopic } from "./law.js";
import { bare } from "./nearby.js";
import { isLeast, OR_MORE } from "./next-size.js";
import { itsAnswer } from "./own-words.js";
import { LOOKS_UP, pageLine, saysItself, stepWords, toolIn } from "./page-line.js";
import { noted } from "./noted.js";
import { livesIn, namesOwnHome, readPlainly } from "./plain-reader.js";
import { readBetter, readValue, wordsFor } from "./second-opinion.js";
import { inShort } from "./short-words.js";
import { aboutTheStep, doorsToChoose, isAllOfIt, isAtOnce, wantsItSimpler } from "./small-talk.js";
import { ofNextHome, outcome, supposed } from "./what-if.js";
import { anyDay, bothEnds, moreDays } from "./when.js";
import { answerTo, besides, inAWord, NO_ANSWER, toEach, withYes } from "./several.js";
import { tableFacts } from "./table-facts.js";
import { asksForDays, asksOfSomeHome, ownAnswer, steppedBack } from "./table-talk.js";
import { isVague, isWorry } from "./worries.js";

/** The runtime lets one message reach this many other sites. */
const DOORS_AT_ONCE = 4;
/** It stops a message after 90 seconds. The last ones are for saying what came out. */
const TIME_FOR_ONE_MESSAGE = 85_000;
/** The page takes this many notes from one list, and LONGEST_LIST homes. A note could still fit any home, so every one makes the search longer. */
const MOST_NOTES = 300;
/** Why a fact from a note is left out: the landlord or the union has said something else about the same home. */
export const LISTED = "The desk's list says something else.";
/** Words of somebody who wants to know something. */
const ASKS = /[?？؟]\s*$|^\W*(?:how|what|why|who|where|when|which|is|are|can|could|do|does|did|will|would|tell|show|explain)\b/i;
/**
 * How close a known question has to come (nearby.js). The page answers the closest one when it
 * is so far ahead of all others. The page's own patterns know most of the short questions, so
 * against their answer a short one needs a longer lead. Below FOR_SURE the page offers the next
 * ones too. FAR is too far to be offered at all, and from CLOSE on a known question casts doubt
 * on another answer. scripts/try-nearby.mjs shows what these numbers do.
 */
const STANDS_OUT = 0.05;
/** A topic is a broad answer. The patterns that go before everything else are close ones, and most short questions have a pattern. */
const leadOver = (own, message) => {
  const words = bare(message).split(" ").length;
  return words < 7 || isAtOnce(message) || isWorry(message) ? 0.1 : TOPICS.has(own) ? 0.03 : words < 9 ? 0.06 : STANDS_OUT;
};
const TOPICS = new Set(Object.values(ABOUT));
/** A message with more letters tells something, and asks for no answer of that kind. */
const A_STORY = 140;
/** So many milliseconds a message waits for the known questions. */
const A_MOMENT = 1500;
const FOR_SURE = 0.08;
const FAR = 0.1;
const CLOSE = 0.25;
/** What somebody would live with as well. "We also need a third bedroom" is no such thing. */
const WOULD_DO = /^(?!.*\b(?:need|want|must|has to|have to|(?:make|change) (?:it|that)|m(?:ight|ay) as well|only|instead|rather)\b).*\b(?:do|fine|ok(?:ay)?|all ?right|manage|cope|take|accept|consider|works?|good|great|possible|enough|suits?|live with)\b/i;
/** "Two bedrooms" is one wish, although the card has a line for the fewest and one for the most. */
const OTHER_END = { want_beds_min: "want_beds_max", want_beds_max: "want_beds_min" };
/** The rooms to sleep in that a household needs, by its own wish. A studio has one. */
const roomsFor = ({ bedsMin }) => (bedsMin === null ? null : Math.max(1, bedsMin));
/** What tells one offer from another: a ring by its homes, a question by whom it asks about what. */
const offerKey = ({ id, question }) => (question ? `${question.home} ${question.topic}` : id);
/** What a home is like that a changed wish rules out, for "Ring X no longer fits, because …". */
const NO_LONGER = {
  beds: ({ beds }) => `has ${bedWords(beds)}`,
  stairs: ({ stairs, lift }) => (lift ? "has a lift, and you want none" : `is ${count(stairs, "flight of stairs", "flights of stairs")} up, without a lift`),
  area: ({ area }, areas) => `is in ${areas[area] ?? area}`,
  rent: ({ rent }) => `costs £${rent} a month`,
  pets: () => "allows no pets",
  outdoor: () => "has no balcony or garden",
  rules: () => "has a landlord whose rules for a swap do not allow it",
};
const list = new Intl.ListFormat("en-GB", { type: "conjunction" });
const either = new Intl.ListFormat("en-GB", { type: "disjunction" });

export class Notebook extends EventTarget {
  /** The visitor's own model, or "" while the demo voice answers. */
  model = "";

  /** @param {{desks:object, areas:object, cast:object, pause?:Function}} parts */
  constructor({ desks, areas, cast, laws = [], pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); }) }) {
    super();
    this.desks = desks;
    this.areas = areas;
    this.reading = { areas, reread: readValue, correct: readBetter, witness: wordsFor };
    this.cast = cast;
    this.laws = laws;
    this.pause = pause;
    /** The visitor's own model, or "" for the demo voice, and whether it runs on their computer. The page sets both before each message. */
    this.model = "";
    this.modelIsLocal = false;
    /** What the visitor has read about this page, and whether they have just asked about it. */
    this.explained = new Set();
    this.curious = false;
    /** The index of the questions that the page knows, once it has come in (nearby.js), what waits for it until then, and what it finds for the last message. */
    this.known = null;
    this.knownSoon = null;
    this.near = null;
    this.supposes = null;
    /** Whether the page has asked for the visitor's home. */
    this.invited = false;
    this.begin();
  }

  /** Start again with an empty card. */
  begin(who = "") {
    this.who = who;
    this.language = "en";
    this.card = blankCard(NO_NUMBER);
    this.card.mine = true;
    /** The landlord that somebody names whose home has no number. */
    this.whose = "";
    this.facts = [];
    /** All that the visitor has written, and the field that the page had asked them for when the last message came. */
    this.said = [];
    this.asks = undefined;
    /** Every message of the conversation, those of a pressed button too, and the last one. */
    this.messages = new Set();
    this.message = "";
    /** The last message in English when it came in another language, the facts that code hears in it, and what it has put on the card. */
    this.english = "";
    this.heard = [];
    this.filed = new Map();
    /** True once somebody has said that no day matters to them. */
    this.anyDay = false;
    /** What the page had asked before the last message came, and what it says when that one asks two things, looks through the lists, or asks something together with a yes. */
    this.before = { offer: "", isCard: true };
    /** The one tool that the page's line for that message names (see page-line.js). */
    this.pointedAt = { tool: "", about: "" };
    this.toEach = null;
    this.look = "";
    this.beside = "";
    this.lists = new Map();
    this.asked = new Set();
    this.round = Object.values(this.desks);
    this.notes = new Map();
    this.pile = [];
    this.adverts = [];
    this.answers = [];
    this.gone = new Set();
    /** Who has said no to a ring, with their home and their words. */
    this.noes = [];
    /** The fields that the visitor's last message filled in, and what they have turned down: rings with their codes, and questions to a landlord. */
    this.lastNoted = [];
    /** What the card said before the last message changed it, as long as nothing has followed from that. */
    this.earlier = null;
    this.turnedDown = new Map();
    /** What this message has set aside, or brought back, in a sentence. */
    this.justDown = "";
    /** What a change to the card has done to the yeses that were already there, in a sentence. */
    this.effect = "";
    this.rings = [];
    /** The ring that the page has offered last, with its code. */
    this.offered = null;
    this.aside = [];
    this.nearly = [];
    this.unasked = [];
    this.toRead = [];
    this.mended = null;
    this.ideas = null;
    this.papers = null;
    /** Signed papers that a change to the card has made useless. Changing it back makes them good again. */
    this.former = null;
    this.receipt = null;
    /** The ring that the visitor's landlord has, as its link carries it, and whether it still says what the card says. */
    this.handedIn = null;
    this.stands = false;
    /** The names of the sites to which something has gone, once for each message. */
    this.sent = [];
    this.signers = new Map();
    this.finder = null;
    this.changed("begin");
  }

  /** What the visitor has said about themselves, where something has gone, the ring that their landlord has, and the doors that they have added, for keep-card.js. */
  remember() {
    const { who, language, card, facts, said, sent, receipt, handedIn } = this;
    return { who, language, card, facts, said, sent, receipt, handedIn, doors: Object.values(this.desks).filter((desk) => desk.slugs).map(({ url }) => url) };
  }

  /** Go on with a card that `remember` has given away before. */
  recall({ who, language, card, facts, said, sent = [], receipt = null, handedIn = null }) {
    this.begin(who);
    Object.assign(this, { language, facts, said, sent, receipt, handedIn, card: { ...this.card, ...card } });
    this.stands = Boolean(handedIn) && this.isStill(handedIn);
    if (this.card.id === NO_NUMBER) this.whose = this.card.desk;
    this.refresh();
    this.changed("card");
  }

  changed(what, detail) {
    if (["list", "proposed", "answer", "receipt"].includes(what)) this.earlier = null;
    this.dispatchEvent(new CustomEvent("change", { detail: { what, ...detail } }));
  }

  // --- The visitor's card -------------------------------------------------------------

  /**
   * Remember the visitor's own words, which every fact on their card must come from. A
   * sentence that the page has written for them counts too when they press its button, but
   * it does not show which language they speak.
   */
  hear(text, typed = true) {
    this.said.push(text);
    this.asks = this.gaps()[0]?.field;
    this.turnTo(asAsked(text));
    if (typed) this.language = languageOf(text, this.language);
  }

  /** Begin with a new message. What the one before has filed, set aside or done counts for that one alone. */
  turnTo(message) {
    this.message = message;
    this.messages.add(message);
    this.curious = false;
    this.askedAgain = false;
    this.sentOn = false;
    this.remindedOnce = false;
    this.filed = new Map();
    this.english = "";
    this.heard = [];
    this.justDown = "";
    this.effect = "";
  }

  /** The name of the visitor's language when it is not English, or "". */
  get foreign() {
    return this.language === "en" ? "" : languageName(this.language);
  }

  /**
   * File facts on the visitor's card, and the areas that they turn down. A fact without the
   * visitor's own words is dropped, and so is a home number that they never wrote, or only
   * asked about.
   */
  saveCard(facts = [], homeNumber = "", notAreas = undefined) {
    const written = String(homeNumber).trim().toUpperCase();
    const number = isHomeNumber(written) && this.said.some((text) => namesOwnHome(text, written, !this.foreign && this.card.id !== NO_NUMBER)) ? written : "";
    // A small model now and then writes "Northgate" where the number belongs.
    const place = written && !number && !facts.some((one) => one.field === "home_area") ? [{ field: "home_area", value: written, quote: written }] : [];
    // A reader may need two calls for one message. What the first one has told is sorted once more with the rest.
    const before = [...this.filed.values()].filter((one) => one.value !== null && !facts.some(({ field }) => field === one.field));
    const sorted = new Filing(this, this.asks).sort([...facts, ...place], notAreas, Boolean(written) && !number, before);
    const { dropped, adds, translated } = sorted;
    const same = (one) => before.some(({ field, value, quote }) => field === one.field && quote === one.quote && String(value) === String(one.value));
    const told = [...sorted.kept.filter((one) => !same(one)), ...before.filter(({ field }) => sorted.copies.includes(field)).map((one) => ({ ...one, value: null }))];
    const widens = adds && !/\bonly\b/i.test(this.said.at(-1) ?? "");
    const { facts: kept, leaps } = widens ? moreDays(this.card, bothEnds(told, this.heard)) : { facts: told };
    if (kept.length || number) this.earlier ??= this.asItIs;
    if (number) this.nameHome(number);
    const { areas, bedsMin, bedsMax } = this.card.wants;
    // "One bedroom would do too" leaves the two that they asked for as good as before.
    const loosens = adds && !this.foreign && bedsMin !== null && WOULD_DO.test(this.said.at(-1) ?? "");
    for (const { field, value, quote } of kept) {
      // "We'd take Millrace too" adds an area to the others. It does not replace them.
      // Whoever would move anywhere still would.
      const more = adds && field === "want_areas" && areas && value;
      const beds = { want_beds_min: Math.min(bedsMin, value), want_beds_max: Math.max(bedsMax ?? bedsMin, value) }[field];
      writeField(this.card, field, loosens && beds !== undefined && value !== null ? beds : !more ? value : areas.length && value.length ? [...new Set([...areas, ...value])] : []);
      this.facts = [...this.facts.filter((one) => one.field !== field), ...(value === null ? [] : [{ field, value, quote }])];
    }
    this.giveWay(kept.map((one) => one.field));
    if (!loosens) this.openEnd(kept);
    this.fillGaps();
    if (leaps) this.justDown = "A card holds one stretch of time, so that takes in the days in between.";
    if (kept.length) this.lastNoted = kept.map((one) => one.field);
    if (kept.length || number) this.cardChanged();
    // A reader that translates what it should copy gets one more try.
    const again = this.askedAgain ? [] : translated;
    this.askedAgain ||= again.length > 0;
    for (const fact of kept) { if (fact.value === null && fact.field !== "want_areas") this.filed.delete(fact.field); else this.filed.set(fact.field, fact); }
    return { kept, dropped, number, again, missing: again.length ? [] : this.leftOut(new Set([...(this.foreign ? [] : facts.map((one) => one.field)), ...(widens ? ["move_from", "move_to"] : [])])) };
  }

  /** The card as it is now, for somebody who takes their next words back. */
  get asItIs() {
    return { card: copyCard(this.card), facts: this.facts, whose: this.whose };
  }

  /** Take back what the message before this one has put on the card. */
  undo(earlier) {
    const { card, facts } = earlier;
    const taken = this.lastNoted;
    Object.assign(this, { ...earlier, lastNoted: [], offered: null });
    this.cardChanged();
    const again = noted(taken.filter((field) => readField(card, field) !== null).map((field) => ({ field, quote: facts.find((one) => one.field === field)?.quote })), card, this.areas);
    this.justDown = `All right, I took that back.${again ? ` ${again}` : ""}${this.effect && ` ${this.effect}`}`;
  }

  /**
   * The fields of which the last message says something, as far as code can hear it in English,
   * and which nobody has filled in. An agent hears of them once: a small model finds most facts
   * of a long message at its first look, and the others when somebody names them. It still has
   * to find the visitor's own words for them. `tried` are the fields that it need not try again.
   */
  leftOut(tried) {
    if (this.remindedOnce) return [];
    this.remindedOnce = true;
    const isKnown = (one) => this.filed.has(one.field) || this.filed.has(OTHER_END[one.field]) || this.isOnCard(one);
    const missing = new Set(this.heard.filter((one) => one.field !== "home_number" && !tried.has(one.field) && !isKnown(one)).map((one) => one.field));
    if (missing.has("want_beds_min")) missing.delete(OTHER_END.want_beds_min);
    return [...missing];
  }

  /** True when the card says this already. */
  isOnCard({ field, value }) {
    return field === "home_number" ? this.card.id === value : String(readField(this.card, field)) === String(parseValue(field, String(value), this.areas));
  }

  /** Give the visitor's home its number, and see whose home that is. */
  nameHome(number) {
    this.card.id = number;
    this.card.desk = (number === NO_NUMBER ? this.whose : Object.values(this.desks).find((desk) => this.speaksFor(desk, number))?.key) || "";
  }

  /** Take in who the landlord of a home without a number is. A number tells that by itself. */
  nameLandlord({ key, name }) {
    if (this.card.id !== NO_NUMBER || this.whose === key) return;
    this.earlier ??= this.asItIs;
    this.lastNoted = [];
    this.whose = key;
    this.card.desk = key;
    this.justDown = `All right, your landlord is ${name}.`;
    this.cardChanged();
  }

  /** The visitor's home as the others see it. They say yes to exactly this. */
  get myHome() {
    const { id, home } = this.card;
    return JSON.stringify({ id, home });
  }

  /**
   * Work everything out again after the card has changed. The others have said yes to the
   * visitor's home as it was, and to one exact move each. A change that touches neither, such
   * as a higher limit for the rent, leaves every yes as it is.
   */
  cardChanged(byHand = false) {
    const { receipt, handedIn, stands } = this;
    const papers = this.papers ?? (this.former?.mine === this.myHome ? this.former : null);
    this.papers = papers;
    this.refresh();
    const holds = papers && papers.mine === this.myHome && (papers.broken || this.stillFits(papers.ring));
    if (papers) this.former = papers.sealed && !holds ? papers : null;
    if (papers && !holds) { this.papers = null; this.refresh(); }
    this.stands = Boolean(handedIn) && this.isStill(handedIn);
    const isOffered = ({ id }) => this.talkedOf.some((ring) => ring.id === id);
    if (stands && !this.stands) this.effect = `The ring that ${receipt.name} has still says what your card said before, so tell them about it.`;
    else if (papers && !holds) this.effect = isOffered(papers.ring) ? "The others said yes to what your card said before, so they have to be asked again." : this.whyGone(papers);
    else if (papers?.sealed) this.effect = "The ring still fits, so every yes still counts.";
    else if (!papers && this.offered && !isOffered(this.offered.ring)) this.effect = this.whyGone(this.offered);
    this.changed("card", { byHand });
  }

  /** Why the ring that was on offer no longer fits, now that the card says something else. */
  whyGone({ ring: { moves, window }, code }) {
    const { id, from, to } = this.card;
    const mine = moves.find((move) => move.from === id);
    const next = moves.find((move) => move.to === id);
    const target = this.cardOf(mine?.to);
    if (!target) return "";
    this.offered = null;
    const fails = (mover, home) => checkMove(mover, home, this.lists.get(home.desk)?.rules).find(({ ok }) => ok === false)?.topic;
    const topic = fails(this.card, target);
    const why = topic ? `${mine.to} ${NO_LONGER[topic](target.home, this.areas)}`
      : (from && from > window.from) || (to && to < window.to) ? "the others cannot move on your new dates"
        : fails(this.cardOf(next.from), this.card) ? `${next.from} would not take your home as it is now` : "";
    return `Ring ${code} no longer fits${why && `, because ${why}`}.`;
  }

  /** Does the visitor's own move in this ring still suit them, on its dates? The ring that a landlord has says what its `homes` are like. */
  stillFits({ moves, window }, homes = null) {
    const { id, from, to } = this.card;
    const move = moves.find((one) => one.from === id);
    if (!move || (from && from > window.from) || (to && to < window.to)) return false;
    if (!homes) return this.finder.movesOf(this.finder.index.get(id)).some((one) => one.kind === "ready" && this.finder.cards[one.to].id === move.to);
    // After a reload the lists are gone, and when they are back, no note has been read again.
    // A door that the visitor has added comes back later, and its house rules with it.
    const target = homes.find((one) => one.id === move.to);
    const { rules } = this.desks[target?.desk] ?? {};
    return Boolean(target) && checkMove(this.card, target, rules).every(({ topic, ok }) => ok || (topic === "rules" && !rules));
  }

  /** Does the ring that the landlord has still say what the card says? */
  isStill({ ring, homes }) {
    const mine = homes.find((one) => one.id === this.card.id);
    return Boolean(mine) && JSON.stringify({ id: mine.id, home: mine.home }) === this.myHome && this.stillFits(ring, homes);
  }

  /** "On second thoughts, at least two bedrooms", from somebody who wanted one: the other end of the wish goes, and does not stand against the new one. */
  giveWay(told) {
    const { wants } = this.card;
    if (wants.bedsMin === null || wants.bedsMax === null || wants.bedsMin <= wants.bedsMax) return;
    const [field, ...more] = told.filter((one) => OTHER_END[one]);
    if (!field) return;
    // Told together, the fewest count: small models take the most from the home that somebody has.
    const other = more.length ? "want_beds_max" : OTHER_END[field];
    writeField(this.card, other, null);
    this.facts = this.facts.filter((one) => one.field !== other);
    this.filed.delete(other);
  }

  /** Whoever has just said the fewest bedrooms and never the most gets no most from an earlier answer. "At least two" leaves it open. */
  openEnd(kept) {
    const least = kept.find(({ field }) => field === "want_beds_min");
    if (!least || least.value === null || this.facts.some(({ field }) => field === "want_beds_max")) return;
    this.card.wants.bedsMax = isLeast(least.quote, this.said.at(-1) ?? "") ? OR_MORE : null;
  }

  /** What follows from the card, when the visitor left it out. */
  fillGaps() {
    const { wants, household } = this.card;
    Notebook.complete(this.card);
    if (household.rooms === null) household.rooms = roomsFor(wants);
  }

  /** What anybody may conclude from a card that leaves something out. */
  static complete({ home, wants }) {
    if (home.lift) home.stairs = 0;
    if (home.stairs !== null && home.lift === null) home.lift = false;
    if (wants.bedsMin !== null && wants.bedsMax === null) wants.bedsMax = wants.bedsMin;
    if (wants.bedsMax !== null && wants.bedsMin === null) wants.bedsMin = wants.bedsMax;
    if (wants.liftOk === null && wants.stairsMax !== null) wants.liftOk = true;
  }

  /** Set one field by hand, from the form on the page. */
  setField(field, raw) {
    const value = raw === "" ? null : parseValue(field, raw, this.areas);
    if (value === undefined) return false;
    writeField(this.card, field, value);
    this.facts = [...this.facts.filter((one) => one.field !== field), ...(value === null ? [] : [{ field, value, quote: "" }])];
    this.fillGaps();
    this.lastNoted = [field];
    this.earlier = null;
    this.effect = "";
    this.cardChanged(true);
    return true;
  }

  /** The same for the number of the home. Without one the card still works, but the page does not know the landlord. */
  setNumber(raw) {
    const number = String(raw).trim().toUpperCase().replace(/^([A-Z]{1,4}) ?(?=\d)/, "$1-");
    if (number && !isHomeNumber(number)) return false;
    this.nameHome(number || NO_NUMBER);
    this.earlier = null;
    this.effect = "";
    this.cardChanged(true);
    return true;
  }

  /** Questions still open before a search makes sense, each with the field it asks for. */
  gaps() {
    const { wants, from, to } = this.card;
    // Only the areas of the lists can be matched, so the question names them.
    const open = openQuestions(this.card).map(({ field, ask }) => ({ field, ask: /_areas?$/.test(field) ? `${ask} The areas are ${list.format(Object.values(this.areas))}.` : ask }));
    if (wants.bedsMin !== null && wants.bedsMax !== null && wants.bedsMin > wants.bedsMax) open.push({ field: "want_beds_max", ask: "The fewest bedrooms is more than the most bedrooms. How many would you take at most?" });
    if (from && to && from > to) open.push({ field: "move_to", ask: "The first moving day is after the last one. Until when could you move?" });
    return open;
  }

  // --- The doors and their lists --------------------------------------------------------

  /**
   * One more landlord's desk (see doors.js). An area with the same printed name is the same
   * place, whatever short word the desk's own files use for it.
   */
  addDesk(desk) {
    const ours = new Map(Object.entries(this.areas).map(([slug, label]) => [areaKey(label), slug]));
    const slugs = Object.fromEntries(Object.entries(desk.areas).map(([slug, label]) => [slug, ours.get(areaKey(label)) ?? (Object.hasOwn(this.areas, slug) ? `${desk.key}_${slug}` : slug)]));
    for (const [slug, label] of Object.entries(desk.areas)) this.areas[slugs[slug]] ??= label;
    this.desks[desk.key] = { ...desk, slugs };
    learnDesk(desk);
    // Somebody may have named their home before their landlord had a door here.
    const number = this.card.id === NO_NUMBER ? this.said.map(livesIn).find(Boolean) : this.card.id;
    if (number && !this.card.desk) this.nameHome(number);
    this.changed("desk", { key: desk.key });
  }

  /** The doors to knock on now. Ones that the visitor has not been asked about go first, then closed ones, then all again. */
  get doors() {
    const all = Object.values(this.desks);
    const fresh = all.filter(({ key }) => !this.asked.has(key));
    const closed = all.filter(({ key }) => !this.lists.has(key));
    return [fresh, closed, all].find((some) => some.length).slice(0, DOORS_AT_ONCE);
  }

  /** Take in one desk's list. A list that does not look like one is refused. */
  takeList(key, data) {
    const desk = this.desks[key];
    const cards = data?.desk === key && fromTable(data.table, key);
    if (!desk || !cards) return false;
    // A desk speaks for its own homes only, so a number that belongs to somebody else is left
    // out. So is a card that says too little for any ring, unless its note may still say it.
    const notes = cards.some((card) => card.lang);
    const homes = cards.filter((card) => this.speaksFor(desk, card.id) && (notes || !cardProblems(card).length)).slice(0, notes ? MOST_NOTES : LONGEST_LIST);
    const place = (slug) => desk.slugs?.[slug] ?? slug;
    for (const card of homes) {
      card.home.area = place(card.home.area);
      card.wants.areas = card.wants.areas?.map(place) ?? null;
      if (card.lang && !isLanguage(card.lang)) card.lang = "und";
    }
    this.asked.add(key);
    this.lists.set(key, { desk: key, rules: data.rules, homes });
    if (notes) {
      for (const card of homes) if (!this.notes.has(card.id)) this.notes.set(card.id, { id: card.id, lang: card.lang, note: String(card.note), state: "unread", facts: [], dropped: [], warnings: [] });
    }
    this.refresh();
    this.changed("list", { key });
    return true;
  }

  /** Is this the number of one of the desk's homes? */
  speaksFor(desk, id) {
    return new RegExp(`^${desk?.prefix}-\\d{1,5}$`).test(id);
  }

  /** Adverts the visitor pasted from anywhere. Each is a card about which nothing is known yet. */
  pasteAdverts(text) {
    const parts = String(text).split(/\n\s*(?:-{3,}\s*)?\n/).map((part) => part.trim()).filter((part) => part.length > 20).slice(0, 12);
    for (const note of parts) {
      const id = `AD-${String(this.adverts.length + 1).padStart(2, "0")}`;
      this.adverts.push({ ...blankCard(id, "pasted"), note });
      this.notes.set(id, { id, lang: "", note, state: "unread", facts: [], dropped: [], warnings: [] });
    }
    this.refresh();
    this.changed("adverts");
    return parts.length;
  }

  get homesSeen() {
    let sum = this.adverts.length;
    for (const { homes } of this.lists.values()) sum += homes.length;
    return sum;
  }

  // --- Reading notes --------------------------------------------------------------------

  /** Why there is nothing to read now, for somebody who asks for it. */
  get whyNoNotes() {
    return this.notes.size ? "None of the notes that are still unread could close a ring for you." : "The notes hang on the board of the tenants' union, and no list has come in from there.";
  }

  /** The notes worth reading now, likeliest rings first. Pasted adverts always come first. */
  notesToRead(most = 6) {
    const pasted = this.adverts.filter((card) => this.notes.get(card.id).state === "unread").map((card) => card.id);
    return [...pasted, ...this.toRead.map((one) => one.id)].filter((id, i, all) => all.indexOf(id) === i).slice(0, most).map((id) => this.notes.get(id));
  }

  /** Put the notes worth reading on a pile, for a reader who takes them one by one. */
  pileNotes() {
    this.pile = this.notesToRead();
    this.pileFrom = Date.now();
  }

  /**
   * The next note from the pile, how many are left, and the ones already read. A large model
   * can need a quarter of a minute for one note. When the next one might not fit into this
   * message any more, the pile is put down, and the page offers the rest as the next step.
   */
  takeNote() {
    const done = this.pile.filter((note) => note.state !== "unread");
    const now = Date.now();
    const each = (now - this.pileFrom) / done.length;
    const late = done.length > 0 && now - this.messageFrom + 2 * each > TIME_FOR_ONE_MESSAGE;
    const waiting = late ? [] : this.pile.filter((note) => note.state === "unread");
    this.changed("reading", { id: waiting[0]?.id });
    return { note: waiting[0], left: waiting.length, done };
  }

  /**
   * File what a reader found in one note. Every fact and warning must quote the note, and
   * a pattern check adds the bluntest warnings by itself, so a note cannot talk its way out.
   */
  fileNote(id, facts, warnings) {
    const note = this.notes.get(id);
    if (!note) return null;
    const { kept: found, dropped } = checkFacts(facts, note.note, this.reading);
    // A reader who wrote words where numbers and dates belong gets the same note once more.
    if (!note.again && dropped.filter((one) => one.why === NO_SENSE).length > 2) {
      note.again = true;
      return note;
    }
    // "Secondo piano con ascensore", filed as the number of bedrooms, still tells of the stairs.
    const floor = dropped.find((one) => one.why === NO_SENSE && one.field.startsWith("home_") && flightsTo(one.quote) !== undefined);
    if (floor && !found.some((one) => one.field === "home_stairs")) found.push({ field: "home_stairs", value: flightsTo(floor.quote), quote: floor.quote });
    // "415 livres par mois" is a rent. A small model once took the same words for a demand for money, and an honest note went aside.
    const rents = found.filter(({ field }) => /_rent/.test(field)).map(({ quote }) => quote);
    const warned = checkWarnings(warnings, note.note).filter(({ kind, quote }) => kind !== "asks_for_money" || !rents.includes(quote));
    for (const one of plainWarnings(note.note)) if (!warned.some((other) => other.kind === one.kind)) warned.push(one);
    // What a desk's list states wins over what somebody reads in a note.
    const listed = [...this.lists.values()].flatMap(({ homes }) => homes).find((card) => card.id === id);
    const isAgainst = ({ field, value }) => {
      const stated = listed ? readField(listed, field) : null;
      return stated !== null && JSON.stringify(stated) !== JSON.stringify(value);
    };
    const read = withLift(found, note.note);
    const hadNone = !this.rings.length;
    Object.assign(note, {
      facts: read.filter((one) => !isAgainst(one)),
      dropped: [...dropped, ...read.filter(isAgainst).map((one) => ({ ...one, why: LISTED }))],
      warnings: warned,
      state: warned.length ? "aside" : "read",
    });
    this.refresh();
    // Only the first ring is news. With one on the table already, a note can only add to the choice.
    note.closes = hadNone && this.rings.length > 0;
    this.changed("note", { id });
    return note;
  }

  // --- Rings ----------------------------------------------------------------------------

  /** All cards as they stand now, with what was read and what people have answered. */
  cards() {
    const cards = [];
    for (const { homes } of this.lists.values()) for (const card of homes) if (card.id !== this.card.id) cards.push(copyCard(card));
    for (const card of this.adverts) cards.push(copyCard(card));
    const usable = cards.filter((card) => this.notes.get(card.id)?.state !== "aside");
    for (const card of usable) {
      for (const { field, value } of this.notes.get(card.id)?.facts || []) if (readField(card, field) === null) writeField(card, field, value);
      if (this.notes.get(card.id)?.state === "read") {
        Notebook.complete(card);
        if (card.household.people === null && card.household.rooms === null) card.household.rooms = roomsFor(card.wants);
      }
      for (const answer of this.answers) if (answer.home === card.id && answer.answer === "yes") Notebook.bend(card, answer);
    }
    return [copyCard(this.card), ...usable];
  }

  /** Let a card's wishes include what its household has just agreed to. */
  static bend(card, { topics = [], offered = {} }) {
    const { wants } = card;
    if (topics.includes("stairs")) { wants.stairsMax = Math.max(wants.stairsMax ?? 0, offered.stairs ?? 0); if (offered.lift) wants.liftOk = true; }
    if (topics.includes("area") && offered.area) wants.areas = [...(wants.areas || []), offered.area];
    if (topics.includes("rent")) wants.rentMax = Math.max(wants.rentMax ?? 0, offered.rent ?? 0);
    if (topics.includes("beds")) { wants.bedsMax = Math.max(wants.bedsMax ?? 0, offered.beds ?? 0); wants.bedsMin = Math.min(wants.bedsMin ?? 9, offered.beds ?? 9); }
    if (topics.includes("outdoor")) wants.outdoor = false;
    if (topics.includes("pets")) wants.pets = false;
  }

  /** Work out the rings again after anything changed. */
  refresh() {
    this.ideas = null;
    this.mended = null;
    this.unasked = [];
    this.many = false;
    if (!this.homesSeen || cardProblems(this.card).length) { this.finder = null; this.rings = []; this.aside = []; this.nearly = []; this.toRead = []; return; }
    const cards = this.cards();
    cards[0].mine = true;
    const rules = Object.fromEntries([...this.lists.values()].map(({ desk, rules: own }) => [desk, own]));
    const unread = new Set([...this.notes.values()].filter((note) => note.state === "unread").map((note) => note.id));
    const answerers = new Set([...this.lists.keys()]);
    this.finder = new RingFinder(cards, rules, { answerers, unread });
    const { id } = this.card;
    // A question is over once it is answered, and nobody wants to hear again of what they have turned down.
    const answered = new Set(this.answers.map((one) => `${one.home} ${one.topics?.join()}`));
    const open = (ring) => !answered.has(offerKey(ring)) && !this.turnedDown.has(offerKey(ring));
    const all = this.finder.rings(id, { without: this.gone });
    this.many = all.length >= MOST_RINGS;
    const mended = this.papers && !this.papers.sealed && this.gone.size ? this.finder.mend(this.papers.ring, this.gone) : null;
    this.rings = all.filter(open);
    // A mended ring knows whose yes still counts, and so keeps its dates and its code.
    this.aside = all.filter((ring) => !open(ring)).map((ring) => ({ ...(mended?.find((one) => one.id === ring.id) ?? ring), code: this.turnedDown.get(offerKey(ring)) }));
    const nearly = this.finder.rings(id, { state: "nearly", max: 4, without: this.gone });
    this.nearly = nearly.filter(open);
    // One ring for each question that the visitor did not want to have asked.
    this.unasked = [...new Map(nearly.filter((ring) => !open(ring) && !answered.has(offerKey(ring))).map((ring) => [offerKey(ring), ring])).values()];
    this.toRead = this.finder.notesToRead(id, { without: this.gone });
    if (mended) this.mended = mended.filter(open);
  }

  /**
   * Set aside what is on offer, a ring or a question to a landlord, because the visitor wants
   * something else. Once for each message, however often its line is asked for.
   */
  turnDown({ do: offered, ring, code, desk, home }) {
    if (this.justDown || !["propose", "ask"].includes(offered)) return;
    this.setAside(ring, code);
    if (offered === "ask") this.justDown = `All right, I do not ask ${desk.name} about ${home}.`;
  }

  /** Offer this ring, or this question to a landlord, no more. */
  setAside(ring, code = "") {
    this.turnedDown.set(offerKey(ring), code);
    this.justDown = `All right, I set ring ${code} aside. If you change your mind, say “I want that one back”.`;
    this.offered = null;
    this.refresh();
    this.changed("aside");
  }

  /** Go on without the lists of these landlords, because the visitor does not want them asked. */
  passBy(doors) {
    for (const { key } of doors) this.asked.add(key);
    this.justDown = `All right, I do not ask ${list.format(doors.map(({ name }) => name))}. If you change your mind, say “Knock on the doors again”.`;
    this.changed("aside");
  }

  /** Bring back a ring that the visitor has set aside: the first one of them, or the last. */
  bringBack(isFirst) {
    const rings = [...this.turnedDown].filter(([, code]) => code).map(([key]) => this.aside.find((ring) => offerKey(ring) === key)).filter(Boolean);
    const ring = isFirst ? rings[0] : rings.at(-1);
    if (!ring) return;
    this.justDown = `All right, ring ${ring.code} is back on the table.`;
    this.takeBack(ring);
  }

  /** Offer it again. */
  takeBack(ring) {
    this.turnedDown.delete(offerKey(ring));
    this.refresh();
    this.changed("aside");
  }

  /** The rings to talk about now, the most important first: the one that everybody has been asked about, or those that are possible. */
  get talkedOf() {
    if (this.papers && !this.papers.broken) return [this.papers.ring];
    if (this.isHandedIn) return [this.handedIn.ring];
    const mended = (this.mended ?? []).filter((ring) => ring.state === "ready");
    return [...mended, ...this.rings.filter((ring) => !mended.some((one) => one.id === ring.id))].map((ring) => this.agreedWindow(ring));
  }

  /** The ring the page shows first: the one that a landlord has, or a mended one when somebody has dropped out. */
  get best() {
    if (this.papers && !this.papers.broken) return this.papers.ring;
    if (this.isHandedIn) return this.handedIn.ring;
    const first = this.mended?.[0] || this.rings[0];
    return first ? this.agreedWindow(first) : null;
  }

  /** The names of those who said no to the last ring, until a landlord has answered a question about it. */
  get refusals() {
    const { papers, answers } = this;
    return papers?.broken && papers.before === answers.length ? [...papers.answers.values()].filter(({ state }) => state === "no").map(({ name }) => name) : [];
  }

  /** The one question that would close a ring, or null. */
  get question() {
    if (this.papers && !this.papers.broken) return null;
    const ring = this.mended ? this.mended[0] : this.rings[0] ? null : this.nearly.find((one) => one.question.home !== this.card.id);
    if (!ring || ring.state !== "nearly" || ring.question.home === this.card.id) return null;
    const { question } = ring;
    const other = this.finder.card(question.about).home;
    // What a card leaves open is no "no": it is left out here, and that landlord can ask.
    const facts = [bedWords(other.beds), this.areas[other.area] || other.area, other.rent && `£${other.rent}`, other.pets === null ? "" : other.pets ? "pets allowed" : "no pets"].filter(Boolean);
    if (question.topic === "outdoor") facts.push(other.outdoor === "none" ? "no outside space" : other.outdoor);
    const reach = other.stairs === 0 ? accessWords(other) : `${other.stairs === 1 ? "1 flight" : `${other.stairs} flights`} of stairs, no lift`;
    return { ring, home: question.home, topic: question.topic, desk: this.desks[question.desk], text: `Would ${question.home} take ${question.about === NO_NUMBER ? "this home" : question.about}: ${reach}, ${facts.join(", ")}?` };
  }

  /** Take in a desk's answer about one of its own households. */
  useAnswer(given) {
    const { desk: key, home, answer, says } = given ?? {};
    const desk = this.desks[key];
    if (!desk || !this.speaksFor(desk, home) || !["yes", "no", "no_answer"].includes(answer)) return null;
    const { stairs, lift, area, rent, beds } = given.offered ?? {};
    const number = (value) => (Number.isInteger(value) && value >= 0 ? value : undefined);
    const asked = this.question?.home === home ? this.question.text : "";
    const taken = {
      desk: key, home, answer, asked,
      // Without an answer from the household, the words are its landlord's.
      who: answer === "no_answer" ? desk.name : home,
      says: String(says ?? "").replace(/\s+/g, " ").trim().slice(0, 300) || "They did not say why.",
      topics: SOFT_TOPICS.filter((topic) => Array.isArray(given.topics) && given.topics.includes(topic)),
      offered: { stairs: number(stairs), lift: lift === true, area: typeof area === "string" ? desk.slugs?.[area] ?? area : undefined, rent: number(rent), beds: number(beds) },
    };
    this.answers.push(taken);
    this.refresh();
    this.changed("answer", { home });
    return taken;
  }

  // --- Everybody's yes --------------------------------------------------------------------

  /** The ready ring with this code, or null. */
  async ringByCode(code) {
    const wanted = String(code || "").trim().toUpperCase();
    for (const ring of [...this.aside, ...(this.mended || []), ...this.rings].filter((one) => one.state === "ready").slice(0, 60)) {
      const agreed = this.agreedWindow(ring);
      if (await ringCode(agreed) === wanted) return agreed;
    }
    return null;
  }

  /**
   * Keep to the dates people have already agreed to. A yes covers one move and its exact
   * dates, so a mended ring that stays inside them does not have to ask everybody again.
   */
  agreedWindow(ring) {
    const old = this.papers?.broken && this.papers.ring.window;
    if (!old || !ring.kept) return ring;
    const from = [old.from, ring.window.from].sort().at(-1);
    const to = [old.to, ring.window.to].sort()[0];
    const fits = from === old.from && to === old.to;
    return fits ? { ...ring, window: { ...old } } : ring;
  }

  /** The homes whose earlier yes still counts in a mended ring: the same move on the same dates. */
  standing({ moves, window }) {
    const { ring, yeses, broken } = this.papers ?? {};
    if (!broken || ring.window.from !== window.from || ring.window.to !== window.to) return [];
    return moves.filter(({ from, to }) => yeses.some((yes) => yes.home === from) && ring.moves.some((old) => old.from === from && old.to === to)).map(({ from }) => from);
  }

  /** The name behind a home. A household tells it only with its answer. */
  nameOf(id) {
    if (id === this.card.id) return "You";
    const known = this.papers?.answers.get(id);
    return known?.name || "";
  }

  /** Who plays a household in this demo, and what they say to a ring. */
  actor(id, said = []) {
    const { people, names, yes } = this.cast;
    if (people[id]) return people[id];
    const seed = [...id].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7) >>> 0;
    // No two households in one ring answer with the same words.
    const lines = yes.filter((line) => !said.includes(line));
    return { name: names[seed % names.length], yes: lines[seed % lines.length] };
  }

  /**
   * Put a ring to everybody in it. The visitor has already agreed on the page's own
   * question. Yeses from a broken ring are kept where the move and the dates are the same.
   */
  async propose(ring) {
    const before = this.papers?.yeses || [];
    const code = await ringCode(ring);
    const papers = { ring, code, yeses: [], answers: new Map(), sealed: false, broken: false, mine: this.myHome, before: this.answers.length };
    this.papers = papers;
    this.former = null;
    this.turnedDown.delete(offerKey(ring));
    const start = ring.homes.indexOf(this.card.id);
    const order = [...ring.homes.slice(start), ...ring.homes.slice(0, start)];
    for (const id of order) papers.answers.set(id, { state: "waiting", name: "", says: "" });
    for (const yes of before) {
      const index = ring.moves.findIndex((move) => move.from === yes.home);
      const again = index >= 0 && await checkPapers({ ring, yeses: [yes] });
      if (again && again.signed.includes(yes.home)) {
        papers.yeses.push(yes);
        const [name, whose] = yes.home === this.card.id ? ["You", "Your"] : [this.actor(yes.home).name, "Their"];
        papers.answers.set(yes.home, { state: "yes", name, says: `${whose} yes still stands: the same move on the same dates.`, kept: true });
      }
    }
    this.changed("proposed");
    for (const id of order) {
      if (papers.answers.get(id).state === "yes") continue;
      const mine = id === this.card.id;
      if (!mine) await this.pause(1100);
      const actor = mine ? { name: "You", yes: "" } : this.actor(id, [...papers.answers.values()].map(({ says }) => says));
      if (actor.no) {
        papers.answers.set(id, { state: "no", name: actor.name, says: actor.no });
        papers.broken = true;
        this.gone.add(id);
        this.noes.push({ home: id, name: actor.name, says: actor.no });
        this.changed("said", { id });
        continue;
      }
      if (!this.signers.has(id)) this.signers.set(id, await makeSigner());
      papers.yeses.push(await signYes(this.signers.get(id), moveTerms(ring, ring.moves.findIndex((move) => move.from === id))));
      papers.answers.set(id, { state: "yes", name: actor.name, says: actor.yes });
      this.changed("said", { id });
    }
    // Somebody may change their card by hand while the others are still answering.
    if (this.papers !== papers) return { ...papers, dropped: true };
    const checked = await checkPapers({ ring, yeses: papers.yeses });
    papers.sealed = checked.closed;
    this.refresh();
    this.changed(papers.sealed ? "sealed" : "broken");
    return papers;
  }

  /** The signed ring as the landlord gets it: home numbers, dates, signatures. No names. */
  signedRing() {
    if (!this.papers?.sealed) return null;
    const { ring, yeses } = this.papers;
    return {
      v: 1,
      ring: { id: ring.id, homes: ring.homes, moves: ring.moves.map(({ from, to }) => ({ from, to })), window: ring.window },
      yeses,
      homes: ring.homes.map((id) => { const { home } = this.finder.card(id); return { id, home }; }),
    };
  }

  /** What a ring link carries: the ring, its homes and the yeses so far. No names. */
  ringForLink(ring = this.papers?.ring || this.best) {
    if (ring && ring === this.handedIn) return ring;
    if (!ring || !this.finder) return null;
    const homes = ring.homes.map((id) => { const { desk, home } = this.finder.card(id); return { id, desk, home }; });
    const areas = Object.fromEntries(homes.filter(({ home }) => this.areas[home.area]).map(({ home }) => [home.area, this.areas[home.area]]));
    const landlords = Object.fromEntries(homes.filter(({ desk }) => this.desks[desk]).map(({ desk }) => [desk, this.desks[desk].name]));
    return { v: 1, ring: { homes: ring.homes, moves: ring.moves.map(({ from, to }) => ({ from, to })), window: ring.window }, yeses: ring === this.papers?.ring ? this.papers.yeses : [], homes, areas, landlords };
  }

  /** The visitor's own landlord, who takes in the ring. */
  get landlord() {
    const desk = this.desks[this.card.desk];
    return desk?.takesRings ? desk : null;
  }

  /** The landlords here who take in rings, for somebody whose home has no number. None once they have named theirs. */
  get whoTakes() {
    return this.card.id === NO_NUMBER && !this.card.desk ? Object.values(this.desks).filter(({ takesRings }) => takesRings).map(({ name }) => name) : [];
  }

  /** Why the visitor takes the ring to their landlord themselves, when this page cannot hand it in. */
  get byYourself() {
    const desk = this.desks[this.card.desk];
    return `${desk ? `${desk.name} takes in no rings` : "I do not know your landlord"}, so you take this one to your landlord yourself. The others hand the same ring in to theirs.`;
  }

  /** Take a receipt for the ring that everybody has signed, from the landlord it was handed to. Nobody else's counts. */
  takeReceipt(receipt) {
    const { papers, landlord } = this;
    const { reference, code, received, reply_by, by } = receipt ?? {};
    if (!papers?.sealed || !landlord || receipt?.desk !== landlord.key || code !== papers.code || !/^[\w-]{3,40}$/.test(reference) || this.receipt?.reference === reference) return;
    const day = (date) => (date && toDate(date) === date ? date : null);
    this.receipt = { name: landlord.name, reference, code, received: day(received) ?? today(), reply_by: day(reply_by), by: by === "email" ? by : undefined };
    Object.assign(this, { handedIn: this.ringForLink(), stands: true });
    this.changed("receipt");
  }

  /** Remember that something has gone to another site. */
  goesTo(name) {
    this.sent.push(name);
    this.changed("sent");
  }

  // --- What comes next ----------------------------------------------------------------------

  /** Is the ring on the table the one that the landlord has? After a change to the card it no longer is, and another one can go in. */
  get isHandedIn() {
    return Boolean(this.receipt) && (this.papers ? this.papers.code === this.receipt.code : this.stands);
  }

  /** Which of the page's five steps the visitor is on. */
  get step() {
    if (this.papers?.sealed || this.isHandedIn) return 5;
    if (this.papers && (!this.papers.broken || this.mended)) return 4;
    if (this.homesSeen) return 3;
    return this.gaps().length ? 1 : 2;
  }

  /**
   * The next useful thing to do. `say` offers it to the visitor in one sentence: the page
   * shows it above its main button, and the agents end their answers with it, so a small
   * model never has to work out the order of things. `short` is the same offer for somebody
   * who has read it already and has asked something else.
   */
  async next() {
    if (this.isHandedIn) {
      const { name, reference, by, reply_by: day } = this.receipt;
      return { do: "done", short: "", to: name, say: `${by === "email" ? `Your email brings the ring to ${name}` : `${name} has your ring`} under ${reference}${day ? ` and answers by ${dayWords(day)}` : ""}. The others hand the same ring in to their own landlords. Nobody moves before every landlord has agreed in writing.` };
    }
    if (this.papers?.sealed) {
      const { landlord, whoTakes } = this;
      if (landlord) return { do: "hand_in", to: landlord.name, call: ["go_between", "Hand the ring in."], button: `Hand it in to ${landlord.name}`, message: `Hand the ring in to ${landlord.name}.`, say: `Everybody has said yes. Shall I hand the ring in to ${landlord.name}?` };
      return whoTakes.length
        ? { do: "done", papers: true, whoTakes, say: `Everybody has said yes. Who is your landlord? If it is ${either.format(whoTakes)}, I hand the ring in there. If not, open the papers and take them to your landlord yourself.` }
        : { do: "done", papers: true, say: `Everybody has said yes. ${this.byYourself} Open the papers to save, print or send them.` };
    }
    if (this.papers && !this.papers.broken) return { do: "wait", say: "The households are still answering." };
    const [gap] = this.gaps();
    if (gap) return { do: "card", field: gap.field, say: gap.ask };
    const ready = (this.mended || this.rings).find((ring) => ring.state === "ready");
    // One more door goes before a new ring, and a ring that can be mended goes before that.
    const isNew = this.lists.size ? Object.keys(this.desks).some((key) => !this.asked.has(key)) && !this.mended?.length : !ready;
    if (isNew) return { ...this.knock(), ready: ready && await ringCode(this.agreedWindow(ready)) };
    if (ready) {
      const ring = this.agreedWindow(ready);
      const code = await ringCode(ring);
      this.offered = { ring, code };
      const standing = this.standing(ring);
      const others = standing.filter((id) => id !== this.card.id);
      const theirs = others.length ? `The ${others.length === 1 ? "yes" : "yeses"} of ${list.format(others)} still ${others.length === 1 ? "stands" : "stand"}` : "";
      const kept = standing.length === others.length ? theirs && ` ${theirs}.` : theirs ? ` ${theirs}, and so does yours.` : " Your yes still stands.";
      // In a mended ring only those are asked whose move has changed.
      const asked = ring.homes.filter((id) => id !== this.card.id && !standing.includes(id));
      const whom = standing.length && asked.length ? list.format(asked) : "everyone";
      return { do: "propose", short: `Shall I put ring ${code} to ${whom}?`, ring, code, call: ["go_between", `Put ring ${code} to everyone.`], button: whom === "everyone" ? "Put this ring to everyone" : `Put it to ${whom}`, message: `Put ring ${code} to ${whom}.`, say: `Ring ${code} is possible. ${this.offerWords(ring)}${this.warning(ring)}${kept} Shall I put it to ${whom}?` };
    }
    const waiting = this.mended?.length ? [] : this.notesToRead();
    if (waiting.length) {
      const more = [...this.notes.values()].some((note) => note.state !== "unread") ? " more" : "";
      const [button, notes, them] = waiting.length === 1
        ? ["Read the note that matters", `One${more} handwritten note`, "it"]
        : [`Read the ${waiting.length} notes that matter`, `${waiting.length}${more} handwritten notes`, "them"];
      return { do: "read", count: waiting.length, call: ["card_reader", "Read the notes."], button, message: "Read the handwritten notes that could open a ring.", say: `${notes} could open a ring for you. Shall I read ${them}?` };
    }
    const { question } = this;
    if (question) return { do: "ask", ...question, call: ["go_between", `${question.desk.name}: ${question.text}`], button: `Ask ${question.desk.name}`, message: `Ask ${question.desk.name}: ${question.text}`, say: `One question could ${this.mended ? "mend the ring" : "open a ring for you"}. Shall I ask ${question.desk.name}: “${question.text}”` };
    const another = this.aside.length ? "other " : "";
    if (this.ideas) {
      const [idea] = this.ideas;
      return idea
        ? { do: "give", states: true, button: `Accept ${idea.words}`, message: idea.says, say: `Accepting ${idea.words} ${idea.more ? `would open ${count(idea.more, "ring")}` : `might open a ring, with ${count(idea.notes, "handwritten note")} to read`}. Could you live with that?` }
        : { do: "stuck", say: `No single small change opens ${another ? "another" : "a"} ring. You can change two wishes at once, paste adverts from anywhere, or add another landlord's door below.` };
    }
    return { do: "give", call: ["website_what_if"], button: "What if I gave a little?", message: "What if I gave a little? Which small change would open rings?", say: `No ${another}ring is possible with these wishes. Shall I work out which small change would open one?` };
  }

  /**
   * The offer with which an answer ends, or "". Somebody who only looks round is asked for
   * their home once, and after that gets answers without a question under each of them.
   */
  async offer() {
    const { say, short = say } = await this.next();
    if (this.facts.length || this.card.id !== NO_NUMBER) return short;
    const again = this.invited && ASKS.test(this.message);
    this.invited = true;
    return again ? "" : short;
  }

  /** What the page itself would say to the last message, or "". A model may use it, or word its own answer from the `facts`. */
  async ownAnswer(facts) {
    const { do: offered, say } = await this.next();
    const message = this.foreign ? this.english : this.message;
    return message && ownAnswer(message, facts, say, offered === "card");
  }

  /** Where the page looks for its own answers. */
  get asTable() {
    return { ...this.before, laws: this.laws, ready: this.known?.says, factsWith: (homes) => tableFacts(this, homes), surely: (question) => this.surely(question), look: (question) => this.lookThrough(question) };
  }

  /** What the page says to what the visitor asks together with a yes to its `offer`, or "". */
  async answerWithYes(message, offer) {
    const parts = askedWithYes(message, offer);
    if (!parts.length) return "";
    const { say, open: [open] } = await withYes(parts, this.asTable);
    return [...say, ...(open ? [this.leftOver(open)] : [])].join("\n\n");
  }

  /** What to say about a question beside another one that has no answer yet. */
  leftOver(question) {
    return `You also asked: “${question}” ${this.model ? "Please ask me that once more, because I do one thing at a time." : NO_ANSWER}`;
  }

  /**
   * True when the page's own words go to the visitor as they stand. A model on the visitor's
   * computer is mostly a small one: it picks the right tool, and then says something else than
   * what comes back. In another language it still has to translate that.
   */
  get speaksForItself() {
    return this.modelIsLocal && !this.foreign;
  }

  /** With such a model: the call that the page's line for the last message names, when that only looks something up. Otherwise null. */
  get lookUp() {
    const { tool, about } = this.pointedAt;
    if (!this.speaksForItself || !LOOKS_UP.includes(tool)) return null;
    return { tool, args: { ...(tool === "look_up_rights" && { country: "England" }), ...(about && { about }) } };
  }

  /** The same, once: it goes along with what comes of the yes. */
  takeBeside() {
    const { beside } = this;
    this.beside = "";
    return beside;
  }

  /**
   * The step on offer, in words, for somebody who has told something and says to go on: "We can
   * only move from March. Then go." What came of the fact goes along with what comes of the step. Or "".
   */
  async goesOnWith(happened) {
    const { do: offered, call } = await this.next();
    if (!["knock", "read"].includes(offered) || this.foreign || this.justDown || !goesOnAfter(this.message, this.before.offer)) return "";
    this.beside = happened;
    return stepWords(call);
  }

  /** What the lists hold for somebody who only looks through them, such as "Which flats in Canalside have a lift?", or "". */
  lookThrough(text) {
    // Before that the same words can only be wishes, unless the card already says them all.
    if (!this.lists.size && this.gaps().length) return "";
    const { finder, card: { id } } = this;
    const reach = this.isHandedIn ? [] : this.rings.map(({ moves }) => moves.find(({ from }) => from === id).to);
    const says = homesLike(text, { cards: () => this.cards().slice(1), areas: this.areas, desks: Object.values(this.desks), suiting: () => (finder?.card(id) ? finder.suiting(id) : null), nearest: () => (finder?.card(id) ? finder.nearest(id) : this.lists.size ? null : []), reach });
    return says && !this.lists.size ? "I have no list yet, so I cannot show you any homes. Your card stays as it is." : says;
  }

  /** How far the visit is, in the words of nearby.js. */
  get moment() {
    if (this.isHandedIn) return "handed";
    if (this.papers?.sealed) return "signed";
    if (this.papers?.broken) return this.mended?.some(({ state }) => state === "ready") ? "mended" : "no";
    return this.best ? "ring" : this.lists.size ? "lists" : this.gaps().length ? "start" : "card";
  }

  /** Whether one of the known questions makes sense now: whoever it names is there, and nobody asks about a no that has not come. */
  makesSense({ ask, at }) {
    const there = [...(this.best?.homes ?? []), ...this.noes.map(({ home }) => home)];
    return (!["no", "mended"].includes(at) || this.noes.length > 0) && Object.entries(this.cast.people).every(([id, { name }]) => !ask.includes(name) || there.includes(id));
  }

  /** Whether a message names a home or somebody of whom a known question says nothing. */
  namesOther(message, ask) {
    const names = Object.values(this.cast.people).map(({ name }) => name.replace(/^The |s$/g, ""));
    return homesIn(message).length > 0 || names.some((name) => new RegExp(`(?<!\\p{L})${name}`, "iu").test(message) && !ask.includes(name));
  }

  /**
   * The known questions that come closest to the visitor's words. When the first one stands out,
   * and the page's own patterns do not lead there, `say` is what the page says to it, and `ask`
   * the question that it takes the words for. `isIt` tells that these are its very words. `asks`
   * are up to three others to offer, `isClose` tells whether the first is close at all, and
   * `isOther` whether the answer may miss what the visitor means, so that the others stand below it.
   * `isOpen` tells that the page has no answer at all.
   */
  async comesNear(written) {
    const table = this.asTable;
    // In "I'd rather not say yet, how does a ring work" only the question counts, because it is a known one word for word.
    const [only, other] = questionsIn(written).length < 2 ? written.split(/[.!?;,:\n]+\s*|\s+[-–—]\s+/).filter((part) => this.known.has(part)) : [];
    const message = only && !other ? only : written;
    // "Really?" has few words to compare. The step on offer tells what it means.
    const short = await inAWord(message, table);
    if (short) return { ask: message, asks: [], say: short, isIt: true, isClose: true, isOther: false };
    const near = this.known.nearest(message, this.moment, (one) => this.makesSense(one));
    const [{ ask, close }] = near;
    const say = await answerTo(ask, table);
    // A question to press brings its answer along.
    if (bare(ask) === bare(message)) return { ask, asks: [], say: table.ready.has(ask) ? say : "", isIt: true, isClose: true, isOther: false };
    // The answer to whatever no card has a line for is good enough only when nothing else comes near.
    const own = await answerTo(message, table).then((says) => (isVague(says) ? "" : says));
    const isClose = close >= CLOSE;
    // Where the page's own patterns say the same, perhaps with a yes or a no before it, the answer goes its usual way.
    const isSame = own.endsWith(say);
    const ahead = isSame ? 0 : await this.aheadBy(near, say);
    // "Somebody wants a deposit for the flat" needs the warning, whatever else comes close. And "Who pays for the move?" is all that this answer is about.
    // What the step on offer says about itself fits better than any general answer, too.
    const isWarned = own !== "" && (lawTopic(message) === "money" || isAllOfIt(message) || asksOfSomeHome(message) || asksForDays(message) || (steppedBack(message) && /\bif\b/i.test(message)) || aboutTheStep(message, this.before.offer, this.before.isCard) !== "");
    const isRead = own ? !isWarned && ahead >= leadOver(own, message) && !this.namesOther(message, ask) : ahead >= STANDS_OUT;
    const asks = [];
    for (const one of near) {
      if (asks.length === 3 || one.close < FAR) break;
      const theirs = this.messages.has(one.ask) ? "" : await answerTo(one.ask, table);
      if (theirs && theirs !== (isRead ? say : own)) asks.push(one.ask);
    }
    return { ask, asks, say: isRead ? say : "", isIt: false, isClose, isOpen: !isRead && own === "" && !isWorry(message), isOther: isRead ? ahead < FOR_SURE : isClose && !isWarned && own !== "" && !isSame };
  }

  /** The known question that one of several questions surely means, with its answer, or "". */
  async surely(question) {
    if (!this.known) return "";
    const { ask, say, isIt, isOther } = await this.comesNear(question);
    return say && !isIt && !isOther ? `**${ask}** ${say}` : "";
  }

  /** How far the first question is ahead of the next one. One with the same answer is no rival. */
  async aheadBy([first, ...others], say) {
    for (const { ask, close } of others) if (first.close - close >= FOR_SURE || await answerTo(ask, this.asTable) !== say) return first.close - close;
    return FOR_SURE;
  }

  /** What the page says to the questions beside the facts that the last message has put on the card. */
  besides() {
    const message = this.foreign ? this.english : this.message;
    return besides(message, [...this.filed.values(), ...this.heard].map(({ quote }) => quote), this.asTable);
  }

  /** The offer to ask landlords for their lists. */
  knock() {
    const { doors, lists } = this;
    const step = { do: "knock", doors, call: ["door_knocker", "Fetch the lists and look for rings."] };
    if (!lists.size && doors.length > 1) {
      const some = `${doors.length < Object.keys(this.desks).length ? "first " : ""}${countWord(doors.length)}`;
      const open = leftOpen(this.card, this.anyDay);
      return { ...step, button: `Knock on the ${some} doors`, message: "Knock on the doors and look for a ring.", say: `Your card is ready.${open.length ? ` It does not say ${either.format(open)}.` : ""} Shall I knock on the ${some} doors and ask for their lists?` };
    }
    const names = list.format(doors.map((desk) => desk.name));
    return doors.length === 1
      ? { ...step, button: `Knock at ${names}`, message: `Knock at ${names} and look for a ring.`, say: `Nobody has asked ${names} yet. Shall I ask for its list?` }
      : { ...step, button: "Knock on the new doors", message: "Knock on the new doors and look for a ring.", say: `Nobody has asked ${names} yet. Shall I ask for their lists?` };
  }

  /**
   * The line that the page adds under a visitor's message for the front agent. For a message in
   * another language, `inEnglish` asks the visitor's model what it says.
   */
  async stepForAgents(written = "", inEnglish = async () => "") {
    // Whoever asks something at once gets no poorer answer, only because that index is still on its way. A story does not need it.
    if (this.knownSoon && !this.known && written.length < A_STORY) await Promise.race([this.knownSoon, this.pause(A_MOMENT)]);
    this.messageFrom = Date.now();
    const message = asAsked(written);
    // Nobody has to hear the words of a button, but they begin something new all the same.
    if (message !== this.message) this.turnTo(message);
    // "Undo that" means what the message just before has changed, and nothing older.
    const { earlier } = this;
    this.earlier = null;
    const goesBack = !this.justDown && (earlier && undoes(message) ? "undo" : wantsBack(message) ? "ring" : "");
    if (goesBack === "undo") this.undo(earlier);
    else if (goesBack) this.bringBack(/\bfirst\b/i.test(message));
    if (!this.justDown && wantsAnother(message)) this.turnDown(await this.next());
    if (!this.justDown && this.lists.size && plainAnswer(message) === "no") { const { doors } = await this.next(); if (doors) this.passBy(doors); }
    const turnedDown = Boolean(this.justDown);
    const landlord = !turnedDown && landlordNamed(message, Object.values(this.desks), Boolean((await this.next()).whoTakes));
    if (landlord) this.nameLandlord(landlord);
    const translation = this.foreign && !saysItself(message) ? await inEnglish(message) : "";
    this.english = languageOf(translation, "en") === "en" ? asAsked(translation) : "";
    const next = await this.next();
    const said = this.foreign ? this.english : message;
    this.supposes = said && this.finder && !turnedDown && !landlord ? supposed(said, this.finder.card(this.card.id), this.areas) : null;
    // Whoever only looks through the lists has told nothing for the card, and nor has somebody who tries a wish out.
    this.look = said && !turnedDown && !this.supposes && questionsIn(said).length < 2 ? this.lookThrough(said) : "";
    this.heard = said && !this.look && !this.supposes ? readPlainly(said, next.say, this.lastNoted) : [];
    this.before = { offer: next.say, isCard: next.do === "card" };
    if (openIn(next.say).includes("move_from") && anyDay(said)) this.anyDay = true;
    // The words of the button on offer ask nothing besides: "Ask Saint Brigid's Trust: Would SB-19 take HR-12?"
    const isButton = written.trim() === next.message;
    this.beside = next.call && said && !isButton && !turnedDown && !landlord && !this.look && !this.supposes ? await this.answerWithYes(said, next.say) : "";
    this.toEach = isButton || turnedDown || landlord || this.look || this.beside || this.supposes ? null : await toEach(said, this.asTable);
    // In "Yes! Ask them both. What's the cat called?" only the last sentence asks.
    const [question = said, ...more] = agreesFirst(said, next.say, true) ? sentences(said).filter(asksSomething) : [];
    // "Hang on, my tenancy agreement is upstairs" asks for nothing but a moment.
    const isPlain = plainAnswer(said) !== "" && !asksSomething(said);
    this.near = this.known && said && !isButton && !isPlain && !this.look && !this.beside && !this.supposes ? await this.comesNear(more.length ? said : question) : null;
    // The answer to one of two questions gives way to a known question that the whole message surely means.
    if (this.toEach?.isHalf && this.near?.say && !this.near.isOther) this.toEach = null;
    const line = pageLine(message, next, { looks: this.look !== "", supposes: this.supposes !== null, goesAhead: this.beside !== "", isNear: Boolean(this.near?.say), isMeant: Boolean(this.near?.isIt && this.near.say), isOpen: Boolean(this.near?.isOpen), isAnswered: Boolean(this.near && !this.near.isOpen), asksTwo: this.toEach ? (this.toEach.open.length ? "one" : "all") : "", foreign: this.foreign, language: this.language, english: this.english, last: this.lastNoted, turnedDown, goesBack: Boolean(goesBack && turnedDown), namesLandlord: Boolean(landlord && this.justDown), isKnown: (one) => this.isOnCard(one) });
    this.pointedAt = toolIn(line);
    return line;
  }

  /**
   * What to say when the last message was a plain "what now?" or turned the offer down, or "".
   * `atLength` also hears a no that goes on: "Nope. I have to talk to my partner first."
   */
  async shortAnswer(atLength = false) {
    const { do: offered, button, say, states, message, to, whoTakes } = await this.next();
    if (this.justDown) return `${this.justDown} ${say}`;
    if (this.isHandedIn && stepsBack(this.message)) return this.toStepBack;
    // "Don't knock at Harbour Row" is no "no" to the other doors.
    const doors = offered === "knock" && doorsToChoose(this.message);
    if (doors) return `${doors} ${say}`;
    const { message: last } = this;
    const answer = plainAnswer(last) || (atLength && offered !== "card" && this.heard.every((one) => this.isOnCard(one)) && refusesFirst(this.english || last) ? "no" : "");
    const isNext = !steppedBack(this.english || last) && (answer === "next" || asksWhatNext(this.english || last));
    if (offered === "hand_in" && isNext) return `Next the ring goes to ${to}, and the others hand it in to their own landlords. Each landlord checks it and answers in writing. When all have agreed, you all move on the same few days. ${say}`;
    if (whoTakes && last.length < 80 && (answer === "no" || (SOMEBODY_ELSE.test(last) && !ASKS.test(last)))) return "Then open the papers, to save, print or send them, and take them to your landlord yourself. The others hand the same ring in to theirs.";
    // Once the landlord has the ring, an "ok" can only be about that, and so can "What does that mean?"
    if (offered === "done" && isNext) return `${say} When all have, you all move on the same few days. If one refuses, this ring is over, and everybody keeps the home they have.`;
    if (answer === "next" || (offered === "done" && (answer === "yes" || wantsItSimpler(this.english || last)))) return say;
    // A card holds what the visitor has said, and a yes alone says too little.
    if (answer === "yes" && states) return `Then press “${button}”, or say it in your own words, such as “${message}”`;
    // Whoever wants to think about it, or to step back, is not asked the same once more.
    const { kind, say: rest } = (button && offered !== "card" && inShort(stepsBack(last) ? "Go back" : this.english || last, say)) || {};
    if (rest && ["wait", "back"].includes(kind)) return `${rest} The button “${button}” is there when you want it.`;
    if (answer !== "no" || !button) return "";
    return `All right, I leave that for now. The button “${button}” is there when you want it.${offered === "propose" ? " Say “another one” to see a different ring." : ""} You can also change a wish, or ask me about a home, a landlord or the law.`;
  }

  /** How somebody steps back whose landlord has the ring. */
  get toStepBack() {
    const { name, reference } = this.receipt;
    return `To step back, tell ${name}, with your reference ${reference}, and the others in the ring. Nobody moves before every landlord has agreed in writing.`;
  }

  /**
   * Where an agent goes on that has found no fact in the last message: with the step on offer
   * after a yes, or else at the table. Once for each message, or "".
   */
  async withoutFact() {
    const { call } = await this.next();
    if (!call || this.sentOn) return "";
    this.sentOn = true;
    return plainAnswer(this.message) === "yes" ? `The visitor says yes to the last question: call ${stepWords(call)}` : "The visitor stated no fact for the card. Call website_read_table, and answer what they said.";
  }

  /**
   * What the page says when the visitor has taken a sheet away without a yes. "" when their own
   * model has to say it, because it is a large one or they speak another language.
   */
  async afterNo() {
    if (this.model && !this.speaksForItself) return "";
    const { button, say } = await this.next();
    return this.justDown || !button ? `${this.justDown || "All right, nothing was sent."} ${say}` : `All right, nothing was sent. The button “${button}” is there when you want it.`;
  }

  /** What the page says itself when a model has twice said something without doing anything, or has done something and says nothing. */
  async ownWords(didSomething = false) {
    const short = await this.shortAnswer();
    if (short) return short;
    const own = this.foreign ? "" : await itsAnswer(this);
    if (own) return [own, await this.offer()].filter(Boolean).join("\n\n");
    return `${didSomething ? "" : "Sorry, I could not do anything with that. "}${(await this.next()).say}`;
  }

  /**
   * The visitor's own small steps that would open the most rings: each in a few words, and
   * as a sentence with which the visitor can take it.
   */
  whatIf(most = 4) {
    if (!this.finder) return [];
    const day = (date) => dayWords(date, { year: undefined });
    const step = {
      stairs: (value) => (value === "lift" ? ["a home with a lift", "I would take a home with a lift."] : [count(value, "flight of stairs", "flights of stairs"), `I could manage ${count(value, "flight of stairs", "flights of stairs")}.`]),
      area: (value) => [`a home in ${this.areas[value]}`, `I would take ${this.areas[value]} too.`],
      rent: (value) => [`£${value} a month`, `I could pay up to £${value} a month.`],
      beds: (value) => [bedWords(value), `I would take ${bedWords(this.card.wants.bedsMin, value)}.`],
      dates: (value) => [`moving as late as ${day(value)}`, `I could move until ${day(value)}.`],
      outdoor: () => ["a home without outside space", "I could do without a balcony or a garden."],
    };
    this.ideas = this.finder.ifYouGave(this.card.id, { areas: this.areas, without: this.gone }).slice(0, most).map((one) => { const [words, says] = step[one.topic](one.value); return { ...one, words, says }; });
    return this.ideas;
  }

  /** What the wish that the visitor has just tried out would bring, `say`, and whether it `opens` any ring. */
  tryOut() {
    if (!this.supposes) return { say: "", opens: false };
    const [then, now] = [this.finder.withCard(this.supposes.card), this.finder].map((finder) => finder.rings(this.card.id, { without: this.gone }).filter((ring) => !this.turnedDown.has(offerKey(ring))).length);
    // "Can we have a garden?" With as many rings as before, what counts is whether the home in this one has a garden.
    const next = then <= now && this.best?.moves.find(({ from }) => from === this.card.id)?.to;
    const say = `${next ? ofNextHome(this.supposes.fields, this.finder.card(next), this.areas) : ""}${outcome(this.supposes, then, now)}`;
    return this.isHandedIn ? { say: `Your ring is at ${this.receipt.name}, so this only counts for a new search. ${say}`, opens: true } : { say, opens: then > now };
  }

  /** The visitor's own card in two lines. */
  cardWords() {
    const landlord = this.desks[this.card.desk]?.name;
    return { ...(landlord && { landlord }), is: homeLine(this.card, this.areas), wants: wantsLine(this.card, this.areas), dates: this.card.from || this.card.to ? `${this.card.from || "not stated"} to ${this.card.to || "not stated"}` : "open" };
  }

  /** What the visitor should know before a yes, because their card does not say it: "No pets are allowed in HR-32." */
  warning(ring) {
    const to = ring.moves.find((move) => move.from === this.card.id)?.to;
    return this.card.wants.pets === null && this.finder?.card(to)?.home.pets === false ? ` No pets are allowed in ${to}.` : "";
  }

  /** What a ring means for the visitor. Who gets which of the other homes is for those who ask. */
  offerWords({ homes, moves }) {
    const { to } = moves.find(({ from }) => from === this.card.id);
    const others = homes.length > 2 ? `${countWord(homes.length - 1)} other households move too, each into the next home.` : "that household gets yours.";
    return `You would get ${to}: ${homeWords(this.finder.card(to), this.areas)}. ${others.replace(/^./, (letter) => letter.toUpperCase())}`;
  }

  /** What a home is like: from the lists, or after a reload from the ring that the visitor's landlord has. */
  cardOf(id) {
    return this.finder?.card(id) ?? this.handedIn?.homes.find((one) => one.id === id);
  }

  /** What a home in the ring on the table is like. After a reload the notes are unread again, so what was handed in counts. */
  homeInRing(id) {
    return (!this.papers && this.isHandedIn && this.handedIn.homes.find((one) => one.id === id)) || this.cardOf(id);
  }

  /** One ring in words: the home that the visitor would get, and who gets the others. */
  ringWords({ homes, moves }) {
    const start = homes.indexOf(this.card.id);
    const [{ to: mine }, ...others] = [...moves.slice(start), ...moves.slice(0, start)];
    return `You would get ${mine}: ${homeWords(this.homeInRing(mine), this.areas)}. ${list.format(others.map(({ from, to }) => `${from} gets ${to === this.card.id ? "your home" : to}`))}`;
  }

  /** Who lets a home, as far as anybody here knows. A noticeboard only shows its card. */
  whoLets(id) {
    const { name, takesRings } = this.desks[this.cardOf(id)?.desk] ?? {};
    return !name ? "not known here" : takesRings === false ? `not named on its card, which hangs on the board of ${name}` : name;
  }

  describeHome(id) {
    const card = this.cardOf(id) || [...this.lists.values()].flatMap((one) => one.homes).find((one) => one.id === id);
    if (!card) return null;
    const note = this.notes.get(id);
    return {
      home: id, landlord: this.desks[card.desk]?.name || "a pasted advert", is: homeLine(card, this.areas), ...(card.wants ? { wants: wantsLine(card, this.areas) } : {}),
      ...(this.desks[card.desk]?.takesRings === false && { who_lets: this.whoLets(id) }),
      ...(note ? { note_state: { unread: "not read yet", read: "read", aside: `set aside: ${warningWords(note.warnings)}` }[note.state] } : {}),
    };
  }
}
