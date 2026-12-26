// The four visitors' own words must lead to the same card that their landlord publishes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { saysAlso } from "../src/lib/also.js";
import { anywhere, livesIn, readPlainly } from "../src/site/js/plain-reader.js";
import { liftBeside, readBetter, readValue, wordsFor } from "../src/site/js/second-opinion.js";
import { VISITORS } from "../src/site/js/visitors.js";
import { STORIES } from "./support/stories.mjs";
import { checkFacts } from "../src/lib/quotes.js";
import { AREA_ALIASES, readBoardCard } from "../src/lib/town-story.js";
import { FIELDS, blankCard, readField, writeField } from "../src/lib/swap-card.js";

const values = (text, question) => Object.fromEntries(readPlainly(text, question).map(({ field, value }) => [field, value]));

test("wishes are not taken for the home, and the other way round", () => {
  assert.deepEqual(values("We live in a 2 bedroom flat in Northgate, second floor, no lift, £470 a month. Two adults and one child. We'd love 2 or 3 bedrooms in Millrace or Harbour."), {
    home_beds: "2", home_stairs: "2", home_lift: "no", home_area: "northgate", home_rent: "470", people: "3", want_beds_max: "3", want_beds_min: "2", want_areas: "millrace, harbour",
  });
  assert.deepEqual(values("Ground floor or one flight at most, up to £590, any time from March until June."), { move_from: "2027-03-01", move_to: "2027-06-30", want_stairs_max: "1", want_rent_max: "590" });
  assert.deepEqual(values("3 bed house in Millrace, garden, £610 a month, for a 2 bed in Canalside or Harbour."), { home_beds: "3", home_area: "millrace", home_rent: "610", home_outdoor: "garden", want_beds_max: "2", want_beds_min: "2", want_areas: "canalside, harbour" });
});

test(`${STORIES.length} stories in other people's words`, () => {
  const count = { facts: 0, missing: 0, wrong: [], extra: [] };
  const plain = (value) => String(value).toLowerCase().split(", ").sort().join(", ");
  for (const [text, wanted] of STORIES) {
    const got = values(text);
    for (const [field, value] of Object.entries(wanted)) {
      count.facts += 1;
      if (!(field in got)) count.missing += 1;
      else if (plain(got[field]) !== plain(value)) count.wrong.push(`${field} is ${got[field]}, not ${value}: ${text}`);
    }
    // "Three bedrooms or more" and "2 beds" tell the fewest. Some keys leave the most open.
    count.extra.push(...Object.keys(got).filter((field) => !(field in wanted) && field !== "want_beds_max").map((field) => `${field} is ${got[field]}, and nobody said so: ${text}`));
  }
  assert.ok(count.missing < count.facts * 0.01, `${count.missing} of ${count.facts} facts are missing`);
  assert.deepEqual([count.wrong, count.extra], [[], []]);
});

