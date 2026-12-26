// How one message becomes facts on the visitor's card. A reader, which may be a small model,
// files what it has read. Code keeps what the visitor's own words bear out, and puts right what
// small models are known to get wrong. It never makes up a fact: every one has words of theirs.

import { mindsNot, saysAlso } from "../lib/also.js";
import { anyWillDo } from "../lib/any-will-do.js";
import { AREA } from "../lib/home-words.js";
import { householdOf } from "../lib/household.js";
import { dayBefore, fromOrUntil, monthDay, namesOneMonth } from "../lib/months.js";
import { isOnlyNot, mayTurnDown, saysNot, turnsDown } from "../lib/not.js";
import { nowOrNext } from "../lib/now-or-next.js";
import { aboutPermission, forbids, petsIn } from "../lib/pets.js";
import { PlainEnglish } from "../lib/plain-english.js";
import { checkFacts, findWords, NOT_THERE, saidTwice, sameWords } from "../lib/quotes.js";
import { isLimit, rentsIn } from "../lib/rents.js";
import { around, beforeTheWish, halfAround, halvesOf, sentencesOf } from "../lib/sentences.js";
import { FIELDS, openIn, parseValue, readField } from "../lib/swap-card.js";
import { flightsTo, holdsNumber, isAbout, isAboutAnother, namesStairs, onlyNoLift, theirWords } from "../lib/their-words.js";
import { bareAnswer } from "../lib/yes-no.js";
import { asAsked, askedFor } from "./asking.js";
import { sizeNext } from "./next-size.js";
import { withoutOthers } from "./others.js";
import { anywhere, readPlainly, sameAsNow, speaksOfNext } from "./plain-reader.js";
import { areasNamed, liftBeside, onlyPlaces, readValue } from "./second-opinion.js";
import { daysIn } from "./when.js";

