// Works out the best plan of every Swap Day exactly, with an integer programming solver, and
// checks that the evolutionary search on the page finds a plan that is just as good.
//
//   node scripts/prove-swap-day.mjs            needs Python with scipy

import { spawnSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { evolve, everyRing, ringsOn } from "../src/lib/swap-day.js";
import { wholeTown } from "./town-numbers.mjs";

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
const run = spawnSync("python", [fileURLToPath(new URL("exact-plan.py", import.meta.url))], { input: JSON.stringify({ homes, plans }), encoding: "utf8", maxBuffer: 1e8 });
if (run.status !== 0) throw new Error(run.stderr || String(run.error));
const best = JSON.parse(run.stdout);
await writeFile(new URL("../src/site/data/swap-day-best.json", import.meta.url), `${JSON.stringify(best, null, 1)}\n`);

let same = 0;
for (const { key, rings } of cases) {
  let last;
  for (const step of evolve(rings, { homes })) { last = step; if (step.moved >= best[key]) break; }
  if (last.moved === best[key]) same += 1;
  else console.log(`${key}: the search found ${last.moved}, the best is ${best[key]}`);
}
console.log(`The search found a best plan in ${same} of ${cases.length} cases.`);