for (const [question, answer, expected] of [
  ["How many bedrooms does your home have now?", "2", { home_beds: "2" }],
  ["How many bedrooms do you need next?", "two or three", { want_beds_max: "3", want_beds_min: "2" }],
  ["How do you get to your front door: how many flights of stairs, or a lift?", "Lift", { home_stairs: "0", home_lift: "yes" }],
  ["Which area is your home in?", "Harbour", { home_area: "harbour" }],
  ["What is your rent a month?", "about 500", { home_rent: "500" }],
  ["How many flights of stairs could you manage?", "none", { want_stairs_max: "0" }],
  ["Which areas would you move to?", "Hill or Harbour", { want_areas: "hill, harbour" }],
  ["Which areas would you move to?", "Harbor or Ropewalk", { want_areas: "harbour, ropewalks" }],
  ["", "I live in a one bedroom apartment in Harbor and want two bedrooms on Saint Brigid's Hill.", { home_beds: "1", home_area: "harbour", want_beds_max: "2", want_beds_min: "2", want_areas: "hill" }],
  ["What is the most rent you could pay?", "600", { want_rent_max: "600" }],
  ["How many bedrooms does your home have now?", "Tell me about MC-08 and SB-19", {}],
  ["How many bedrooms does your home have now?", "I'm in MC-08", { home_number: "MC-08" }],
  ["", "I'm in HR-12, can you tell me about MC-08?", { home_number: "HR-12" }],
  ["", "Hello, I want to ask about swapping HR-12.", { home_number: "HR-12" }],
  ["", "Zeig mir bitte CQ-05.", {}],
  // Something else than what was asked.
  ["What is the most rent you could pay?", "Actually my rent is £451.", { home_rent: "451" }],
  ["What is the most rent you could pay?", "We'd take the Hill too.", { want_areas: "hill" }],
  ["How many bedrooms do you need next?", "we are three people", { people: "3" }],
  ["How many bedrooms does your home have now?", "We could go up to £620 now.", { want_rent_max: "620" }],
  ["", "I could manage one flight of stairs.", { want_stairs_max: "1" }],
  ["", "We need one bedroom, and four flights of stairs are fine.", { want_beds_max: "1", want_beds_min: "1", want_stairs_max: "4" }],
  ["", "Millrace ginge auch.", { want_areas: "millrace" }],
  // Two numbers, and an amount over a thousand.
  ["How many bedrooms do you need next?", "between two and three", { want_beds_max: "3", want_beds_min: "2" }],
  ["How many bedrooms do you need next?", "2-3", { want_beds_max: "3", want_beds_min: "2" }],
  ["What is your rent a month?", "£1,100", { home_rent: "1100" }],
  ["Shall I knock on the four doors?", "We need between 2 and 4 bedrooms", { want_beds_max: "4", want_beds_min: "2" }],
  ["Shall I knock on the four doors?", "My rent is £1,100 a month.", { home_rent: "1100" }],
  // "We need" may stand behind the number, and "OK too" behind the area.
  ["Shall I knock on the four doors?", "sorry its 3 bedrooms we need", { want_beds_max: "3", want_beds_min: "3" }],
  ["Shall I knock on the four doors?", "sorry, it's 3 bedrooms we've got", { home_beds: "3" }],
  ["", "I want to live at the Harbour. One bedroom I have, two bedrooms I want.", { home_beds: "1", want_beds_max: "2", want_beds_min: "2", want_areas: "harbour" }],
  // An "instead" at the end tells nothing of the beginning.
  ["", "Third floor, no lift. One bedroom, £410 a month, Northgate. And don't offer me a lift instead, they break.", { home_stairs: "3", home_lift: "no", home_beds: "1", home_rent: "410", home_area: "northgate", want_lift_ok: "no" }],
  ["", "actually millrace is ok too, as well as canalside", { want_areas: "millrace, canalside" }],
  ["", "Moving in June or July would suit us.", { move_from: "2027-06-01", move_to: "2027-07-31" }],
  ["", "I have a garden here, but I shan't need one in the next place.", { home_outdoor: "garden", want_outdoor: "no" }],
  ["", "The kids are climbing over each other in our two bedrooms.", { home_beds: "2" }],
  // "Now" is about the home of today, also when it is put right.
  ["Shall I knock on the four doors?", "Sorry, I meant 1 bedroom now not 2", { home_beds: "1" }],
  ["Shall I knock on the four doors?", "It's one bedroom now, sorry", { home_beds: "1" }],
  ["Shall I knock on the four doors?", "Oh, two bedrooms now, not three", { home_beds: "2" }],
  ["How many bedrooms do you need next?", "Sorry, it's one bedroom now, not two", { home_beds: "1" }],
  ["Shall I knock on the four doors?", "make it two bedrooms now", { want_beds_max: "2", want_beds_min: "2" }],
  // A landlord whom this page does not know yet.
  ["", "I live in NL-02.", { home_number: "NL-02" }],
]) test(`"${answer}" answers "${question}"`, () => assert.deepEqual(values(answer, question), expected));

test("a rent that goes up to an amount is no limit", () => {
  const rents = (text) => Object.fromEntries(readPlainly(text).filter(({ field }) => /_rent/.test(field)).map(({ field, value }) => [field, String(value)]));
  for (const text of ["My landlord is putting the rent up to £470", "The rent is going up to £470", "my rent goes up to £470 in April", "my rent is up to £470 now", "rent will rise to £470"]) assert.deepEqual(rents(text), { home_rent: "470" }, text);
  for (const text of ["we can go up to £600", "rent up to £600", "raise my limit to £600", "put my limit up to £600", "the rent could go up to £600"]) assert.deepEqual(rents(text), { want_rent_max: "600" }, text);
});

test("two amounts in one breath, the rent and the limit", () => {
  for (const text of ["It's £611 a month and we want 550 at the very most.", "The rent is six hundred and eleven a month, and we want five fifty at the very most."]) assert.deepEqual(values(text), { home_rent: "611", want_rent_max: "550" }, text);
});

