// Counts how many households of the made-up town could move, by the way they look for a
// swap, and writes the town down for the Swap Day page. The page shows these numbers, and
// the tests count them again.
//
//   node scripts/town-numbers.mjs [--check]

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { townFinder } from "../src/lib/town-story.js";

const file = (name) => new URL(`../src/${name}`, import.meta.url);
const read = async (name) => JSON.parse(await readFile(file(name), "utf8"));

/** The whole town, with every note read and the cards that ask for money or papers set aside. */
export async function wholeTown() {
  const board = await read("desks/canal-quarter/cards.json");
  const town = {};
  for (const name of ["harbour-row", "millrace", "saint-brigids"]) town[name] = { homes: await read(`desks/${name}/homes.json`) };
  const aside = new Set(board.filter((card) => card.warnings).map((card) => card.id));
  return townFinder(town, board, new Set(board.map((card) => card.id)), aside);
}

/** @returns {Promise<{households:number, rows:{key:string, count:number}[]}>} */
export async function townNumbers() {
  const finder = await wholeTown();
  const count = { own: 0, pair: 0, ring3: 0, ring4: 0, ring5: 0 };
  for (const { id, desk } of finder.cards) {
    const sizes = finder.rings(id, { limit: 5000 }).map((ring) => ring.homes);
    if (sizes.some((homes) => homes.length === 2 && homes.every((one) => finder.card(one).desk === desk))) count.own += 1;
    if (sizes.some((homes) => homes.length === 2)) count.pair += 1;
    if (sizes.some((homes) => homes.length <= 3)) count.ring3 += 1;
    if (sizes.some((homes) => homes.length <= 4)) count.ring4 += 1;
    if (sizes.length) count.ring5 += 1;
  }
  return { households: finder.cards.length, rows: Object.entries(count).map(([key, value]) => ({ key, count: value })) };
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
