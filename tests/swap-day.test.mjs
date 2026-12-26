// The Swap Day search: its plans are legal, no plan beats the exact ceiling, and on towns
// small enough to try everything it finds the best one.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bestPairs, everyRing, evolve, mostMoves, ringsOn, seeded } from "../src/lib/swap-day.js";
import { pooled } from "../scripts/more-lists.mjs";
import { wholeTown } from "../scripts/town-numbers.mjs";

const last = (steps) => { let end; for (const step of steps) end = step; return end; };
const moved = (rings) => rings.reduce((sum, ring) => sum + ring.homes.length, 0);

/** The best plan by trying every choice of rings. */
function exact(rings, homes) {
  let best = 0;
  const walk = (at, used, count) => {
    best = Math.max(best, count);
    for (let i = at; i < rings.length; i += 1) if (!rings[i].homes.some((home) => used.has(home))) walk(i + 1, new Set([...used, ...rings[i].homes]), count + rings[i].homes.length);
  };
  walk(0, new Set(), 0);
  return best;
}

test("finds the best plan wherever trying everything is possible", () => {
  for (let seed = 1; seed <= 30; seed += 1) {
    const random = seeded(seed);
    const homes = 14;
    const rings = Array.from({ length: 16 }, (_, id) => {
      const members = new Set();
      const size = 2 + Math.floor(random() * 4);
      while (members.size < size) members.add(Math.floor(random() * homes));
      return { id: String(id), homes: [...members], worst: random() };
    });
    assert.equal(last(evolve(rings, { homes, seed })).moved, exact(rings, homes), `case ${seed}`);
    const pairs = rings.filter((ring) => ring.homes.length === 2);
    assert.equal(bestPairs(rings, homes).length * 2, exact(pairs, homes));
  }
});

test("a plan for the town is legal, beats two-way swaps and stays under the ceiling", async () => {
  const finder = await wholeTown();
  const homes = finder.cards.length;
  const rings = ringsOn(everyRing(finder), "2027-05-03");
  const { best } = last(evolve(rings, { homes }));
  const members = best.flatMap((ring) => ring.homes);
  assert.equal(new Set(members).size, members.length, "nobody moves twice");
  for (const ring of best) assert.ok(rings.includes(ring));
  assert.ok(moved(best) > 2 * moved(bestPairs(rings, homes)));
  assert.ok(moved(best) <= mostMoves(finder));
});

test("plans with parents get further than as many plans by chance", async () => {
  const finder = await wholeTown();
  const homes = finder.cards.length;
  const rings = ringsOn(everyRing(finder), "2027-05-03");
  const [two, one, none] = [2, 1, 0].map((parents) => last(evolve(rings, { homes, parents })).moved);
  assert.ok(none < one && one <= two, `${none}, ${one}, ${two}`);
});

test("the table of more lists shows what its script counts", () => {
  const { rows } = JSON.parse(readFileSync(new URL("../src/site/data/more-lists.json", import.meta.url), "utf8"));
  assert.deepEqual(rows[0], pooled(1));
  for (const [i, { lists, homes, free, pairs, rings }] of rows.entries()) {
    assert.deepEqual([lists, homes, free], [2 ** i, rows[0].homes, rows[0].free], "the same households, and only the lists change");
    assert.ok(pairs < rings && rings <= free && (i === 0 || (pairs > rows[i - 1].pairs && rings > rows[i - 1].rings)), `${lists} lists`);
  }
});

test("the search reaches the best plan that the exact solver found", async () => {
  const proven = JSON.parse(readFileSync(new URL("../src/site/data/swap-day-best.json", import.meta.url), "utf8"));
  const finder = await wholeTown();
  const rings = everyRing(finder);
  for (const [day, max] of [["2027-03-01", 5], ["2027-04-19", 4], ["2027-05-17", 5]]) {
    assert.equal(last(evolve(ringsOn(rings, day, { max }), { homes: finder.cards.length })).moved, proven[`${day} ${max}`], day);
  }
});