test("the number of somebody's own home, and not of one that they ask about", () => {
  for (const [text, number] of [
    ["I live in HR-12", "HR-12"], ["My home is HR-12.", "HR-12"], ["we're in hr 12 now", "HR-12"], ["I am in home HR-12", "HR-12"], ["HR-12 is mine", "HR-12"], ["Our flat: MC-08", "MC-08"], ["my home number is SB-07", "SB-07"], ["I live with my two sons in HR-12", "HR-12"], ["We rent NL-02, a small flat", "NL-02"],
    ["What about HR-12?", ""], ["Can I live in MC-08?", ""], ["Does HR-12 want my home?", ""], ["Would MC-08 take my flat?", ""], ["MC-08 is my favourite", ""], ["I'd like to live in MC-08", ""], ["Tell me about my neighbours in HR-12", ""], ["I live in flat 12", ""], ["HR-12", ""],
  ]) assert.equal(livesIn(text), number, text);
});

test("words that add something, in several languages", () => {
  for (const text of ["We'd take Millrace too.", "Millrace ginge auch.", "También nos valdría Millrace.", "Millrace też może być."]) assert.ok(saysAlso(text), text);
  for (const text of ["It is too expensive in Ropewalks, so Millrace", "Only Millrace.", "Nur Millrace"]) assert.ok(!saysAlso(text), text);
});

test("a household counts everybody it names, and nobody it leaves open", () => {
  for (const [words, people] of [
    ["just me and my daughter", 2], ["It's just me and my two kids", 3], ["me and my elderly mother", 2], ["We are a couple with two kids", 4], ["Couple + 1 toddler", 3], ["me+my son", 2], ["my partner, my son and me", 3], ["My wife and I have two kids", 4],
    ["Me, my husband, two kids and a dog", 4], ["two adults and a baby", 3], ["me, my wife and our twins", 4], ["I live with my parents and my brother", 4], ["just me and the cat", 1], ["Just me.", 1], ["I live alone with my cat", 1],
    ["my husband and I, and a baby on the way", 2], ["Me and my partner, and a baby is due in May", 2],
    ["me and my kids", undefined], ["just me and my kids", undefined], ["I have two kids", undefined], ["a couple of weeks", undefined], ["my son and my daughter go to school here", undefined],
  ]) assert.equal(values(words).people, people && String(people), words);
});

test("whoever moves in counts too, and nobody guesses how many are \"us\"", () => {
  const people = (text) => values(text).people;
  assert.equal(people("My rent is £435. My son will be returning to live with me, so we will need two bedrooms."), "2");
  assert.equal(people("My husband and I have one bedroom. My mum is moving in with us."), "3");
  assert.equal(people("I live alone but my dad is moving in with me."), "2");
  assert.equal(people("Me and my son live in Harbour. My son lives with me all the time."), "2");
  assert.equal(people("We are living in Harbour with my wife and son."), "3");
  for (const open of ["My mum is coming to live with us.", "My son stays with me every other weekend.", "My son doesn't live with me.", "One bedroom is sufficient for me, and I am looking in Harbour.", "Third floor, no lift. With two teenagers we need three bedrooms."]) assert.equal(people(open), undefined, open);
});

test("the English of a translation: other words for the same things", () => {
  const told = [
    ["We are open to any location.", { want_areas: "any" }], ["The neighborhood is not important to us.", { want_areas: "any" }], ["A flat in any neighborhood, floor doesn't matter.", { want_areas: "any", want_stairs_max: "9" }],
    ["Floor level is not important!", { want_stairs_max: "9" }], ["We are looking for a flat, no problem with floors.", { want_stairs_max: "9" }], ["We need a flat with maximum one staircase.", { want_stairs_max: "1" }],
    ["The monthly rent must not exceed £660.", { want_rent_max: "660" }], ["We pay £650 per month and cannot exceed £480.", { home_rent: "650", want_rent_max: "480" }],
    ["We now have a dog who will come with us.", { want_pets: "yes" }], ["I am also bringing along another cat.", { want_pets: "yes" }], ["We do not keep pets.", { want_pets: "no" }], ["Pets are unfortunately not allowed here.", { home_pets: "no" }],
    ["We can move in as early as 1 April.", { move_from: "2027-04-01" }], ["Move-in date: April 1st.", { move_from: "2027-04-01" }], ["We cannot give up a balcony or a garden.", { want_outdoor: "yes" }],
  ];
  for (const [text, facts] of told) assert.deepEqual(values(text), facts, text);
});

test("what somebody says of the next home counts, whatever the page has just asked", () => {
  const beds = "How many bedrooms does your home have now?";
  for (const [words, question, expected] of [
    ["anywhere really", beds, { want_areas: "any" }], ["max 550", beds, { want_rent_max: "550" }], ["550 at most", "What is your rent a month?", { want_rent_max: "550" }],
    ["550", "What is your rent a month?", { home_rent: "550" }], ["3", beds, { home_beds: "3" }],
  ]) assert.deepEqual(values(words, question), expected, words);
});

