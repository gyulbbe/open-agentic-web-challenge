// Quote or drop, and the answer key of the noticeboard: every fact and warning in it must
// really be in its note, by the same check the agents go through.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkFacts, checkWarnings, findWords, plainWarnings } from "../src/lib/quotes.js";
import { AREA_ALIASES } from "../src/lib/town-story.js";
import { readValue } from "../src/site/js/plain-reader.js";

const board = JSON.parse(readFileSync(new URL("../src/desks/canal-quarter/cards.json", import.meta.url), "utf8"));

test("every fact in the answer key quotes its own note", () => {
  for (const { id, note, facts, warnings = [] } of board) {
    const { dropped } = checkFacts(facts.map(([field, value, quote]) => ({ field, value: String(value), quote })), note, { areas: AREA_ALIASES });
    assert.deepEqual(dropped, [], id);
    assert.equal(checkWarnings(warnings.map(([kind, quote]) => ({ kind, quote })), note).length, warnings.length, id);
  }
});

test("a made-up fact, a made-up quote and a made-up field are dropped", () => {
  const source = "Two bedrooms by the canal, £480 a month.";
  const { kept, dropped } = checkFacts([
    { field: "home_rent", value: "480", quote: "£480 a month" },
    { field: "home_pets", value: "yes", quote: "pets welcome" },
    { field: "home_secret", value: "1", quote: "Two bedrooms" },
    { field: "home_beds", value: "many", quote: "Two bedrooms" },
  ], source, { areas: AREA_ALIASES });
  assert.deepEqual(kept.map((one) => one.field), ["home_rent"]);
  assert.equal(dropped.length, 3);
});

test("the words correct the value", () => {
  const source = "Second floor, no lift, £428 a month, pets allowed. From February.";
  const { kept, dropped } = checkFacts([
    { field: "home_stairs", value: "yes", quote: "Second floor" },
    { field: "home_lift", value: "no lift", quote: "no lift" },
    { field: "home_rent", value: "482", quote: "£428 a month" },
    { field: "home_pets", value: "pets allowed", quote: "pets allowed" },
    { field: "move_from", value: "February", quote: "From February" },
    { field: "home_outdoor", value: "none", quote: "" },
    { field: "want_rent_max", value: "not stated", quote: "not stated" },
  ], source, { areas: AREA_ALIASES, reread: readValue });
  assert.deepEqual(Object.fromEntries(kept.map(({ field, value }) => [field, value])), { home_stairs: 2, home_lift: false, home_rent: 428, home_pets: true, move_from: "2027-02-01" });
  assert.deepEqual(dropped, [], "leaving out what nobody said is no mistake");
});

test("quotes may differ in quotation marks and spaces, not in words", () => {
  assert.equal(findWords("“it’s  JUST me”", "Hello, it's just me here."), "it's just me");
  assert.equal(findWords("we are three", "Hello, it's just me here."), "");
  assert.equal(findWords("", "anything"), "");
});

test("a slightly wrong copy becomes the source's own words", () => {
  const note = "Precisamos de três quartos em Ropewalks ou Millrace, até 600 libras.";
  assert.equal(findWords("em Ropewalks або Millrace", note), "em Ropewalks ou Millrace");
  assert.equal(findWords("Precisamos de tres quarto", note), "Precisamos de três quartos");
  assert.equal(findWords("até 500 libras", note), "", "a number may not differ");
  assert.equal(findWords("three bedrooms", note), "", "a translation is no quote");
  const polish = "Szukamy dwóch sypialni w Millrace albo Ropewalks, najwyżej jedno piętro. Na Harbour jest za głośno.";
  assert.equal(findWords("Millrace, Ropewalks", polish), "Millrace albo Ropewalks", "a list of words that stand together");
  assert.equal(findWords("Millrace, Northgate", polish), "", "one of them is not there");
  assert.equal(findWords("Millrace, Harbour", polish), "", "they stand too far apart");
  assert.equal(findWords("Mieszkamy z jedna sypialnia", "Mieszkamy z jedną sypialnią na Canalside"), "Mieszkamy z jedną sypialnią");
});

test("the pattern check flags every risky card on the board and no honest one", () => {
  for (const { id, note, warnings = [] } of board) {
    const kinds = plainWarnings(note).map((one) => one.kind);
    assert.deepEqual(kinds.sort(), warnings.map(([kind]) => kind).sort(), id);
    for (const { quote } of plainWarnings(note)) assert.ok(findWords(quote, note), id);
  }
});
