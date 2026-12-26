// The ring finder against brute force, on small random towns where trying everything is
// possible, and against its own promises on the published town.

import { test } from "node:test";
import assert from "node:assert/strict";
import { RingFinder, checkMove, ringId, sharedWindow, MIN_SHARED_DAYS } from "../src/lib/ring-finder.js";
import { blankCard } from "../src/lib/swap-card.js";

/** Small, repeatable random numbers. */
function dice(seed) {
  let state = seed;
  return () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
}

function randomTown(seed, size) {
  const roll = dice(seed);
  const pick = (list) => list[Math.floor(roll() * list.length)];
  const areas = ["north", "south", "east"];
  return Array.from({ length: size }, (_, i) => {
    const card = blankCard(`H-${String(i + 1).padStart(2, "0")}`, "desk");
    Object.assign(card.home, { beds: pick([1, 2]), stairs: pick([0, 0, 1, 2]), lift: false, area: pick(areas), rent: pick([400, 450, 500]), pets: roll() < 0.6, outdoor: pick(["none", "garden"]) });
    card.household = { people: 1, rooms: null };
    const beds = pick([1, 2]);
    Object.assign(card.wants, { bedsMin: beds, bedsMax: beds, stairsMax: pick([0, 1, 9]), liftOk: true, areas: pick([[], [], ["north"], ["south", "east"]]), rentMax: pick([450, 500, 600]), pets: roll() < 0.2, outdoor: roll() < 0.2 });
    card.from = pick(["2027-01-01", "2027-02-01", "2027-04-20"]);
    card.to = pick(["2027-05-01", "2027-06-01"]);
    return card;
  });
}

/** Every ring through one home, found by trying every path. */
function bruteForce(cards, start, max) {
  const fine = (a, b) => checkMove(a, b, {}).every((check) => check.ok === true);
  const found = new Set();
  const walk = (path) => {
    if (path.length > 1 && fine(path.at(-1), start) && sharedWindow(path).days >= MIN_SHARED_DAYS) found.add(ringId(path.map((card) => card.id)));
    if (path.length === max) return;
    for (const card of cards) if (!path.includes(card) && fine(path.at(-1), card)) walk([...path, card]);
  };
  walk([start]);
  return found;
}

test("finds exactly the rings that brute force finds", () => {
  let rings = 0;
  for (let seed = 1; seed <= 40; seed += 1) {
    const cards = randomTown(seed, 13);
    const finder = new RingFinder(cards, {});
    for (const card of cards.slice(0, 3)) {
      const quick = new Set(finder.rings(card.id, { max: 4 }).map((ring) => ring.id));
      assert.deepEqual([...quick].sort(), [...bruteForce(cards, card, 4)].sort(), `town ${seed}, home ${card.id}`);
      rings += quick.size;
    }
  }
  assert.ok(rings > 100, `The towns had only ${rings} rings, too few to prove much.`);
});

test("every ring it reports is closed, and everybody in it moves once", () => {
  const finder = new RingFinder(randomTown(7, 30), {});
  const rings = finder.cards.flatMap((card) => finder.rings(card.id, { limit: 200 }));
  assert.ok(rings.length > 20);
  for (const ring of rings) {
    assert.equal(new Set(ring.moves.map((move) => move.from)).size, ring.homes.length);
    assert.equal(new Set(ring.moves.map((move) => move.to)).size, ring.homes.length);
    ring.moves.forEach((move, i) => assert.equal(move.to, ring.moves[(i + 1) % ring.moves.length].from));
  }
});

test("a fact nobody stated is never counted as a yes", () => {
  const [mover, target] = randomTown(3, 2);
  target.home.rent = null;
  assert.equal(checkMove(mover, target, {}).find((check) => check.topic === "rent").ok, null);
  mover.wants.pets = true;
  target.home.pets = null;
  assert.equal(checkMove(mover, target, {}).find((check) => check.topic === "pets").ok, null);
});

test("whoever can climb no stairs takes a lift only when they say so", () => {
  const mover = blankCard("H-01", "desk");
  const target = blankCard("H-02", "desk");
  const stairs = (stairsMax, liftOk, home) => { Object.assign(mover.wants, { stairsMax, liftOk }); Object.assign(target.home, home); return checkMove(mover, target, {}).find(({ topic }) => topic === "stairs").ok; };
  const lift = { stairs: 0, lift: true };
  assert.deepEqual([true, false, null].map((liftOk) => stairs(0, liftOk, lift)), [true, false, null]);
  assert.deepEqual([true, false, null].map((liftOk) => stairs(2, liftOk, lift)), [true, false, true], "whoever can climb two flights is not stuck without it");
  assert.equal(stairs(0, null, { stairs: 0, lift: false }), true);
  assert.equal(stairs(0, null, { stairs: 1, lift: true }), false);
});

test("a landlord's house rules can refuse a move that the household would like", () => {
  const [mover, target] = randomTown(5, 2);
  Object.assign(mover, { household: { people: 1, rooms: 1 } });
  Object.assign(mover.wants, { stairsMax: 3 });
  Object.assign(target.home, { beds: 3, stairs: 0, lift: false });
  const rule = (rules) => checkMove(mover, target, rules).find((check) => check.topic === "rules").ok;
  assert.equal(rule({ spareRooms: 1 }), false, "two spare bedrooms are too many");
  assert.equal(rule({ spareRooms: 2 }), true);
  assert.equal(rule({ spareRooms: 2, stepFreeForNeed: true }), false, "a step-free home is kept for somebody who needs it");
});

test("one person or a couple can live in a studio, and nobody who needs a bedroom", () => {
  const [mover, target] = randomTown(5, 2);
  Object.assign(target.home, { beds: 0, stairs: 1, lift: false });
  const says = (people, bedsMin) => {
    Object.assign(mover, { household: { people, rooms: null } });
    Object.assign(mover.wants, { bedsMin, bedsMax: 1 });
    const checks = checkMove(mover, target, { perRoom: 2, spareRooms: 1 });
    return ["beds", "rules"].map((topic) => checks.find((check) => check.topic === topic).ok);
  };
  assert.deepEqual([says(1, 0), says(2, 0), says(3, 0), says(1, 1)], [[true, true], [true, true], [true, false], [false, true]]);
});

test("the window in which a ring can move is one that everybody shares", () => {
  const cards = randomTown(11, 30);
  const finder = new RingFinder(cards, {});
  const rings = finder.cards.flatMap((card) => finder.rings(card.id, { limit: 200 }));
  assert.ok(rings.length > 20);
  for (const ring of rings) {
    for (const id of ring.homes) {
      const card = finder.card(id);
      assert.ok(card.from <= ring.window.from && card.to >= ring.window.to);
    }
    assert.ok(ring.window.days >= MIN_SHARED_DAYS);
  }
});