test("code counts the floors that a small model miscounts", () => {
  for (const [words, floor] of [["en un segundo sin ascensor", 2], ["tercera planta", 3], ["drugie piętro bez windy", 2], ["trzecim piętrze", 3], ["im dritten Stock", 3], ["au deuxième étage", 2], ["terceiro andar", 3], ["quarto piano", 4], ["tweede verdieping", 2], ["2nd floor", 2], ["harmadik emelet", 3], ["třetí patro bez výtahu", 3], ["ikinci kat", 2]]) assert.equal(readBetter("home_stairs", words, 1), floor, words);
  // In these languages the first floor is the ground.
  for (const [words, floor] of [["toinen kerros", 1], ["на третьому поверсі", 2], ["этаж пятый", 4], ["3-й этаж", 2], ["三楼", 2], ["2층에 살고", 1], ["4階", 3], ["trečiame aukšte", 2], ["tầng 3", 2], ["tredje etasje", 2]]) assert.equal(readBetter("home_stairs", words, 5), floor, words);
  // Not sure: two floors, flights that are counted, and a lift.
  for (const [words, value] of [["second or third floor", 2], ["third floor, two flights", 2], ["zweiter Stock, drei Treppen", 3], ["segundo con ascensor", 0], ["5층 건물의 2층", 1], ["dos cuartos", 1]]) assert.equal(readBetter("home_stairs", words, value), undefined, words);
  assert.equal(readBetter("home_stairs", "najwyżej jedno piętro", 1), 1);
  assert.equal(readBetter("home_beds", "second bedroom", 1), undefined);
  // A studio has no bedroom, so the nought is right. In "two bedrooms" it is not.
  for (const words of ["a studio or a one bed", "1 bed or bedsit"]) assert.equal(readBetter("want_beds_min", words, 0), undefined, words);
  assert.equal(readBetter("want_beds_min", "two bedrooms", 0), null);
  for (const words of ["third floor or higher", "first floor and up"]) assert.equal(readBetter("want_stairs_max", words, 9), undefined, words);
  assert.equal(readBetter("move_to", "any time before October", "2027-10-31"), "2027-09-30");
  assert.equal(readBetter("move_to", "until the end of October", "2027-10-31"), undefined);
  for (const words of ["Just me and the cat", "it's just me now", "just me"]) assert.equal(readBetter("people", words, 2), 1, words);
  for (const words of ["just me and my son", "just me and the cat and my mum"]) assert.equal(readBetter("people", words, 2), undefined, words);
});

test("code counts the flights that somebody could climb, also when a small model says none", () => {
  for (const [words, most] of [["najwyżej jedno piętro", 1], ["un piso de escaleras como mucho", 1], ["höchstens ein Stockwerk Treppen", 1], ["one flight at most", 1], ["até dois lances de escadas", 2], ["zwei Treppen gehen noch", 2], ["al massimo tre piani di scale", 3], ["sin escaleras o con ascensor", 0], ["bez schodów", 0], ["no stairs please", 0], ["one or two flights", 2], ["enintään yksi kerros", 1], ["legfeljebb egy emelet lépcső", 1], ["nejvýš jedno patro", 1], ["en fazla iki kat", 2]]) assert.equal(readBetter("want_stairs_max", words, 0), most, words);
  for (const words of ["any floor", "any floor is fine", "don't mind the stairs", "stairs are no problem"]) assert.equal(readBetter("want_stairs_max", words, 0), 9, words);
  for (const words of ["any floor, lift or no lift", "one floor or a lift", "pot urca oricâte etaje"]) assert.equal(readBetter("want_stairs_max", words, 9), undefined, words);
  for (const words of ["any floor if there's a lift", "mai sus dacă e lift"]) assert.equal(readBetter("want_stairs_max", words, 9), 0, words);
  assert.equal(readBetter("want_stairs_max", "계단은 세 층까지", 9), 3);
});

