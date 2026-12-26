// Works out the best plan of every Swap Day exactly, with an integer programming solver, and
// checks that the evolutionary search on the page finds a plan that is just as good. Then it
// gives simpler searches the same task, to see what the evolution is worth.
//
//   node scripts/prove-swap-day.mjs            needs Python with scipy
//   node scripts/prove-swap-day.mjs --compare  the simpler searches too, each with ten seeds

import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { evolve, everyRing, ringsOn } from "../src/lib/swap-day.js";
import { wholeTown } from "./town-numbers.mjs";

const BEST = new URL("../src/site/data/swap-day-best.json", import.meta.url);
const finder = await wholeTown();
const homes = finder.cards.length;
const all = everyRing(finder);
const plans = {};
const cases = [];
for (let week = 0; week < 26; week += 1) {
  const day = new Date(Date.UTC(2027, 1, 1) + week * 7 * 86_400_000).toISOString().slice(0, 10);
  for (const max of [2, 3, 4, 5]) {
    const rings = ringsOn(all, day, { max });
    plans[`${day} ${max}`] = rings.map((ring) => ring.homes);
    cases.push({ key: `${day} ${max}`, rings });
  }
}

/** The most households that a search moves. It stops early when no plan can be better. */
function searched(rings, best, options) {
  let moved = 0;
  for (const step of evolve(rings, { homes, ...options })) { moved = Math.max(moved, step.moved); if (moved >= best) break; }
  return moved;
}

/** Without any search: again and again the ring that is in the way of the fewest others, for each home that it moves. */
function leastInTheWay(rings) {
  const open = new Set(rings);
  const rivals = (ring) => [...open].filter((other) => other !== ring && other.homes.some((home) => ring.homes.includes(home)));
  let moved = 0;
  while (open.size) {
    const [next] = [...open].map((ring) => ({ ring, against: rivals(ring) })).sort((a, b) => a.against.length / a.ring.homes.length - b.against.length / b.ring.homes.length);
    for (const ring of [next.ring, ...next.against]) open.delete(ring);
    moved += next.ring.homes.length;
  }
  return moved;
}

if (process.argv.includes("--compare")) {
  const best = JSON.parse(await readFile(BEST, "utf8"));
  const seeds = Array.from({ length: 10 }, (_, i) => i + 1);
  const ways = { "two parents (the page)": { parents: 2 }, "one parent": { parents: 1 }, "no parents, only chance": { parents: 0 } };
  const report = (name, results) => {
    const short = results.map(({ key, moved }) => best[key] - moved);
    console.log(`${name}: a best plan in ${short.filter((gap) => !gap).length} of ${short.length} runs, ${Math.max(...short)} households short at worst`);
  };
  for (const [name, options] of Object.entries(ways)) report(name, cases.flatMap(({ key, rings }) => seeds.map((seed) => ({ key, moved: searched(rings, best[key], { ...options, seed }) }))));
  report("no search, the least disputed ring first", cases.map(({ key, rings }) => ({ key, moved: leastInTheWay(rings) })));
} else {
  const run = spawnSync("python", [fileURLToPath(new URL("exact-plan.py", import.meta.url))], { input: JSON.stringify({ homes, plans }), encoding: "utf8", maxBuffer: 1e8 });
  if (run.status !== 0) throw new Error(run.stderr || String(run.error));
  const best = JSON.parse(run.stdout);
  await writeFile(BEST, `${JSON.stringify(best, null, 1)}\n`);
  let same = 0;
  for (const { key, rings } of cases) {
    const moved = searched(rings, best[key]);
    if (moved === best[key]) same += 1;
    else console.log(`${key}: the search found ${moved}, the best is ${best[key]}`);
  }
  console.log(`The search found a best plan in ${same} of ${cases.length} cases.`);
}
