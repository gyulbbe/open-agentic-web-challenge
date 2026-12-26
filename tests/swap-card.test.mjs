// A list travels between sites as a table. It must arrive whole, small and harmless.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boardCard, TOWN_AREAS } from "../src/lib/town-story.js";
import { bedWords, reachWords, COLUMNS, fromTable, homeNumbersIn, isHomeNumber, toTable, parseValue } from "../src/lib/swap-card.js";

const read = (file) => JSON.parse(readFileSync(new URL(`../src/desks/${file}`, import.meta.url), "utf8"));
const lists = { harbour_row: read("harbour-row/homes.json"), millrace: read("millrace/homes.json"), saint_brigids: read("saint-brigids/homes.json"), canal_quarter: read("canal-quarter/cards.json").map((entry) => boardCard(entry)) };

for (const [key, cards] of Object.entries(lists)) {
  test(`${key}'s cards come out of the table as they went in`, () => {
    const back = fromTable(JSON.parse(JSON.stringify(toTable(cards))), key);
    assert.equal(back.length, cards.length);
    for (const [i, card] of cards.entries()) for (const part of ["id", "home", "household", "wants", "from", "to", "note"]) assert.deepEqual(back[i][part], card[part], `${card.id} ${part}`);
  });
}

test("all four lists together stay far below the 64 KB that one message may hold", () => {
  const size = JSON.stringify(Object.values(lists).map(toTable)).length;
  assert.ok(size < 40_000, `${size} letters`);
});

test("values of the wrong kind count as not stated", () => {
  const row = { id: "HR-01", home_beds: "2", home_rent: -5, home_pets: "yes", home_outdoor: "castle", home_area: { toString: "x" }, want_areas: ["harbour", 7], move_from: "2027-02-31", note: ["x"], ask: ["stairs", "rules", "x"] };
  const [card] = fromTable({ columns: [...Object.keys(row), "__proto__", "surprise"], rows: [[...Object.values(row), { polluted: true }, "!"], "not a row"] }, "harbour_row");
  assert.deepEqual([card.home.beds, card.home.rent, card.home.pets, card.home.outdoor, card.home.area, card.wants.areas, card.from], Array(7).fill(null));
  assert.equal(card.note, "");
  assert.deepEqual(card.ask, ["stairs"]);
  assert.equal({}.polluted, undefined);
  assert.equal("surprise" in card, false);
});

test("a studio is a home without a bedroom, and not one that nobody described", () => {
  for (const words of ["0", "studio", "Studio flat", "a bedsit", "bed-sit"]) assert.equal(parseValue("home_beds", words), 0, words);
  assert.equal(parseValue("home_rent", "studio"), undefined);
  assert.equal(parseValue("people", "0"), undefined);
  const [card] = fromTable({ columns: ["id", "home_beds", "want_beds_min"], rows: [["HR-01", 0, 1]] }, "harbour_row");
  assert.deepEqual([card.home.beds, card.wants.bedsMin], [0, 1]);
  assert.deepEqual([bedWords(0), bedWords(0, 1), bedWords(0, 2), bedWords(1), bedWords(1, 2), bedWords(null)], ["a studio", "a studio or 1 bedroom", "a studio or up to 2 bedrooms", "1 bedroom", "1 to 2 bedrooms", "bedrooms not stated"]);
  assert.deepEqual([bedWords(2, 8), bedWords(0, 8), bedWords(8, 8)], ["2 or more bedrooms", "any number of bedrooms", "8 bedrooms"]);
});

test("what a household can climb is said with what it leaves open", () => {
  assert.deepEqual([[0, true], [0, false], [0, null], [1, null], [2, false], [9, true], [null, null]].map(([stairsMax, liftOk]) => reachWords({ stairsMax, liftOk })), ["no steps, or a lift", "no steps and no lift", "no steps, lift not stated", "one flight at most", "2 flights at most, no lift", "any number of stairs", "stairs not stated"]);
});

test("a home has up to five digits, and neither a receipt nor a ring's code is a home", () => {
  assert.deepEqual(homeNumbersIn("Would SB-19 take QH-10012? HR-2026-VG6WV has ring FNJV-K7XJ or ABCD-2345."), ["SB-19", "QH-10012"]);
  assert.deepEqual(["HR-12", "QH-10012", "HR-123456", "hr-12", "ABCDE-1"].map(isHomeNumber), [true, true, false, false, false]);
});

test("what is no table is refused", () => {
  for (const wrong of [null, undefined, [], "x", { columns: COLUMNS }, { rows: [] }]) assert.equal(fromTable(wrong), null);
});

test("a value may come in the writer's own language, or with both days in it", () => {
  for (const [raw, value] of [["balcon", "balcony"], ["kleiner Balkon", "balcony"], ["jardín", "garden"], ["ogród", "garden"], ["балкон", "balcony"], ["none", "none"], ["kein Balkon", undefined], ["balcony or garden", undefined], ["wet room", undefined]]) assert.equal(parseValue("home_outdoor", raw), value, raw);
  const range = "2027-03-01 to 2027-07-31";
  assert.deepEqual([parseValue("move_from", range), parseValue("move_to", range)], ["2027-03-01", "2027-07-31"]);
  assert.deepEqual([parseValue("move_from", "2027-03-01"), parseValue("move_to", "2027-05-31")], ["2027-03-01", "2027-05-31"]);
  // The name of an area, also in American spelling and without its apostrophe.
  for (const [raw, slug] of [["Harbor", "harbour"], ["the Harbour", "harbour"], ["Ropewalk", "ropewalks"], ["Saint Brigids Hill", "hill"], ["St. Brigid’s Hill", "hill"], ["the Hill", "hill"], ["Harbour Row", undefined], ["Quayside", undefined]]) assert.equal(parseValue("home_area", raw, TOWN_AREAS), slug, raw);
  assert.deepEqual(parseValue("want_areas", "Harbor or the Hill", TOWN_AREAS), ["harbour", "hill"]);
});