test("code knows a studio, and that a living room is no bedroom", () => {
  const beds = "How many bedrooms does your home have now?";
  for (const answer of ["a studio", "It's a bedsit", "none", "0", "none, it's a studio flat"]) assert.equal(values(answer, beds).home_beds, "0", answer);
  assert.deepEqual([values("a studio would do", "How many bedrooms do you need next?").want_beds_max, values("no", beds).home_beds], ["0", undefined]);
  for (const [field, words, value, right] of [
    ["home_beds", "studio flat", 1, 0], ["home_beds", "2-Zimmer-Wohnung", 2, 1], ["home_beds", "2-3-Zimmer-Wohnung", 2, undefined], ["want_beds_min", "2-3-Zimmer-Wohnung", 2, 1], ["want_beds_max", "2-3-Zimmer-Wohnung", 3, 2],
    ["want_beds_min", "drei Schlafzimmer", 3, 3], ["home_beds", "tek yatak odalı", 2, 1], ["home_beds", "2 spálne, hľadám 3", 3, undefined], ["want_beds_max", "a studio or one bed", 1, undefined],
    ["home_beds", "غرفة نوم", 0, null], ["home_beds", "no bedroom of our own", 0, undefined], ["home_beds", "0", 0, undefined],
  ]) assert.equal(readBetter(field, words, value), right, words);
});

test("words that name more people than the model counted decide", () => {
  for (const [words, model, people] of [["Couple + 1 toddler", 2, 3], ["me, my wife and two kids", 3, 4], ["me+my son", 1, 2]]) assert.equal(readBetter("people", words, model), people, words);
  // The model may have read on: a third child, or a baby on the way.
  for (const [words, model] of [["couple with a baby", 4], ["Couple + 1 toddler", 3], ["my kids and me", 2], ["Somos cinco", 5], ["", 2]]) assert.equal(readBetter("people", words, model), undefined, words);
});

test("a right value whose words are not in the text gets the words that say it", () => {
  for (const [text, words] of [
    ["Vivo sola en un piso de dos habitaciones", "Vivo sola"], ["Vivo da solo in centro", "Vivo da solo"], ["Je vis seule avec mon chat", "Je vis seule"], ["Ich wohne seit Jahren allein", "wohne seit Jahren allein"],
    ["Veel te groot voor mij alleen.", "voor mij alleen"], ["Mieszkam sama na trzecim piętrze", "Mieszkam sama"], ["Живу один у квартирі", "Живу один"], ["Asun yksin kaksiossa", "Asun yksin"], ["혼자 살고 있어요", "혼자 살"], ["मैं अकेला रहता हूँ", "अकेला रहता हूँ"], ["من تنها زندگی می‌کنم", "تنها زندگی"],
    ["Living here on my own", "on my own"], ["Somos cinco en casa", ""], ["Ich wohne in der Alleestraße", ""],
  ]) assert.equal(wordsFor("people", "1", text), words, text);
  assert.equal(wordsFor("people", "2", "Vivo sola"), "", "code reads another value");
  const story = "hiya, theres 4 of us squashed in a 2 bed on the third floor in millrace, no lift, 505 a month. need a 3 bed, dont mind where, two flights max, could stretch to 620";
  assert.deepEqual([wordsFor("want_areas", "any", story), wordsFor("want_beds_min", "3", story), wordsFor("want_beds_min", "2", story)], ["dont mind where", "3 bed", ""]);
});

test("not minding where is a wish for any area", () => {
  assert.equal(values("I'm in a 2 bed in Harbour, second floor, no lift, £505 a month. Need a 3 bed, don't mind where.").want_areas, "any");
  for (const text of ["dont mind where", "We don't really mind where."]) assert.equal(anywhere(text)?.value, "any", text);
  for (const text of ["I don't mind where he lives", "Where can I go?"]) assert.equal(anywhere(text), null, text);
  for (const text of ["I don't mind where, but not the Hill", "anywhere but the Hill"]) assert.equal(anywhere(text)?.value.split(", ").includes("hill"), false, text);
});

