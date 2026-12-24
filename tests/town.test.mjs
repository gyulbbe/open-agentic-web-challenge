// The published town still tells the story, and says something true about rings.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { storyProblem, townFinder } from "../src/lib/town-story.js";
import { cardProblems } from "../src/lib/swap-card.js";

const read = (file) => JSON.parse(readFileSync(new URL(`../src/desks/${file}`, import.meta.url), "utf8"));
const board = read("canal-quarter/cards.json");
const town = Object.fromEntries(["harbour-row", "millrace", "saint-brigids"].map((name) => [name, { homes: read(`${name}/homes.json`) }]));

test("the story holds on the files that are published", () => {
  assert.equal(storyProblem(town, board)?.why ?? null, null);
});

test("every published card can be used, and none holds a name or an address", () => {
  for (const { homes } of Object.values(town)) {
    for (const card of homes) {
      assert.deepEqual(cardProblems(card), [], card.id);
      assert.deepEqual(Object.keys(card).filter((key) => /name|address|phone|mail/i.test(key)), [], card.id);
    }
  }
});

test("rings reach many more households than two-way swaps", () => {
  const aside = new Set(board.filter((card) => card.warnings).map((card) => card.id));
  const finder = townFinder(town, board, new Set(board.map((card) => card.id)), aside);
  let pairs = 0;
  let rings = 0;
  for (const { id } of finder.cards) {
    const found = finder.rings(id, { max: 4, limit: 300 });
    if (found.some((ring) => ring.homes.length === 2)) pairs += 1;
    if (found.length) rings += 1;
  }
  assert.ok(rings > 3 * pairs, `${pairs} households have a two-way swap, ${rings} have a ring of up to four`);
});

test("the numbers on the page are the ones this town gives", async () => {
  const { townNumbers } = await import("../scripts/town-numbers.mjs");
  const printed = JSON.parse(readFileSync(new URL("../src/site/data/town-numbers.json", import.meta.url), "utf8"));
  assert.deepEqual(await townNumbers(), printed);
});
