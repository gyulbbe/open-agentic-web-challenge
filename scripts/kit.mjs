#!/usr/bin/env node
// The swap desk kit on the command line. It makes the same desks as the "Make a desk" page.
//
//   swap-desk init  <folder>          start a desk: desk.json and homes.csv
//   swap-desk check <folder>          look for mistakes
//   swap-desk build <folder> [out]    write the website, by default into <folder>/site

import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildCss } from "./css.mjs";
import { ROOT, copyFiles, deskFiles } from "./shared-files.mjs";
import { FILLED, makeDesk } from "../src/desk-kit/make-desk.js";
import { cardsFromCsv, csvFromCards } from "../src/lib/csv.js";
import { AgentNetwork, parseHocon, validateNetwork } from "../vendor/agentic-web/runtime/index.js";

const ABOUT = {
  key: "mill_lane", name: "Mill Lane Homes", short: "Mill Lane", prefix: "ML", kind: "Housing charity",
  tagline: "Forty homes between the mill and the river.",
  about: "Tenants who want to swap put a card on this list. We never print names or addresses.",
  theme: "coop", layout: "cards",
  areas: { mill_lane: "Mill Lane", riverside: "Riverside", station_road: "Station Road" },
  rules: { spareRooms: 1, perRoom: 2 },
  ruleWords: ["A swap may leave you with one spare bedroom at most.", "No more than two people to a bedroom.", "Nobody may pay, or ask for, money to swap."],
  replyDays: 42, contact: { phone: "your phone number", email: "your email address" }, updated: "",
  ringCallers: ["https://gyulbbe.github.io"],
};
const CARDS = [
  { id: "ML-01", home: { beds: 3, area: "mill_lane", stairs: 0, lift: false, rent: 640, pets: true, outdoor: "garden" }, household: { people: 1, rooms: 1 }, wants: { bedsMin: 1, bedsMax: 2, areas: ["riverside"], stairsMax: 1, liftOk: true, rentMax: 560, pets: false, outdoor: false }, from: "2027-02-01", to: "2027-06-30", note: "Ground floor would be best." },
  { id: "ML-02", home: { beds: 1, area: "riverside", stairs: 2, lift: false, rent: 430, pets: false, outdoor: "none" }, household: { people: 2, rooms: 1 }, wants: { bedsMin: 2, bedsMax: 2, areas: [], stairsMax: 2, liftOk: true, rentMax: 600, pets: false, outdoor: false }, from: "2027-03-01", to: "2027-05-31", note: "" },
];

const exists = (file) => access(file).then(() => true, () => false);
const read = async (file) => (await readFile(file, "utf8")).replace(/\r\n/g, "\n");
const stop = (why) => { console.error(why); process.exit(1); };

async function init(folder) {
  await mkdir(folder, { recursive: true });
  const files = { "desk.json": `${JSON.stringify({ ...ABOUT, updated: new Date().toISOString().slice(0, 10) }, null, 2)}\n`, "homes.csv": csvFromCards(CARDS), "flex.json": "{}\n" };
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(folder, name);
    if (await exists(file)) console.log(`kept     ${name}, which was there already`);
    else { await writeFile(file, text); console.log(`written  ${name}`); }
  }
  console.log("Fill in desk.json and homes.csv, then run: swap-desk build <folder>");
}

/** Read a desk's folder and make its files. Stops with a list when something is wrong. */
async function make(folder) {
  const { ringCallers = [], webring = null, ...about } = JSON.parse(await read(path.join(folder, "desk.json")).catch(() => stop(`There is no desk.json in ${folder}. Start with: swap-desk init <folder>`)));
  let homes;
  if (await exists(path.join(folder, "homes.csv"))) {
    const { cards, problems } = cardsFromCsv(await read(path.join(folder, "homes.csv")), { areas: about.areas, desk: about.key });
    if (problems.length) stop(problems.map(({ row, why }) => `homes.csv, row ${row}: ${why}`).join("\n"));
    homes = cards;
  } else homes = JSON.parse(await read(path.join(folder, "homes.json")));
  const flex = await exists(path.join(folder, "flex.json")) ? JSON.parse(await read(path.join(folder, "flex.json"))) : {};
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
  console.log(`${about.name}: ${homes.length} homes. The site is in ${out}. Put that folder on any web host.`);
}

const [command, folder, out] = process.argv.slice(2);
if (command === "init" && folder) await init(folder);
else if (command === "check" && folder) console.log(`${(await make(folder)).homes.length} homes, no mistakes found.`);
else if (command === "build" && folder) await build(folder, out);
else stop("Use: swap-desk init <folder>, swap-desk check <folder>, or swap-desk build <folder> [out]");