test("areas that somebody turns down are out, and the others that they name are the wish", () => {
  const all = ["harbour", "ropewalks", "canalside", "millrace", "northgate", "hill"];
  const read = (text) => anywhere(text)?.value.split(", ").sort().join() ?? null;
  for (const [text, wish] of [
    ["I live in Harbour but I don't want Harbour any more. Canalside or Ropewalks please.", "canalside,ropewalks"], ["We live on the Hill in a 1 bed and don't like Harbour. We'd go to Canalside or Millrace.", "canalside,millrace"],
    ["Canalside or Ropewalks, not Harbour, and I need 2 beds", "canalside,ropewalks"], ["We have a flat in Harbour. We want to live in Millrace, not Northgate", "millrace"], ["I don't want Harbour, Canalside would be nice", "canalside"],
    ["I'd rather live in Canalside than Harbour", "canalside"], ["I'd like Canalside, Harbour is too far", "canalside"], ["Not Harbour. Canalside or Ropewalks.", "canalside,ropewalks"],
  ]) assert.equal(read(text), wish, text);
  for (const [text, ...out] of [
    ["I live in Harbour, 1 bedroom, 2 flights up, £428. I need 2 beds, up to £600, 1 flight at most, but not in Millrace.", "millrace"], ["Harbour, 1 bed, 2 flights up. Need 2 beds, not Millrace.", "millrace"], ["not Harbour or the Hill", "harbour", "hill"],
    ["Harbour and the Hill are too far", "harbour", "hill"], ["I'd rather not live in Harbour", "harbour"], ["cross Harbour off", "harbour"], ["Harbour's too far from work", "harbour"], ["I can't stand Harbour", "harbour"], ["I don't want to go back to Harbour", "harbour"], ["We live in Harbour and the Hill is too far", "hill"], ["No Harbour please", "harbour"],
  ]) assert.equal(read(text), all.filter((one) => !out.includes(one)).sort().join(), text);
  for (const text of [
    "We live in Harbour, not on the Hill", "2 beds please, and don't forget the Hill", "I can't move to the Hill before March", "Canalside is too nice to miss", "Harbour is too good to leave", "Why not the Hill?", "If not Harbour then Millrace",
    "I don't want to live anywhere but Harbour", "Nowhere other than Harbour", "We no longer live in Harbour. We live on the Hill.", "We don't live in Harbour, we live in Millrace", "don't rule out the Hill", "don't take Harbour off the list", "We don't want to leave Harbour", "No, Harbour is fine",
  ]) assert.equal(read(text), null, text);
});

test("what somebody pays for a home is about the home they have", () => {
  const story = values("I pay £428 a month for a one bed in Harbour, second floor. I need 2 beds in Canalside, up to £600");
  assert.deepEqual([story.home_beds, story.home_area, story.home_stairs, story.home_rent, story.want_beds_min, story.want_areas, story.want_rent_max], ["1", "harbour", "2", "428", "2", "canalside", "600"]);
  assert.deepEqual(values("We're paying £98 a week for a 1 bed in Harbour and need 2 beds"), { home_rent: "425", home_beds: "1", home_area: "harbour", want_beds_max: "2", want_beds_min: "2" });
  assert.equal(values("Not this one, £498 is too much, we pay £428").home_rent, "428");
});

test("what somebody has not got is not filed as if they had it", () => {
  for (const [text, card] of [
    ["My flat has no balcony", { home_outdoor: "none" }], ["We haven't got a garden", { home_outdoor: "none" }], ["No garden but a balcony", { home_outdoor: "balcony" }], ["I don't need a garden", { want_outdoor: "no", home_outdoor: undefined }], ["We cannot do without a garden", { want_outdoor: "yes", home_outdoor: undefined }], ["My flat has neither a garden nor a balcony", { home_outdoor: "none" }],
    ["No dogs allowed in my flat.", { home_pets: "no" }], ["They don't allow pets here", { home_pets: "no" }], ["Pets aren't allowed", { home_pets: "no" }], ["Dogs are welcome", { home_pets: "yes" }],
    ["I live in a studio, not a one bed", { home_beds: "0" }], ["I don't live in a studio", { home_beds: undefined }], ["I don't want a studio", { want_beds_min: undefined }], ["We don't want another studio", { want_beds_min: undefined }], ["I need more than a studio", { want_beds_min: undefined }], ["We don't need 3 bedrooms any more", { want_beds_min: undefined }],
    ["I can't afford £600", { want_rent_max: undefined }], ["I can't pay more than £600", { want_rent_max: "600" }], ["I earn £400 a week and my rent is £500", { home_rent: "500" }], ["My pension is £220 a week and my rent is £428", { home_rent: "428" }],
    ["I get £1500 a month", { home_rent: undefined }], ["I spend £90 a week on food and £428 on rent", { home_rent: "428" }], ["I don't want the flat in Canalside, it's too expensive", { want_areas: undefined }], ["Something else in Canalside", { want_areas: "canalside", home_area: undefined }],
  ]) for (const [field, value] of Object.entries(card)) assert.equal(values(text)[field], value, `${text}: ${field}`);
});

test("a lift beside the floor is read too, and a missing one is not", () => {
  for (const [words, text, quote] of [
    ["Secondo piano", "Secondo piano con ascensore, niente animali.", "Secondo piano con ascensore"], ["third floor", "We are on the third floor with a lift.", "third floor with a lift"],
    ["There's a lift", "There's a lift", "There's a lift"], ["terceiro andar", "Vivo no terceiro andar com elevador", "terceiro andar com elevador"], ["first floor", "first floor but there is a lift", "first floor but there is a lift"],
    ["segundo piso", "segundo piso sin ascensor", ""], ["etajul doi", "etajul doi, fără lift", ""], ["drugie piętro", "drugie piętro bez windy", ""], ["second floor", "second floor and the lift is always broken", ""],
  ]) assert.equal(liftBeside(words, text), quote, text);
  assert.equal(readBetter("home_stairs", "There's a lift", 1), 0);
  assert.equal(readBetter("home_stairs", "etajul doi, fără lift", 0), undefined);
});

