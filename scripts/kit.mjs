#!/usr/bin/env node
// The swap desk kit on the command line. It makes the same desks as the "Make a desk" page.
//
//   swap-desk init  <folder>          start a desk: desk.json and homes.csv
//   swap-desk check <folder>          look for mistakes
//   swap-desk count <folder> […]      how many households could swap, alone and with the other lists
//   swap-desk build <folder> [out]    write the website, by default into <folder>/site

import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildCss } from "./css.mjs";
import { ROOT, copyFiles, deskFiles } from "./shared-files.mjs";
import { ABOUT, SHEET } from "../src/desk-kit/example.js";
import { FILLED, makeDesk } from "../src/desk-kit/make-desk.js";
import { countSwaps, gapWords, joinLists, lengthWords } from "../src/lib/count-swaps.js";
import { cardsFromCsv, sheetText } from "../src/lib/csv.js";
import { today } from "../src/lib/dates.js";
import { count } from "../src/lib/numbers.js";
import { AgentNetwork, parseHocon, validateNetwork } from "../vendor/agentic-web/runtime/index.js";

const exists = (file) => access(file).then(() => true, () => false);
const read = async (file) => (await readFile(file, "utf8")).replace(/\r\n/g, "\n");
const stop = (why) => { console.error(why); process.exit(1); };
/** Read a JSON file. Some editors put an invisible mark at its start, which JSON does not allow. */
const readJson = async (file, missing) => {
  const text = await read(file).catch(() => stop(missing));
  try { return JSON.parse(text.replace(/^\uFEFF/, "")); } catch (error) { return stop(`${path.basename(file)} has a mistake in its JSON: ${error.message}`); }
};

async function init(folder) {
  await mkdir(folder, { recursive: true });
  const files = { "desk.json": `${JSON.stringify({ ...ABOUT, ringCallers: [new URL(ABOUT.finder).origin], updated: today() }, null, 2)}\n`, "homes.csv": SHEET };
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(folder, name);
    if (await exists(file)) console.log(`kept     ${name}, which was there already`);
    else { await writeFile(file, text); console.log(`written  ${name}`); }
  }
  console.log("Fill in desk.json and homes.csv, then run: swap-desk build <folder>");
}

/** Read a desk's folder and make its files. Stops with a list when something is wrong. */
async function make(folder) {
  const { ringCallers = [], webring = null, ...about } = await readJson(path.join(folder, "desk.json"), `There is no desk.json in ${folder}. Start with: swap-desk init <folder>`);
  // Answers can stand in the sheet, or in a file of their own.
  const flex = await exists(path.join(folder, "flex.json")) ? await readJson(path.join(folder, "flex.json")) : {};
  let homes;
  if (await exists(path.join(folder, "homes.csv"))) {
    const { cards, flex: answers, problems, left } = cardsFromCsv(sheetText(await readFile(path.join(folder, "homes.csv"))), { areas: about.areas, desk: about.key, prefix: about.prefix });
    if (problems.length) stop(problems.map(({ row, why }) => `homes.csv, row ${row}: ${why}`).join("\n"));
    if (left.length) console.log(`Columns that stay out of the desk: ${left.join(", ")}.`);
    for (const words of [gapWords(cards), lengthWords(cards)]) if (words) console.log(words);
    homes = cards;
    Object.assign(flex, answers);
  } else homes = await readJson(path.join(folder, "homes.json"), `There is no homes.csv in ${folder}.`);
  const template = Object.fromEntries(await Promise.all(FILLED.map(async (name) => [name, await read(path.join(ROOT, "src/desk-kit/template", name))])));
  const bridgePage = await read(path.join(ROOT, "vendor/agentic-web/templates/bridge/action-bridge.html"));
  const { files, problems } = makeDesk({ about, homes, flex, ringCallers, webring, template, bridgePage, runtime: { parseHocon, AgentNetwork, validateNetwork } });
  if (problems.length) stop(problems.join("\n"));
  return { about, homes, files };
}

async function build(folder, out = path.join(folder, "site")) {
  const { about, homes, files } = await make(folder);
  files.set("style.css", await buildCss(path.join(ROOT, "src/styles/style.css"), [path.join(ROOT, "src")]));
  await copyFiles(await deskFiles(), out);
  for (const [name, text] of files) { await mkdir(path.dirname(path.join(out, name)), { recursive: true }); await writeFile(path.join(out, name), text); }
  console.log(`${about.name}: ${count(homes.length, "home")}. The site is in ${out}. Put that folder on any web host.`);
}

/** What would it bring to join? Nothing is published, and no AI model is asked. */
async function countAll(folders) {
  const desks = [];
  for (const one of folders) { const { about, homes } = await make(one); desks.push({ ...about, homes }); }
  const say = ({ upTo }) => `${upTo[2].toLocaleString("en-GB")} could swap with one other home, ${upTo[5].toLocaleString("en-GB")} in a ring of up to five`;
  for (const desk of desks) {
    console.log(`${desk.name}, ${count(desk.homes.length, "household")}`);
    console.log(`  on its own:            ${say(countSwaps(joinLists([desk])))}`);
    if (desks.length > 1) console.log(`  with the other lists:  ${say(countSwaps(joinLists(desks), desk.key))}`);
  }
}

const [command, folder, out] = process.argv.slice(2);
if (command === "init" && folder) await init(folder);
else if (command === "check" && folder) console.log(`${count((await make(folder)).homes.length, "home")}, no mistakes found.`);
else if (command === "count" && folder) await countAll(process.argv.slice(3));
else if (command === "build" && folder) await build(folder, out);
else stop("Use: swap-desk init <folder>, swap-desk check <folder>, swap-desk count <folder> [<folder>], or swap-desk build <folder> [out]");
