// What does one more landlord change? The same 2,400 made-up households, on 48 lists of 50
// homes, are looked at in towns of one list, of two, and so on up to sixteen. For each size it
// plans the same Swap Day and counts who can move. The Swap Day page shows the result.
//
//   node scripts/more-lists.mjs           writes src/site/data/more-lists.json, in some minutes
//   node scripts/more-lists.mjs --solver  the evolution against an exact solver that gets one
//                                         minute for each town. Needs Python with scipy

import { spawnSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { RingFinder } from "../src/lib/ring-finder.js";
import { evolve, seeded } from "../src/lib/swap-day.js";
import { TOWN_RULES } from "../src/lib/town-story.js";
import { DESKS, rollHousehold } from "./make-town.mjs";

const DAY = "2027-05-03";
const LISTS = 48;
const HOMES = 50;
/** In a big town a household has hundreds of homes to choose from. It looks at so many of them. */
const LOOKS_AT = 10;

/** The households of some lists, rolled with the dice of Saltmere's three landlords in turn. */
export function townOf(first, lists) {
  const landlords = Object.entries(DESKS);
  return Array.from({ length: lists }, (_, i) => {
    const list = first + i;
    const [folder, { prefix }] = landlords[list % landlords.length];
    return Array.from({ length: HOMES }, (__, n) => ({ ...rollHousehold(folder, `${prefix}-${list * HOMES + n + 1}`, 0).card, list }));
  }).flat();
}

/**
 * The rings that could move on the day. Of many homes that fit, a household looks at the few
 * that the fewest others want, because those are the hardest to find somebody for, and at
 * some more by chance.
 */
export function ringsOf(cards, { max = 5, looksAt = LOOKS_AT } = {}) {
  const finder = new RingFinder(cards, TOWN_RULES);
  const random = seeded(3);
  const isFree = cards.map(({ from, to }) => (!from || from <= DAY) && (!to || to >= DAY));
  const fits = cards.map((_, i) => (isFree[i] ? finder.movesOf(i).filter(({ kind, to }) => kind === "ready" && isFree[to]) : []));
  const wanted = new Array(cards.length).fill(0);
  for (const { to } of fits.flat()) wanted[to] += 1;
  const moves = fits.map((all) => {
    if (all.length <= looksAt) return all;
    const others = all.toSorted((a, b) => wanted[a.to] - wanted[b.to]);
    const some = others.splice(0, Math.ceil(looksAt / 2));
    while (some.length < looksAt) some.push(...others.splice(Math.floor(random() * others.length), 1));
    return some;
  });
  const rings = [];
  const path = [];
  const walk = (worst) => {
    const [start] = path;
    for (const { to, score } of moves[path.at(-1)]) {
      if (to === start) rings.push({ homes: [...path], worst: Math.min(worst, score) });
      // Each ring is found once, from its first household on.
      else if (to > start && path.length < max && !path.includes(to)) { path.push(to); walk(Math.min(worst, score)); path.pop(); }
    }
  };
  for (let i = 0; i < cards.length; i += 1) { path.push(i); walk(1); path.pop(); }
  return { rings, free: isFree.filter(Boolean).length };
}

/** How many households the evolution moves. */
export function planned(rings, homes) {
  let moved = 0;
  for (const step of evolve(rings, { homes })) moved = step.moved;
  return moved;
}

/** All towns of one size together: how many households there are, how many are free that day, and how many move. */
export function pooled(lists, all = LISTS) {
  const sum = { lists, homes: 0, free: 0, pairs: 0, rings: 0 };
  for (let first = 0; first < all; first += lists) {
    const cards = townOf(first, lists);
    const { rings, free } = ringsOf(cards);
    sum.homes += cards.length;
    sum.free += free;
    sum.pairs += planned(ringsOf(cards, { max: 2, looksAt: Infinity }).rings, cards.length);
    sum.rings += planned(rings, cards.length);
  }
  return sum;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--solver")) {
    const seconds = 60;
    for (const lists of [4, 8, 16, 32]) for (let first = 0; first < 3 * lists && first + lists <= 96; first += lists) {
      const cards = townOf(first, lists);
      const { rings } = ringsOf(cards);
      const start = performance.now();
      const moved = planned(rings, cards.length);
      const took = Math.round((performance.now() - start) / 100) / 10;
      const run = spawnSync("python", [fileURLToPath(new URL("exact-plan.py", import.meta.url))], { input: JSON.stringify({ homes: cards.length, seconds, plans: { town: rings.map(({ homes }) => homes) } }), encoding: "utf8", maxBuffer: 1e8 });
      if (run.status !== 0) throw new Error(run.stderr || String(run.error));
      const [found, most] = JSON.parse(run.stdout).town;
      console.log(`${cards.length} homes, ${rings.length} rings: the evolution moves ${moved} in ${took} s, the solver ${found}${found === most ? ", and no plan moves more" : ` in ${seconds} s, and knows that no plan moves more than ${most}`}`);
    }
  } else {
    const rows = [1, 2, 4, 8, 16].map((lists) => { const row = pooled(lists); console.log(row); return row; });
    await writeFile(new URL("../src/site/data/more-lists.json", import.meta.url), `${JSON.stringify({ day: DAY, homes: HOMES, rows }, null, 1)}\n`);
  }
}