const read = (file) => JSON.parse(readFileSync(new URL(`../src/desks/${file}`, import.meta.url), "utf8"));

test("code reads no floor on the noticeboard otherwise than its key", () => {
  for (const { id, facts } of read("canal-quarter/cards.json")) for (const [field, value, words] of facts) if (["home_stairs", "want_stairs_max", "people"].includes(field)) assert.ok([undefined, Number(value)].includes(readBetter(field, words, Number(value))), `${id} ${field}: ${words}`);
});

const published = [...["harbour-row", "millrace", "saint-brigids"].flatMap((name) => read(`${name}/homes.json`)), ...read("canal-quarter/cards.json").map(readBoardCard)];

for (const [key, { home, says }] of Object.entries(VISITORS)) {
  test(`${key}'s words give the card of ${home}`, () => {
    const facts = readPlainly(says);
    assert.equal(facts.find((fact) => fact.field === "home_number")?.value, home);
    const { kept, dropped } = checkFacts(facts.filter((fact) => fact.field !== "home_number"), says, { areas: AREA_ALIASES });
    assert.deepEqual(dropped, []);
    const card = blankCard(home);
    for (const { field, value } of kept) writeField(card, field, value);
    const other = published.find((one) => one.id === home);
    for (const field of Object.keys(FIELDS)) {
      const mine = readField(card, field);
      const theirs = readField(other, field);
      // What the words leave out, the page works out or asks for.
      if (mine === null || ["home_lift", "want_pets", "want_outdoor", "rooms_needed"].includes(field)) continue;
      assert.deepEqual(mine, theirs, field);
    }
    for (const field of ["home_beds", "home_stairs", "home_area", "home_rent", "people", "want_beds_min", "want_stairs_max", "want_areas", "want_rent_max", "move_from", "move_to"]) assert.notEqual(readField(card, field), null, `${field} is missing`);
  });
}

test("before a month is until the end of the one before", () => {
  assert.equal(readValue("move_to", "any time before October"), "2027-09-30");
  assert.equal(readValue("move_to", "before the end of May"), "2027-05-31");
  assert.equal(readValue("move_to", "until the end of May"), "2027-05-31");
});

test("the words beside a fact make sense when they stand alone on the card", () => {
  const quotes = Object.fromEntries(readPlainly("One bedroom in Harbour now. There will be three of us, so we need two bedrooms. Two flights at most, but a lift is fine. The cat comes too. We can move from February until the end of April.").map(({ field, quote }) => [field, quote]));
  assert.equal(quotes.people, "There will be three of us");
  assert.equal(quotes.want_stairs_max, "Two flights at most");
  assert.equal(quotes.want_lift_ok, "a lift is fine");
  assert.equal(quotes.want_pets, "The cat comes too");
  assert.equal(quotes.move_from, "from February until the end of April");
});

test("an area that has lost its charm is no wish, and neither is one that somebody only compares", () => {
  const heard = (text) => Object.fromEntries(readPlainly(text).filter(({ field }) => field.endsWith("_areas") || field === "home_area").map(({ field, value }) => [field, value]));
  for (const [text, out] of [["Millrace is no longer interesting", "millrace"], ["We've gone off the Hill", "hill"], ["Harbour doesn't suit us any more", "harbour"], ["I've lost interest in Northgate", "northgate"], ["we're not interested in Canalside", "canalside"]]) assert.ok(!heard(text).want_areas.includes(out) && !heard(text).home_area, text);
  for (const [text, wish] of [["Rather Harbour than the Hill", "harbour"], ["Millrace is better than Harbour", "millrace"], ["I'd rather be in Canalside than here", "canalside"], ["better the Hill than Northgate", "hill"], ["Canalside is less noisy than here", "canalside"]]) assert.deepEqual(heard(text), { want_areas: wish }, text);
  assert.equal(heard("Harbour is louder than Millrace, we live in Harbour").home_area, "harbour");
  assert.notEqual(heard("Harbour is louder than Millrace, we live in Harbour").want_areas, "harbour");
});

