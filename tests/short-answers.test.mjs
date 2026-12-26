// What a few words say when the page has just asked for one line of the card. "Any" is an answer,
// "I can't manage any" is the opposite, and in "any time" it is about something else.

import { test } from "node:test";
import assert from "node:assert/strict";
import { FIELDS } from "../src/lib/swap-card.js";
import { readPlainly } from "../src/site/js/plain-reader.js";

const reads = (field, words) => Object.fromEntries(readPlainly(words, FIELDS[field].ask).map((one) => [one.field, one.value]));
const beds = (min, max) => ({ ...(max && { want_beds_max: String(max) }), ...(min && { want_beds_min: String(min) }) });
const flights = (n) => ({ want_stairs_max: String(n) });
const ANY_AREA = { want_areas: "any" };

const ANSWERS = {
  want_stairs_max: [
    ["any", flights(9)], ["any floor", flights(9)], ["any stairs", flights(9)], ["any will do", flights(9)], ["I don't mind", flights(9)], ["I don't mind any number", flights(9)], ["any, with or without a lift", { want_lift_ok: "yes", ...flights(9) }],
    ["none", flights(0)], ["I can't manage any", flights(0)], ["not any", flights(0)], ["hardly any", flights(0)], ["I don't think I could manage any", flights(0)],
    ["one", flights(1)], ["just the one", flights(1)], ["a couple", flights(2)], ["a couple of flights", flights(2)], ["up to the third", flights(3)], ["second at most", flights(2)], ["not one, two", flights(2)],
    ["any, but with a lift", { want_lift_ok: "yes" }], ["are there any stairs", {}], ["any number of bedrooms", {}], ["any time from March", { move_from: "2027-03-01" }], ["in two weeks", {}], ["we're a couple", { people: "2" }], ["one more than now", {}],
    ["we don't mind Harbour either", { want_areas: "harbour" }], ["need 2 bedrooms, any area, any stairs, up to £900", { ...beds(2, 2), ...ANY_AREA, ...flights(9), want_rent_max: "900" }],
  ],
  want_beds_min: [
    ["2", beds(2, 2)], ["two please", beds(2, 2)], ["a couple", beds(2, 2)], ["2 or 3", beds(2, 3)], ["2/3", beds(2, 3)], ["min 2 max 4", beds(2, 4)], ["2, max 3", beds(2, 3)], ["at least 2", beds(2)], ["2 or more", beds(2)], ["more than one", beds(2)], ["no more than two", beds(2, 2)],
    ["any", beds(1, 8)], ["any number of bedrooms", beds(1, 8)], ["I don't need any", {}], ["any stairs", flights(9)], ["one more", { want_beds_min: "one more" }], ["something bigger", { want_beds_min: "something bigger" }], ["nothing bigger", {}], ["one more question", {}], ["one for each kid", {}], ["a couple of weeks", {}], ["I don't mind Northgate either", { want_areas: "northgate" }],
    ["I don't need 2 bedrooms, I need 3", beds(3, 3)],
  ],
  want_areas: [
    ["any", ANY_AREA], ["any of them", ANY_AREA], ["all six", ANY_AREA], ["all of them are fine", ANY_AREA], ["anywhere", ANY_AREA], ["I like them all", ANY_AREA],
    ["I don't know any of them", {}], ["not at all sure", {}], ["not all of them", {}], ["that's all", {}], ["block all cookies", {}], ["any time before October", { move_to: "2027-09-30" }], ["anywhere near a school", {}],
  ],
  want_rent_max: [["600", { want_rent_max: "600" }], ["120 pw", { want_rent_max: "520" }], ["not 600, 500", { want_rent_max: "500" }], ["50 more than now", {}], ["£20 extra", {}], ["600 or less", { want_rent_max: "600" }]],
  home_beds: [["just the one", { home_beds: "1" }], ["a couple", { home_beds: "2" }], ["one more", {}]],
  home_stairs: [["third", { home_stairs: "3" }], ["not any", { home_stairs: "0" }], ["there aren't any", { home_stairs: "0" }], ["4th, lift broken", { home_stairs: "4" }], ["Yes, but ask Noor first", {}]],
  home_rent: [["50 more than last year, 430", { home_rent: "430" }]],
};

for (const [field, answers] of Object.entries(ANSWERS)) {
  test(`answers to “${FIELDS[field].ask}”`, () => { for (const [words, facts] of answers) assert.deepEqual(reads(field, words), facts, words); });
}

test("what comes on top of a rent is no rent", () => {
  const rents = (text) => Object.fromEntries(readPlainly(text).map(({ field, value }) => [field, value]));
  for (const text of ["I pay £428 and could pay £60 more", "rent £428, could go up by £70", "I pay £428 and could manage another £50 a month", "We could go £100 higher than our £428 now"]) assert.deepEqual(rents(text), { home_rent: "428" }, text);
  assert.deepEqual(rents("I pay £428 and could pay up to £500"), { home_rent: "428", want_rent_max: "500" });
  assert.deepEqual(rents("my £450 budget"), { want_rent_max: "450" });
});

test("who puts their own words right means the last ones", () => {
  assert.deepEqual(reads("home_beds", "four. no wait, three, my son has moved out"), { home_beds: "3" });
  assert.deepEqual(reads("home_beds", "two, sorry, I mean one"), { home_beds: "1" });
  assert.deepEqual(reads("home_beds", "just the 1, it's tiny"), { home_beds: "1" });
  assert.deepEqual(reads("home_beds", "42 bedrooms, two swimming pools and a helipad"), {}, "the pools are no bedrooms");
});

test("words of the page's own offer say nothing about the visitor's home", () => {
  const RING = "Ring FNJV-K7XJ is possible. You would get CQ-05: 2 bedrooms, Canalside, lift to the door, £498. Shall I put it to everyone?";
  const said = (text) => Object.fromEntries(readPlainly(text, RING).map(({ field, value }) => [field, value]));
  for (const text of ["omg yes a lift!!!", "£498 is a lot of money", "£498 is £70 more than I pay now", "yes, but tell the cat lady she can say no", "the cat says no", "ask Millrace", "don't knock at Millrace"]) assert.deepEqual(said(text), {}, text);
  assert.deepEqual(said("we have a lift now"), { home_stairs: "0", home_lift: "yes" });
  assert.deepEqual(said("The dog comes too."), { want_pets: "yes" });
  assert.deepEqual(said("Millrace would suit us too"), { want_areas: "millrace" });
});

test("months as people type them", () => {
  for (const text of ["can move febuary til may", "from febuary 'til may", "Feb till May", "February until May"]) assert.deepEqual(readPlainly(text).map(({ field, value }) => [field, value]), [["move_from", "2027-02-01"], ["move_to", "2027-05-31"]], text);
  assert.deepEqual(readPlainly("apirl to agust").map(({ value }) => value), ["2027-04-01", "2027-08-31"]);
});
