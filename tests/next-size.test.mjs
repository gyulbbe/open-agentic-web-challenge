// "Something bigger", "one more", "we want to downsize": the bedrooms that somebody needs next,
// said by the ones that they have now. Code does the sum, whatever a model has guessed.

import { test } from "node:test";
import assert from "node:assert/strict";
import { ask, open, use } from "./support/town.mjs";
import { FIELDS } from "../src/lib/swap-card.js";
import { isLeast, sizeNext, sizeWords } from "../src/site/js/next-size.js";
import { readPlainly } from "../src/site/js/plain-reader.js";

const NEXT = FIELDS.want_beds_min.ask;

test("the next size is counted from the bedrooms of now", () => {
  for (const [text, beds, least, most] of [
    ["something bigger", 2, 3, 8], ["a slightly larger flat", 1, 2, 8], ["one more", 1, 2, 2], ["two more bedrooms", 1, 3, 3], ["at least one more", 2, 3, 8], ["an extra bedroom please", 0, 1, 1],
    ["something smaller", 3, 1, 2], ["we want to downsize", 2, 1, 1], ["a smaller place", 1, 0, 0], ["one less", 4, 3, 3], ["one bedroom fewer would do", 3, 2, 2],
  ]) assert.deepEqual(Object.fromEntries(sizeNext(text, beds).map(({ field, value }) => [field, value])), { want_beds_max: String(most), want_beds_min: String(least) }, text);
  assert.deepEqual(sizeNext("something smaller", 0), [], "nothing is smaller than a studio");
  assert.deepEqual(sizeNext("something bigger", null), [], "there is nothing to count from");
  for (const text of ["2 bedrooms", "we don't need anything bigger", "nothing smaller, please", "my sister wants something bigger", "one more question", "one more flight would be fine", "that is no bigger problem"]) assert.equal(sizeNext(text, 2), null, text);
  assert.deepEqual([sizeWords("a bit bigger"), sizeWords("a bit bigger", true), sizeWords("more space", true)], ["", "bigger", "more space"], "a short answer needs the question");
});

test("a number in front of such words is what they have, and one behind them what they want", () => {
  const beds = (text, question = FIELDS.home_beds.ask) => Object.fromEntries(readPlainly(text, question).filter(({ field }) => field.includes("_beds")).map(({ field, value }) => [field, value]));
  for (const text of ["2 bed flat in Harbour, want something bigger", "Hi! 2 bed flat, we need something bigger, 5 of us", "we want to swap our 2 bed for something larger"]) assert.deepEqual(beds(text), { home_beds: "2", want_beds_max: "8", want_beds_min: "3" }, text);
  assert.deepEqual(beds("3 bed house, want to downsize"), { home_beds: "3", want_beds_max: "2", want_beds_min: "1" });
  assert.deepEqual(beds("We need a bigger flat, 3 bedrooms"), { want_beds_max: "3", want_beds_min: "3" });
  assert.deepEqual(beds("something bigger"), {}, "nobody knows what it is bigger than");
});

test("as an answer it counts from the card, also when a model has guessed", async () => {
  const told = "3 bedrooms, Harbour, second floor, £430, no pets";
  for (const [text, says] of [
    ["something smaller", "1 to 2 bedrooms"], ["something bigger", "4 or more bedrooms"], ["one more", "4 bedrooms"], ["at least 3", "3 or more bedrooms"], ["2+", "2 or more bedrooms"], ["2 or 3", "2 to 3 bedrooms"],
  ]) {
    const notebook = await open();
    await ask(notebook, told);
    assert.ok((await ask(notebook, text)).text.startsWith(`Noted. Your next home: ${says}.`), text);
  }
  const notebook = await open();
  await ask(notebook, told);
  notebook.hear("something smaller");
  await notebook.stepForAgents("something smaller");
  assert.match((await use(notebook, "save_card", { want_beds_min: { words: "something smaller", value: "3" } })).say, /^Noted\. Your next home: 1 to 2 bedrooms\./);
});

test("whoever says the fewest only leaves the most open", () => {
  for (const [words, text] of [["3", "at least 3"], ["3 bedrooms", "we need 3 bedrooms or more"], ["two", "more than two"], ["2", "2+"], ["2 Zimmer", "Mindestens 2 Zimmer bitte"], ["방 두 개", "방 두 개 이상이요"], ["2 chambres", "au moins 2 chambres"]]) assert.ok(isLeast(words, text), text);
  for (const [words, text] of [["3", "3"], ["2 bedrooms", "2 bedrooms, at most £500"], ["two", "no more than two"], ["2", "2 at most"]]) assert.ok(!isLeast(words, text), text);
});

test("the fewest bedrooms of a new answer take an old most away", async () => {
  const notebook = await open();
  await ask(notebook, "2 bedrooms, Harbour, second floor, £430, no pets");
  await ask(notebook, "at least 3");
  assert.deepEqual([notebook.card.wants.bedsMin, notebook.card.wants.bedsMax], [3, 8]);
  notebook.hear("two bedrooms");
  await notebook.stepForAgents("two bedrooms");
  await use(notebook, "save_card", { want_beds_min: { words: "two bedrooms", value: "2" } });
  assert.deepEqual([notebook.card.wants.bedsMin, notebook.card.wants.bedsMax], [2, 2]);
});