test("Easter 2027 is at the end of March", () => {
  const dates = (text) => Object.fromEntries(readPlainly(text).filter(({ field }) => field.startsWith("move_")).map(({ field, value }) => [field, value]));
  assert.deepEqual(dates("cant move til after easter, before the summer hols ideally. does my landlord see any of this btw"), { move_from: "2027-03-29" });
  assert.deepEqual(dates("we have to be out by Easter"), { move_to: "2027-03-28" });
  assert.deepEqual(dates("any time after Easter until June"), { move_from: "2027-03-29", move_to: "2027-06-30" });
  for (const text of ["ask them after easter", "in the easter holidays"]) assert.deepEqual(dates(text), {}, text);
});

test("“more like” names the amount that somebody means", () => {
  const rents = (text) => Object.fromEntries(readPlainly(text).filter(({ field }) => field.includes("rent")).map(({ field, value }) => [field, value]));
  assert.deepEqual(rents("rent i could maybe stretch to 680, more like 650"), { want_rent_max: "650" });
  assert.deepEqual(rents("2 bed, rent is 480, could stretch to 680, more like 650"), { home_rent: "480", want_rent_max: "650" });
  assert.deepEqual(rents("my rent is more like 480 now"), { home_rent: "480" });
});

test("a landlord's name is no area", () => {
  const areas = (text) => readPlainly(text).filter(({ field }) => field.includes("area")).map(({ field, value }) => `${field} ${value}`);
  for (const text of ["my landlord is millrace co-op tho", "My landlord is Millrace", "our landlord's called Harbour Row", "Millrace Housing Co-op owns it"]) assert.deepEqual(areas(text), [], text);
  assert.deepEqual(areas("My landlord is Millrace, and we live in Harbour"), ["home_area harbour"]);
});

test("a side remark is no fact, once the card is filled in", () => {
  const RING = "Ring FNJV-K7XJ is possible. You would get CQ-05: 2 bedrooms, Canalside, lift to the door, £498. Shall I put it to everyone?";
  const heard = (text) => Object.fromEntries(readPlainly(text, RING).map(({ field, value }) => [field, value]));
  for (const text of ["I have to talk to my partner first", "had a row with my partner about canalside", "my sister got a letter once"]) assert.deepEqual(heard(text), {}, text);
  for (const [text, people] of [["My mum is moving in with us, so there are four of us", "4"], ["We are a couple with a baby", "3"], ["it is only me and my elderly mother", "2"], ["on my own with my daughter", "2"], ["My son and I need two bedrooms", "2"]]) assert.equal(heard(text).people, people, text);
  assert.equal(heard("Not bothered about Harbour, really want Canalside").want_areas, "canalside");
  assert.equal(heard("I'd rather have Canalside").want_areas, "canalside");
  assert.deepEqual(heard("My rent is £451, is that a problem?"), { home_rent: "451" });
  assert.deepEqual(heard("What if my rent is £600?"), {});
});

test("what somebody calls wrong is no fact, and what they say instead is one", () => {
  const heard = (text, question = "") => Object.fromEntries(readPlainly(text, question).map(({ field, value }) => [field, value]));
  assert.deepEqual(heard("One bedroom is wrong, it's two"), { home_beds: "2" });
  assert.deepEqual(heard("£428 is wrong, I pay £431"), { home_rent: "431" });
  assert.deepEqual(heard("4 flights is wrong, there are only three"), { home_stairs: "3" });
  for (const text of ["the £428 is wrong", "1 bedroom isn't right", "pets allowed is wrong I think, my lease says one small animal"]) assert.deepEqual(heard(text), {}, text);
  assert.deepEqual(heard("something is wrong with my two bedrooms"), { home_beds: "2" });
  assert.deepEqual(heard("It's a bedsit so technically zero?? put whatever makes sense but don't put me down for a proper bedroom because it isn't", FIELDS.home_beds.ask), { home_beds: "0" });
});

test("a wish in the shape of a question is filed with words that somebody wrote", () => {
  for (const [text, expected] of [
    ["can we have a garden?", { want_outdoor: "yes" }], ["could we live in Northgate?", { want_areas: "northgate" }], ["Any chance of a balcony?", { want_outdoor: "yes" }],
    ["could we go up to £600?", { want_rent_max: "600" }], ["can we stretch to 550?", { want_rent_max: "550" }],
  ]) {
    const facts = readPlainly(text, "Your card is ready. Shall I knock on the four doors and ask for their lists?");
    assert.deepEqual(Object.fromEntries(facts.map(({ field, value }) => [field, value])), expected, text);
    for (const { quote } of facts) assert.ok(text.includes(quote), `“${quote}” is not in “${text}”`);
  }
});

test("a baby's due date is no day of the move", () => {
  assert.deepEqual(values("Our baby is due in March and we have one bedroom, first floor."), { home_beds: "1", home_stairs: "1" });
  assert.equal(values("we could wait until May").move_to, "2027-05-31");
});
