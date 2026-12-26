// Counts how many households of the made-up town could move, by the way they look for a
// swap, and writes the town down for the Swap Day page. The page shows these numbers, and
// the tests count them again.
//
//   node scripts/town-numbers.mjs [--check]

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { countSwaps } from "../src/lib/count-swaps.js";
import { TOWN_RULES, townFinder } from "../src/lib/town-story.js";

const file = (name) => new URL(`../src/${name}`, import.meta.url);
const read = async (name) => JSON.parse(await readFile(file(name), "utf8"));

/** The whole town, with every note read or none, and the cards that ask for money or papers set aside. */
export async function wholeTown({ notes = true } = {}) {
  const board = await read("desks/canal-quarter/cards.json");
  const town = {};
  for (const name of ["harbour-row", "millrace", "saint-brigids"]) town[name] = { homes: await read(`desks/${name}/homes.json`) };
  const aside = new Set(board.filter((card) => card.warnings).map((card) => card.id));
  return townFinder(town, board, new Set(notes ? board.map((card) => card.id) : []), aside);
}

/**
 * `unread` is `ring5` without the notes: what code finds when nobody has read anything.
 * `others` counts those who find a ring through somebody else's note. `sameDay` is the best
 * plan for one day on which everybody moves, on the best of the days of the Swap Day page.
 *
 * @returns {Promise<{households:number, rows:{key:string, count:number}[], others:number, sameDay:{most:number, days:number}}>}
 */
export async function townNumbers() {
  const { cards } = await wholeTown();
  const { cards: listed } = await wholeTown({ notes: false });
  const { households, upTo } = countSwaps({ cards, rules: TOWN_RULES });
  const unread = countSwaps({ cards: listed, rules: TOWN_RULES }).upTo[5];
  const writers = [cards, listed].map((some) => countSwaps({ cards: some, rules: TOWN_RULES }, "canal_quarter").upTo[5]);
  const own = Object.keys(TOWN_RULES).reduce((sum, desk) => sum + countSwaps({ cards: cards.filter((card) => card.desk === desk), rules: TOWN_RULES }).upTo[2], 0);
  const count = { own, pair: upTo[2], ring3: upTo[3], ring4: upTo[4], ring5: upTo[5], unread };
  const best = await read("site/data/swap-day-best.json");
  const sameDay = { most: Math.max(...Object.values(best)), days: new Set(Object.keys(best).map((setting) => setting.split(" ")[0])).size };
  return { households, rows: Object.entries(count).map(([key, value]) => ({ key, count: value })), others: upTo[5] - unread - (writers[0] - writers[1]), sameDay };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cards = (await wholeTown()).cards.map(({ note, mine, ask, lang, ...card }) => card);
  const files = {
    "site/data/town-numbers.json": `${JSON.stringify(await townNumbers(), null, 2)}\n`,
    "site/data/town.json": `[\n${cards.map((card) => JSON.stringify(card)).join(",\n")}\n]\n`,
  };
  for (const [name, text] of Object.entries(files)) {
    if (!process.argv.includes("--check")) await writeFile(file(name), text);
    else if ((await readFile(file(name), "utf8")).replace(/\r\n/g, "\n") !== text) { console.log(`${name} is out of date.`); process.exitCode = 1; }
  }
  console.log(process.argv.includes("--check") ? "Checked the town's numbers." : files["site/data/town-numbers.json"]);
}