/** The ways to say "not" in English, for a look at the words around a "no". */
const NOT_IN_ENGLISH = /n['’]?t\b|\b(?:not|no|never|none|nor|neither|without|hardly|cannot|rather than|instead of|rid of|(?:fed up|done|had enough) (?:with|of)|(?:tired|sick) of)\b/i;
/** More facts than this without the visitor's words, and more than with them, are no slip. */
const A_FEW = 3;
/** A message with fewer letters is one short sentence. It tells a few things at most. */
const ONE_SENTENCE = 80;
/** And one that names a month and nothing else: "en avril, s'il vous plaît". */
const A_WORD_OR_TWO = 30;
/** True for a short message without a comma or a second sentence. A word in it is about all the others. */
const isOneClause = (text) => text.length < ONE_SENTENCE && !/[,;:.!?،؛؟۔।]\s|[，。！？；：]|\n/.test(text.trim());

/** What a fact about the home now is when it is about the next one, with its value there. */
const AS_WISH = {
  home_beds: (beds) => ["want_beds_min", beds], home_stairs: (flights) => ["want_stairs_max", flights], home_rent: (rent) => ["want_rent_max", rent], home_lift: (lift) => ["want_lift_ok", lift],
  home_pets: (pets) => ["want_pets", pets], home_area: (area) => ["want_areas", [area]], home_outdoor: (kind) => ["want_outdoor", kind !== "none"],
};
/** What a wish is about in the home that somebody has now. "The same as now" fills one in from the other. */
const AS_NOW = { want_beds_min: "home_beds", want_stairs_max: "home_stairs", want_areas: "home_area", want_rent_max: "home_rent" };

const plainly = (words) => new PlainEnglish(words).text;
/** What the home of now has may be just what somebody looks for. A reader mixes these up more easily than two numbers. */
const WANTED_TOO = /^home_(?:lift|outdoor|pets)$/;

/** Fields that take a yes or a no, or a "none". */
const YES_OR_NO = /_(?:pets|lift|lift_ok|outdoor)$/;
/** Fields that count something, which code finds in the words of many languages. */
const COUNTS = /^(?:home_beds|home_stairs|want_beds_min|people)$/;
/** What a sentence about the day of a move has. "My dad had a stroke in the autumn" has none of it. */
const MOVES = /\b(?:mov(?:e|es|ing)|swap(?:ping)?|free|ready|available|leave|leaving|out|until|till|before|after|by|from|any ?time|earliest|latest|can|could|will|would|['’](?:ll|d)|want|like|hop(?:e|ing)|need|must|have to|has to|got to)\b/i;
/** So many flights stand for "any floor". */
const NO_LIMIT = 9;
/** What a card says of somebody who does not mind. */
export const ANY = { want_areas: "any", want_stairs_max: String(NO_LIMIT) };

/** What a field is about, whichever home and end of a range it stands for. */
const topicOf = ({ field }) => field.replace(/^(?:home|want)_|_(?:min|max|ok)$/g, "").replace("areas", "area");
const halfOf = ({ field }) => /^(?:home|want)_/.exec(field)?.[0];

/** With a lift to the door there are no stairs to climb, whatever floor it is. Some readers file the floor only. */
export function withLift(facts, text, known = null) {
  const [stairs, told = known === null ? undefined : { value: known }] = ["home_stairs", "home_lift"].map((field) => facts.find((one) => one.field === field));
  const quote = stairs && !told ? liftBeside(stairs.quote, text) : "";
  if (stairs && (told?.value || quote)) stairs.value = 0;
  // And without one there are, on any floor but the ground.
  if (stairs?.value === 0 && told?.value === false) stairs.value = flightsTo(stairs.quote) ?? 0;
  return quote ? [...facts, { field: "home_lift", value: true, quote }] : facts;
}

/** What the visitor has just written, beside what the page knows of them. */
export class Filing {
  /**
   * @param {object} notebook with what they have `said`, their `card`, the `facts` on it, the `areas`, and how to do the `reading`
   * @param {string} asked the field that the page has asked them for, or ""
   */
  constructor({ said, card, facts, areas, reading, foreign, language, english = "", before = {} }, asked = "") {
    Object.assign(this, { card, known: facts, areas, reading, foreign, language, english, asked });
    this.latest = said.at(-1) ?? "";
    /** The days in an answer that names nothing else, when the page has just said that the card has none. */
    this.when = this.daysAlone(openIn(before.offer ?? "").filter((field) => field.startsWith("move_")));
    // The last message goes first, so that its words count before the same words in an earlier one.
    this.source = [...said].reverse().join("\n");
    this.short = this.latest.length < ONE_SENTENCE;
    /** The home that the words speak of. If they do not say, the question that they answer does. */
    this.says = nowOrNext(this.latest);
    /** What code finds in English words by itself. */
    this.heard = foreign ? [] : readPlainly(this.latest, FIELDS[asked]?.ask);
    /** And in the translation of others. It helps where nobody can read a value, and never overrules one. */
    this.translated = foreign && english ? readPlainly(english, FIELDS[asked]?.ask) : [];
    const halves = [...new Set(this.heard.map(halfOf).filter(Boolean))];
    this.about = this.says || (halves.length === 1 ? halves[0].slice(0, -1) : speaksOfNext(this.latest) || asked.startsWith("want_") ? "want" : "home");
  }

  /** What a message that names no more than a time says to the `open` ends of the move: "April", "in spring", "en avril". */
  daysAlone(open) {
    const days = this.foreign ? [] : daysIn(this.latest, open);
    if (days.length) return days;
    // Two words such as "in aprile" are too few to tell a language by.
    const isAlone = (this.foreign ? this.latest.trim().length < A_WORD_OR_TWO : this.latest.trim().split(/\s+/).length < 3) && namesOneMonth(this.latest) && !fromOrUntil(this.latest) && !/\d/.test(this.latest);
    return isAlone ? open.map((field) => ({ field, value: monthDay(this.latest, field === "move_to"), quote: this.latest.trim() })).filter(({ value }) => value) : [];
  }

  /**
   * Sort what a reader has filed for the last message.
   *
   * @param {{field:string, value:*, quote:string}[]} filed
   * @param {{words:string, value:string}} notAreas the areas that they turn down, if the reader names any
   * @param {boolean} madeUp whether the reader has given their home a number that they never wrote
   * @param {{field:string, value:*, quote:string}[]} before what it has filed for this message in an earlier call
   * @returns {{kept:object[], dropped:object[], copies:string[], adds:boolean, translated:object[]}} what goes on the
   *   card, and what does not. `copies` are the fields that had the words of another one. `adds` says that the areas
   *   come on top of the others, and `translated` holds the quotes that nobody wrote when there are too many of them
   *   for a slip.
   */
  sort(filed, notAreas, madeUp = false, before = []) {
    const { latest, asked } = this;
    const place = anywhere(latest, asked) ?? this.unwanted(notAreas, filed);
    const careless = madeUp || this.isCareless(filed);
    const careful = !careless && this.isCareful(filed);
    // A number that nobody can place may still be right, if its words name no other topic. A day without a word of time never is, nor is a yes or a no about something else, unless the reader makes no slips at all.
    const strict = (field, words) => careless || field.startsWith("move_") || (YES_OR_NO.test(field) && !(careful && this.mayMean(filed.find((one) => one.field === field), words)));
    const fits = (field, words) => (/_area/.test(field) && areasNamed(words).length > 0) || (field === asked && YES_OR_NO.test(field)) || (field !== asked && strict(field, words) ? isAbout(field, words, this.source) : !isAboutAnother(field, words));
    const checked = checkFacts([...this.placed(filed, place).map((one) => this.inTheirCount(one)), ...before], this.source, { ...this.reading, reread: (field, words) => this.reread(field, words), correct: (field, words, value) => this.noWithoutNot(field, words, value) ?? this.reading.correct?.(field, words, value), isAbout: fits, about: this.about, sure: Boolean(this.says), half: (fact) => this.halfOfWords(fact), both: (...facts) => this.tellsBoth(facts) });
    checked.kept.push(...this.agreed(checked.dropped));
    this.rightEnd(checked.kept);
    const theirs = this.ofTheWriter(checked.kept).filter((fact) => !this.isOld(fact) && !this.isBare(fact) && !this.isEverywhere(fact, filed) && !this.isWish(fact, checked.kept) && !this.isGuess(fact) && !this.isPetOfTheirs(fact, checked.kept));
    theirs.push(...this.inOtherWords([...checked.doubled, ...checked.kept.filter((fact) => this.isBare(fact))], theirs));
    const kept = withLift(this.asWish(this.ownPets(this.inPlace(theirs.map((one) => this.counted(one)), [...checked.dropped, ...checked.doubled]))), this.source, this.card.home.lift);
    kept.push(...this.noLift(kept, filed));
    const instead = (field, value, quote) => { const at = kept.findIndex((one) => one.field === field); kept.splice(at < 0 ? kept.length : at, 1, { field, value, quote }); };
    // "April" alone is the whole month, whatever a reader has made of it.
    if (this.when.length) { for (const field of ["move_from", "move_to"]) { const at = kept.findIndex((one) => one.field === field); if (at >= 0) kept.splice(at, 1); } kept.push(...this.when); }
    // "Anywhere but the Hill" is not a wish for the Hill, whatever the model made of it.
    const wish = kept.find((one) => one.field === "want_areas");
    if (place && (place.value !== "any" || !wish)) {
      const left = this.areasLeft(place, wish?.value);
      instead("want_areas", left, wish && String(left) === String(wish.value) ? wish.quote : place.quote);
    }
    if (!place) this.notHere(kept);
    // "Northgate या Millrace" names two, and a small model now and then files the first one only.
    const listed = asked === "want_areas" && !place && onlyPlaces(latest) && !saysNot(latest) ? this.areasFrom(areasNamed(latest).sort((a, b) => latest.indexOf(a) - latest.indexOf(b))) : [];
    if (listed.some((slug) => !kept.find((one) => one.field === asked)?.value?.includes(slug))) instead(asked, listed, latest.trim());
    // "Район не має значення": a small model hears that there is no area, and files none, or the one where they live.
    const everywhere = this.foreign && !place && filed.some((one) => one.field === "want_areas") && (!wish || this.halfOfWords(wish) === "home_") ? theirWords("want_areas", "any", latest) : "";
    if (everywhere) instead("want_areas", parseValue("want_areas", "any", this.areas), everywhere);
    // "The same as now" is what the card says of the home.
    const now = AS_NOW[asked] && sameAsNow(latest) ? readField(this.card, AS_NOW[asked]) : null;
    if (now !== null) instead(asked, asked === "want_areas" ? [now] : now, latest.trim());
    // "Something smaller" counts from the bedrooms of now, also where a model has guessed a number.
    const size = sizeNext(this.heard.find(({ field }) => field === "want_beds_min")?.quote ?? "", kept.find(({ field }) => field === "home_beds")?.value ?? this.card.home.beds);
    if (size) {
      for (const field of ["want_beds_min", "want_beds_max"]) { const at = kept.findIndex((one) => one.field === field); if (at >= 0) kept.splice(at, 1); }
      kept.push(...size.map((one) => ({ ...one, value: Number(one.value) })));
    }
    if (ANY[asked] && anyWillDo(latest)) instead(asked, parseValue(asked, ANY[asked], this.areas), latest.trim());
    if (careless) this.readAgain(kept);
    const dropped = checked.dropped.filter((one) => !kept.some(({ field }) => field === one.field));
    // A small model now and then translates the words that it should copy.
    const translated = dropped.filter((one) => one.why === NOT_THERE);
    const many = (asked || !this.short) && translated.length + checked.reworded > Math.max(A_FEW, kept.length - checked.reworded);
    const copies = checked.doubled.map(({ field }) => field).filter((field) => !kept.some((one) => one.field === field));
    const more = kept.find((one) => one.field === "want_areas");
    return { kept, dropped, copies, adds: !place?.out && (saysAlso(latest, this.language) || saysAlso(this.english) || saysAlso(askedFor(asAsked(latest))) || Boolean(more && mindsNot(latest, more.quote))), translated: many ? translated : [] };
  }

  /**
   * A small model may file "2 people" with words that nobody wrote. When code finds the same
   * in its English version, two readings agree, and the sentence at that place in the
   * visitor's own message bears it out.
   */
  agreed(dropped) {
    const [theirs, english] = [this.latest, this.english].map(sentencesOf);
    if (theirs.length !== english.length) return [];
    const plain = (field, value) => [parseValue(field, value, this.areas) ?? ""].flat().sort().join();
    // "First floor" is up a flight in one language and on the ground in another.
    return dropped.filter(({ field, why }) => why === NOT_THERE && !field.includes("stairs")).flatMap(({ field, value }) => {
      const told = this.translated.find((one) => one.field === field && plain(field, one.value) === plain(field, value));
      const quote = told && theirs[english.findIndex((sentence) => sentence.includes(told.quote))];
      return quote ? [{ field, value: parseValue(field, value, this.areas), quote }] : [];
    });
  }

  /** "Bis Ende Mai" is the last day, and "ab Mai" the first one, whichever of the two a reader has filed. */
  rightEnd(kept) {
    if (!this.foreign) return;
    for (const [field, way, other] of [["move_from", "until", "move_to"], ["move_to", "from", "move_from"]]) {
      const at = kept.findIndex((one) => one.field === field);
      const said = at < 0 ? "" : around(kept[at].quote, this.source).flat().map(({ part }) => part).filter(namesOneMonth).join(" ");
      if (!namesOneMonth(said) || fromOrUntil(said) !== way) continue;
      const [{ quote }] = kept.splice(at, 1);
      const value = way === "from" ? monthDay(said) : dayBefore(said) ?? monthDay(said, true);
      if (value && !kept.some((one) => one.field === other) && readField(this.card, other) === null) kept.push({ field: other, value, quote });
    }
  }

  /** What some words say of a field, for a reader that has written no usable value: "garden" out of "we don't need a garden" is a no. */
  reread(field, words) {
    const heard = this.heard.find((one) => one.field === field);
    if (heard) return heard.value;
    const value = readValue(field, words) ?? (field.endsWith("_pets") ? petsIn(words) : undefined);
    if (value === undefined) return parseValue(field, words, this.areas) === undefined ? this.translated.find((one) => one.field === field)?.value : undefined;
    const denied = value === "yes" && around(words, this.latest).flat().some(({ part }) => saysNot(part));
    return denied ? "no" : value;
  }

  /** "The garden's a jungle" is a garden, and no "none". Code says so for a "no" with no "not" beside its words, when it hears the opposite in the same English words. */
  noWithoutNot(field, words, value) {
    if (![false, "none"].includes(value) || !YES_OR_NO.test(field)) return undefined;
    // "But I shan't need one" has its "not" in front, and "the garden's a jungle I can't keep up with" has one that is about something else.
    const before = this.partsWith(words).map((part) => part.slice(0, part.toLowerCase().indexOf(words.toLowerCase()) + words.length));
    if ([words, ...before].some((said) => saysNot(said) || NOT_IN_ENGLISH.test(said))) return undefined;
    const heard = this.heard.find((one) => one.field === field && sameWords(one, { quote: words }));
    const told = heard && parseValue(field, heard.value, this.areas);
    return [undefined, false, "none"].includes(told) ? undefined : told;
  }

  /** "Near the gurdwara, Ropewalks" names one area. A small model adds the one where they live now, and only "the same area or Ropewalks" says so. */
  notHere(kept) {
    const [wish, home] = ["want_areas", "home_area"].map((field) => kept.find((one) => one.field === field));
    const here = home?.value ?? this.card.home.area;
    const named = wish ? this.areasFrom(areasNamed(wish.quote)) : [];
    const heard = this.areasFrom(this.heard.find((one) => one.field === "want_areas")?.value ?? "");
    const same = heard.includes(here) || (wish && around(wish.quote, this.source).flat().some(({ part }) => AREA.test(part)));
    if (named.length && !same && wish.value?.length > 1 && wish.value.includes(here) && !named.includes(here)) wish.value = wish.value.filter((slug) => slug !== here);
  }

  /** Whether code finds these very facts in English words by itself, each at a place or with a value of its own: "from 2 bedrooms to 1". */
  tellsBoth(facts) {
    const heard = facts.map(({ field, value }) => this.heard.find((one) => one.field === field && String(parseValue(field, one.value, this.areas)) === String(value))?.quote);
    return heard.every(Boolean) && [heard, facts.map(({ value }) => String(value))].some((some) => new Set(some).size === facts.length);
  }

  /** Whether the words of a fact are about the home now or the next one, or "" when code finds them on neither side, or on both. */
  halfOfWords(fact) {
    if (this.foreign) {
      const rent = fact.field.includes("rent");
      const half = rent && isLimit(around(fact.quote, this.source).flat().map(({ part }) => part).join(" ")) ? "want" : halfAround(fact.quote, this.source);
      // "I can't climb stairs" is a wish wherever it stands, and a rent that is no limit is what somebody pays now.
      if (!half && fact.field.includes("_stairs") && saysNot(fact.quote)) return "want_";
      return half ? `${half}_` : rent || beforeTheWish(fact.quote, this.latest) ? "home_" : "";
    }
    const halvesIn = (facts) => [...new Set(facts.filter((one) => topicOf(one) === topicOf(fact)).map(halfOf))];
    const halves = halvesIn(this.heard.filter((one) => sameWords(one, fact)));
    if (halves.length) return halves.length === 1 ? halves[0] : "";
    // By itself, a part of a sentence is about the home they have, unless it says something else: "ground floor only".
    const near = halvesIn(around(fact.quote, this.source).flat().flatMap(({ part }) => readPlainly(part)));
    return near.join() === "want_" ? "want_" : "";
  }

  /** What only the wishes tell is no fact about the home they have, whatever a small model files: "no lift for us". */
  isWish(fact, facts) {
    const wished = (one) => halfOf(one) === "want_" && topicOf(one) === topicOf(fact);
    return !this.foreign && halfOf(fact) === "home_" && facts.some(wished) && this.halfOfWords(fact) === "want_";
  }

  /** The parts of sentences that hold some words. */
  partsWith(quote) {
    return around(quote, this.source).flat().map(({ part }) => part);
  }

  /** "The stairs here are doing my back in" says nothing of how many there are. In English every number of flights has a word that code knows. And "my dad had a stroke in the autumn" is no day for a move. */
  isGuess({ field, value, quote }) {
    if (field === "want_areas" && value?.length > 1) return this.isAreaGuess(value, quote);
    if (field.includes("_stairs") && onlyNoLift(quote)) return true;
    if (this.foreign) return false;
    if (field.startsWith("move_")) return field !== this.asked && !this.heard.some((one) => one.field.startsWith("move_") && sameWords(one, { quote })) && !sentencesOf(this.source).some((sentence) => sentence.includes(quote) && MOVES.test(sentence));
    return field.includes("_stairs") && value > 0 && value < NO_LIMIT && !around(quote, this.source).flat().some(({ part }) => /\d|\bone\b|\ban? flight/i.test(plainly(part)));
  }

  /** All areas in a row for words that say nothing of a place, "somewhere quiet", or some for words that name another one. */
  isAreaGuess(slugs, quote) {
    const named = this.areasFrom(areasNamed(quote));
    if (named.length) return !named.some((slug) => slugs.includes(slug)) && !this.partsWith(quote).some(mayTurnDown);
    return slugs.length === Object.keys(this.areas).length && !anywhere(quote) && !theirWords("want_areas", "any", quote);
  }

  /** "Mam psa" is about the dog that comes along, and tells nothing of what the landlord allows now. */
  isPetOfTheirs({ field, value, quote }, facts) {
    if (field !== "home_pets" || !petsIn(quote) || facts.find((one) => one.field === "want_pets")?.value !== value) return false;
    if (!this.foreign) return !this.heard.some((one) => one.field === field);
    const wished = around(quote, this.source, halvesOf(this.source)).flat().every(({ own }) => own === "want");
    return wished || !this.isRule(quote);
  }

  /** Whether some words about pets tell what a landlord allows. For one word, "animales", the words around it say so. */
  isRule(quote) {
    return (/\s/.test(quote) ? [quote] : this.partsWith(quote)).some((part) => aboutPermission(part) || forbids(part));
  }

  /** A small model may name a floor in words of its own and take the number out of them: "最高到二楼" is up one flight, not two. */
  inTheirCount(fact) {
    const floor = this.foreign && fact.field.includes("_stairs") && !findWords(fact.quote, this.source) ? flightsTo(fact.quote) : undefined;
    return floor === undefined ? fact : { ...fact, value: floor };
  }

  /** What the visitor's own words say of a field that counts something, when they say one thing and no other fact has taken them. Otherwise null. */
  told(field, facts) {
    const said = [0, 1, 2, 3, 4, 5, 6, 7].map((value) => ({ field, value, quote: theirWords(field, value, this.latest) || (field === "people" ? householdOf(value, this.latest) : "") }))
      // "No stairs any more" is a wish, also where no word says so.
      .filter(({ value, quote }) => quote && !(field === "home_stairs" && value === 0 && saysNot(quote)));
    return said.length === 1 && this.isFree(said[0], facts) ? said[0] : null;
  }

  /** Whether no other fact has taken the words of this one. For a wish in another language they have to stand in a part that speaks of the next home. That there is no pet is about those who move, wherever it stands. */
  isFree(fact, facts) {
    const taken = facts.some((one) => topicOf(one) === topicOf(fact) && sameWords(one, fact));
    return !taken && (halfOf(fact) !== "want_" || !this.foreign || (fact.field === "want_pets" && !fact.value) || halfAround(fact.quote, this.latest) === "want");
  }

  /** Facts that are `lost` because of their words, with others that say the same: "لفٹ کے بھروسے ہم نہیں رہنا چاہتے" for a "نہیں" alone. */
  inOtherWords(lost, facts) {
    if (!this.foreign) return [];
    return lost.map((fact) => ({ ...fact, quote: theirWords(fact.field, fact.value, this.latest) })).filter((fact) => fact.quote && !facts.some((one) => one.field === fact.field) && this.isFree(fact, facts));
  }

  /** The words that turn down a lift. A card that says how many stairs somebody can climb says that a lift is all right too, unless they tell otherwise, so nobody may miss that. */
  noLift(facts, filed) {
    const [stairs, lift] = ["want_stairs_max", "want_lift_ok"].map((field) => facts.some((one) => one.field === field));
    const fine = filed.some((one) => one.field === "want_lift_ok" && parseValue(one.field, one.value) === true);
    if (!stairs || lift || fine || this.card.wants.liftOk !== null) return [];
    const heard = this.heard.find((one) => one.field === "want_lift_ok" && one.value === "no")?.quote;
    return [{ field: "want_lift_ok", value: false, quote: this.foreign ? theirWords("want_lift_ok", false, this.latest) : heard }].filter((fact) => fact.quote && this.isFree(fact, facts));
  }

  /**
   * In the languages where code finds a number and what it counts, it helps a reader that has
   * looked in the wrong place: the bedrooms and the floor that somebody looks for are not the
   * ones that they have. When the text tells of theirs in other words, those count. "I don't
   * want to depend on a lift" is a wish, and tells nothing of the house where they live.
   */
  inPlace(facts, dropped) {
    if (!this.foreign) return this.asHeard(facts);
    const other = { home_: "want_", want_: "home_" };
    const moved = facts.flatMap((fact) => {
      const counts = COUNTS.test(fact.field) || fact.field === "want_beds_max";
      if (WANTED_TOO.test(fact.field) && around(fact.quote, this.source, halvesOf(this.source)).flat().every(({ own }) => own === "want")) {
        const [field, value] = AS_WISH[fact.field](fact.value);
        return facts.some((one) => one.field === field) ? [] : [{ field, value, quote: fact.quote }];
      }
      // "भाडा ६५० सम्म" is the most that somebody could pay, though it begins with the word for a rent.
      if (fact.field === "home_rent" && !facts.some(({ field }) => field === "want_rent_max") && this.partsWith(fact.quote).every((part) => isLimit(part) && rentsIn(part).length === 1)) return [{ ...fact, field: "want_rent_max" }];
      if (!counts || fact.field === "people" || this.halfOfWords(fact) !== other[halfOf(fact)]) return [fact];
      const copied = facts.some((one) => topicOf(one) === topicOf(fact) && halfOf(one) === other[halfOf(fact)] && sameWords(one, fact));
      return [this.told(fact.field, facts) ?? (copied ? null : fact)].filter(Boolean);
    });
    const lost = dropped.filter(({ field }) => COUNTS.test(field) && !moved.some((one) => one.field === field));
    return [...moved, ...lost.map(({ field }) => this.told(field, moved)).filter(Boolean)];
  }

  /**
   * In English code hears for itself that "we need a garden" is about the next home. When a
   * reader has put those words down for the home of now, and the message tells nothing else of
   * that, the wish counts.
   */
  asHeard(facts) {
    const heard = (half, fact) => this.heard.find((one) => halfOf(one) === half && topicOf(one) === topicOf(fact));
    return facts.flatMap((fact) => {
      const wish = WANTED_TOO.test(fact.field) && !heard("home_", fact) && heard("want_", fact);
      const [theirs, ours] = [fact.quote, wish?.quote ?? ""].map(plainly);
      const isWish = wish && (theirs.includes(ours) || ours.includes(theirs)) && around(fact.quote, this.source, halvesOf(this.source)).flat().every(({ own }) => own === "want");
      if (!isWish) return [fact];
      return facts.some(({ field }) => field === wish.field) ? [] : [{ ...wish, value: parseValue(wish.field, wish.value, this.areas) }];
    });
  }

  /** "My wife and our four children" are six, and a small model may add up to five. When its number does not stand in the words, the one that they name themselves is right, or the one that code counts in the English version. */
  counted(fact) {
    // "Dy kate me shkallë" has two flights, also when only "shkallë" was filed for them.
    if (this.foreign && fact.field.includes("_stairs") && fact.value > 0 && fact.value < NO_LIMIT && flightsTo(fact.quote) === undefined && ![1, 2, 3, 4, 5, 6, 7].some((n) => holdsNumber(fact.quote, n))) {
      const told = new Set(around(fact.quote, this.latest).flat().map(({ part }) => flightsTo(part)).filter((flights) => flights !== undefined));
      return told.size === 1 ? { ...fact, value: [...told][0] } : fact;
    }
    if (!this.foreign || fact.field !== "people" || holdsNumber(fact.quote, fact.value) || householdOf(fact.value, fact.quote)) return fact;
    const named = [2, 3, 4, 5, 6].find((n) => householdOf(n, fact.quote)) ?? this.translated.find((one) => one.field === "people")?.value;
    return named === undefined ? fact : { ...fact, value: Number(named) };
  }

  /** "I have no pets" and "kutta saath aayega" (the dog comes along) tell who moves, and not what a landlord allows. */
  ownPets(facts) {
    const theirs = (one) => (this.foreign ? one.value && petsIn(one.quote) === "yes" && !this.isRule(one.quote) : !aboutPermission(one.quote) && this.halfOfWords(one) === "want_");
    const mixedUp = (one) => one.field === "home_pets" && theirs(one);
    return facts.some((one) => one.field === "want_pets") ? facts : facts.map((one) => (mixedUp(one) ? { ...one, field: "want_pets" } : one));
  }

  /** A reader that fills the whole form with "none" and "any", or that quotes what nobody wrote, has not read closely. */
  isCareless(filed) {
    return filed.filter(({ quote }) => /[\p{L}\d]/u.test(quote) && !findWords(quote, this.latest)).length > 1;
  }

  /**
   * A reader that copies every word as it stands, and files none where it has no business. When
   * code knows no word for a topic in such a quote, the reader may well know more: "wherever I
   * land next, he lands too" is about the parrot. Small models use some words twice, or three times.
   */
  isCareful(filed) {
    const told = filed.filter(({ quote }) => /[\p{L}\d]/u.test(quote));
    const elsewhere = (one) => told.some((other) => topicOf(other) !== topicOf(one) && sameWords(other, one));
    return told.every((one) => findWords(one.quote, this.source) && !isAboutAnother(one.field, one.quote) && (!elsewhere(one) || isAbout(one.field, one.quote, this.source)));
  }

  /** Whether such words can say what a careful reader has filed. A "no" has a "not" beside it: "he likes the water" is none to a garden. */
  mayMean({ field, value } = {}, words) {
    return ![false, "none"].includes(parseValue(field, value, this.areas)) || this.partsWith(words).some(saysNot);
  }

  /**
   * What such a reader has `kept` gets better with what code hears in English words: a fact
   * goes to the home that its words speak of, a number has to stand in them, and what is
   * missing comes on top. What a careful reader leaves out it leaves out for a reason.
   */
  readAgain(kept) {
    const heard = this.heard.map(({ field, value, quote }) => ({ field, value: parseValue(field, value, this.areas), quote })).filter(({ field, value }) => field !== "home_number" && value !== undefined);
    const counts = (one) => typeof one.value === "number" && !/\d|\ban?\b/.test(plainly(one.quote));
    for (const fact of [...kept]) {
      const half = !this.foreign && this.halfOfWords(fact);
      if ((half && half !== halfOf(fact)) || (counts(fact) && heard.some((one) => one.field === fact.field && !counts(one)))) kept.splice(kept.indexOf(fact), 1);
    }
    const taken = (one) => kept.some((fact) => fact.field === one.field || (topicOf(fact) === topicOf(one) && sameWords(fact, one) && !saidTwice(fact, one, this.latest)));
    kept.push(...heard.filter((one) => readField(this.card, one.field) === null && !taken(one)));
  }

  /** Nobody lives in two areas: "Millrace ginge auch" is about where they would go, and so is "no queremos vivir en Harbour". */
  placed(filed, place) {
    if (this.says === "home" || !this.card.home.area) return filed;
    const aside = this.short && place?.out ? this.areasFrom(place.out) : [];
    const another = saysAlso(this.latest, this.language) && !filed.some((one) => one.field === "want_areas");
    return filed.filter(({ field, value }) => field !== "home_area" || !aside.includes(parseValue(field, value, this.areas)))
      .map((one) => (another && one.field === "home_area" ? { ...one, field: "want_areas" } : one));
  }

  /**
   * Earlier words tell nothing new about a line of the card that is filled in, nor about one
   * home when they already tell about the other. When the page has just asked, "the same as
   * now" may well point back to them.
   */
  isOld(fact) {
    if (fact.field === this.asked || this.latest.includes(fact.quote)) return false;
    const other = (one) => halfOf(one) && halfOf(one) !== halfOf(fact) && sameWords(one, fact);
    return readField(this.card, fact.field) !== null || Boolean(halfOf(fact) && this.known.some(other));
  }

  /** "Walter pays £520" is no news of the writer's rent, once their card says what it is. */
  ofTheWriter(facts) {
    if (this.foreign || this.asked) return facts;
    const left = withoutOthers(this.latest, facts);
    return facts.filter((one) => left.includes(one) || readField(this.card, one.field) === null);
  }

  /** A yes or a no alone answers what the page has asked. It tells nothing else. */
  isBare({ field, quote }) {
    return field !== this.asked && (bareAnswer(quote) || isOnlyNot(quote));
  }

  /** A small model now and then files one short sentence under every heading. Then only the one that code hears in it counts. */
  isEverywhere({ field, quote }, filed) {
    const words = filed.find((one) => one.field === field)?.quote;
    const topics = new Set(filed.filter((one) => one.quote === words).map(topicOf));
    if (this.asked || !this.short || topics.size <= A_FEW) return false;
    if (field.endsWith("_pets")) return !petsIn(quote);
    if (field.includes("area")) return !areasNamed(quote).length;
    return !readPlainly(quote).some((one) => topicOf(one) === topicOf({ field }));
  }

  /**
   * One short sentence with one fact in it is about the next home when its verb says so, and a
   * small model does not always hear that: "Il nous faut un jardin" is no garden that they have.
   * In a longer message the words around the fact have to say so, and the card has to know already
   * what is so now: "Fikrimi değiştirdim, bir kat merdiven çıkabilirim".
   */
  asWish(facts) {
    const [one] = facts;
    if (this.foreign && this.says === "want" && facts.length > 1 && isOneClause(this.latest)) return this.allWishes(facts);
    if (facts.length !== 1 || !AS_WISH[one.field]) return facts;
    // "4, but we don't need them all" answers what the page has asked of the home now.
    if (!this.foreign && one.field === this.asked && this.heard.some(({ field }) => field === one.field)) return facts;
    if (!isOneClause(this.latest) && !(readField(this.card, one.field) !== null && this.says === "want" && this.halfOfWords(one) === "want_")) return facts;
    // "Wir haben keine Haustiere" is about those who move. What a landlord allows has other words.
    if (this.says !== "want" && !(one.field === "home_pets" && this.foreign && !aboutPermission(this.latest))) return facts;
    const [field, value] = AS_WISH[one.field](one.value);
    return [{ field, value, quote: one.quote }];
  }

  /** All facts of one clause in another language that is about the next home: "A home with a lift would do too" says nothing of the stairs that somebody climbs now. */
  allWishes(facts) {
    const named = facts.filter(({ field, quote }) => !AS_WISH[field] || (field === "home_stairs" ? namesStairs(this.latest) : isAbout(field, quote, this.latest)));
    const wishes = named.map((one) => (AS_WISH[one.field] ? Object.fromEntries([...["field", "value"].map((key, i) => [key, AS_WISH[one.field](one.value)[i]]), ["quote", one.quote]]) : one));
    return wishes.filter((one, at) => wishes.findIndex(({ field }) => field === one.field) === at && !(AS_WISH[named[at].field] && facts.some(({ field }) => field === one.field)));
  }

  /** The areas that some names mean, or a line of them. */
  areasFrom(names) {
    const said = [names].flat().join(", ");
    return parseValue("want_areas", said, this.areas) ?? parseValue("want_areas", areasNamed(said).join(", "), this.areas) ?? [];
  }

  /**
   * The areas that a reader says the visitor turns down, as `anywhere` tells them. The last
   * message has to name them. One that the reader files as a wish too stays a wish, unless the
   * message can only turn it down: small models hear the name in "Emme halua asua Harbourissa"
   * and miss the "not".
   */
  unwanted(notAreas, filed) {
    const { latest } = this;
    const [wish, home] = ["want_areas", "home_area"].map((field) => filed.find((one) => one.field === field));
    const clear = Boolean(this.foreign) && isOneClause(latest) && turnsDown(latest);
    const denied = clear || /\b(?:not|no|never|without|except)\b/i.test(wish?.value);
    const said = notAreas ?? (denied ? wish ?? home : undefined);
    const named = this.areasFrom(areasNamed(latest));
    const [wished, down] = [notAreas && wish, said].map((one) => (one ? this.areasFrom(one.value).filter((slug) => named.includes(slug)) : []));
    // Small models also name the area where somebody lives, though nothing there says that they want to leave it.
    const lives = (slug) => this.foreign && [home?.value].flatMap((one) => this.areasFrom(one ?? "")).includes(slug) && !around(areasNamed(latest).find((name) => this.areasFrom(name).includes(slug)), latest).flat().some(({ part }) => mayTurnDown(part));
    const out = down.filter((slug) => clear || !(wished.includes(slug) || lives(slug)));
    return out.length ? { quote: findWords(said.words ?? said.quote, latest) || areasNamed(latest)[0], out, others: wished.filter((slug) => !out.includes(slug)) } : null;
  }

  /**
   * The areas that are left when the visitor turns some down: the others that they name in the
   * same breath, or else the ones on their card, or a few that the reader has filed as a `wish`
   * and that are not where they live now. Null when none is left, so the page asks again.
   */
  areasLeft({ value, out, others }, wish) {
    if (!out) return parseValue("want_areas", value, this.areas);
    const slugs = (names) => parseValue("want_areas", names.join(", "), this.areas) ?? [];
    const left = (areas) => (areas ?? []).filter((slug) => !slugs(out).includes(slug));
    const { areas } = this.card.wants;
    const [read, all] = [left(wish), left(Object.keys(this.areas))];
    const home = parseValue("home_area", readPlainly(this.latest).find((one) => one.field === "home_area")?.value, this.areas) ?? this.card.home.area;
    return [
      slugs(others),                                                     // "not Harbour, Canalside would be nice"
      left(areas),                                                       // what the card says already
      read.length < all.length && read.join() !== home ? read : [],      // a reader that files all the rest has made no choice
      areas?.length ? [] : all,                                          // nobody has named any yet
    ].find((some) => some.length) ?? null;
  }
}
