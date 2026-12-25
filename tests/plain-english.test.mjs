// "theres 4 of us, 2bed on the second flr": one spelling for every way to type it, and a way
// back to the words that somebody really wrote.

import { test } from "node:test";
import assert from "node:assert/strict";
import { mistyped, PlainEnglish } from "../src/lib/plain-english.js";
import { householdIn } from "../src/site/js/people.js";
import { readPlainly } from "../src/site/js/plain-reader.js";

const plain = (text) => new PlainEnglish(text).text;
const card = (text, question) => Object.fromEntries(readPlainly(text, question).map(({ field, value }) => [field, value]));
/** Only some lines of the card: {home_beds: "2"} says nothing about the others. */
const reads = (text, facts, question) => { const all = card(text, question); for (const [field, value] of Object.entries(facts)) assert.equal(all[field], value, `${field}: ${text}`); };

test("numbers, rooms, floors and money get one spelling", () => {
  for (const [written, text] of [
    ["2bed on the second flr", "2 bed on the 2nd floor"], ["a two-bedroom apartment", "a 2 bed flat"], ["five hundred and forty a mnth", "£540 a month"], ["six fifty pcm", "£650 a month"], ["£1,050 pw", "£1050 a week"],
    ["a studio", "a 0 bed"], ["elevator", "lift"], ["four flights of stairs", "4 flight"], ["until the end of April", "until 2027-04-30"], ["31st May", "2027-05-31"], ["theres 3 of us", "there's 3 of us"], ["our spaniel", "our pet"],
  ]) assert.equal(plain(written), text, written);
});

test("a fact shows the writer's own words, however they were typed", () => {
  for (const [text, field, quote] of [
    ["theres 4 of us in a 2bed on the second flr", "home_stairs", "second flr"], ["we pay five hundred and forty a mnth", "home_rent", "five hundred and forty a mnth"], ["I can move from the end of April", "move_from", "from the end of April"],
    ["I told you two flights up to my flat but it's three", "home_stairs", "two flights up to my flat but it's three"],
  ]) assert.equal(readPlainly(text).find((one) => one.field === field)?.quote, quote, text);
});

test("a long word with one slip is still that word", () => {
  for (const [word, meant] of [["bedrom", "bedroom"], ["bedroon", "bedroom"], ["blacony", "balcony"], ["balconny", "balcony"], ["apartement", "apartment"]]) assert.equal(mistyped(word, meant), true, word);
  for (const [word, meant] of [["bathroom", "bedroom"], ["boredom", "bedroom"], ["fight", "flights"], ["allow", "allowed"]]) assert.equal(mistyped(word, meant), false, word);
});

test("every number goes to the home that its words speak of", () => {
  reads("Two bedrooms is what I have, and three is what we need", { home_beds: "2" });
  reads("We're giving up a three bed in Millrace, £610, for a one bed on the Hill", { home_beds: "3", home_area: "millrace", home_rent: "610", want_beds_min: "1", want_areas: "hill" });
  reads("My sister pays £700 on the Hill. I pay £575 in Millrace for two bedrooms.", { home_rent: "575", home_area: "millrace", home_beds: "2", want_areas: undefined });
  reads("After: 3 bed, ground floor. Have: 2 bed, second floor.", { want_beds_min: "3", want_stairs_max: "0", home_beds: "2", home_stairs: "2" });
  reads("Offered: one bedroom in Harbour, £430. In return: two bedrooms in Canalside.", { home_beds: "1", home_area: "harbour", want_beds_min: "2", want_areas: "canalside" });
});

test("what somebody puts right counts, and not what they said before", () => {
  reads("I told you two flights up to my flat but it's three, I've just counted them.", { home_stairs: "3" });
  reads("I said £480 but it's £460", { home_rent: "460" });
  reads("Can you change the most I can pay to £575?", { want_rent_max: "575", home_rent: undefined });
  reads("Can you make my rent £460?", { home_rent: "460" });
  reads("Actually scrap the Hill, I only want Canalside.", { want_areas: "canalside", home_area: undefined });
  reads("they've taken the lift out of our block for good, so there isn't one any more", { home_lift: "no" });
  // These are no corrections.
  reads("We have 2 beds but there are five of us", { home_beds: "2", people: "5" });
  reads("It's on the second floor but it's £600 a month", { home_stairs: "2", home_rent: "600" });
  reads("I make £460 a week", { home_rent: undefined });
});

test("a household is counted from whoever a text names", () => {
  for (const [text, people] of [
    ["me, my wife and our 2 kids", 4], ["just me and the pet", 1], ["there are 5 of us", 5], ["I live with my son", 2], ["a retired couple", 2], ["I'm a single mum with twins", 3], ["we're Ann and Bob", 2],
    ["my kids", undefined], ["my late husband and I", undefined],
  ]) assert.equal(householdIn(plain(text))?.people, people, text);
});
