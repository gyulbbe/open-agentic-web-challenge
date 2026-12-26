// The desk kit: turns a landlord's list into a complete swap desk, a small website whose
// agent other sites can talk to. It is pure text in, text out, so the same code runs in the
// command line tool (kit.mjs), in this project's build and on the "Make a desk" page.

import { countWord } from "../lib/numbers.js";
import { cardProblems, RESERVED } from "../lib/swap-card.js";
import { fillText, networkFiles } from "./network-files.js";

/** Template files that hold <<placeholders>>. All the others are copied as they are. */
export const FILLED = ["index.html", "icon.svg", "network.hocon", "agent-manifest.json", "start.json"];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ADDRESS = /^https:\/\/|^http:\/\/(?:localhost|127\.0\.0\.1)[:/]/;
const ACCENTS = { council: "#1c5d8f", coop: "#2f7048", trust: "#7a3c78", board: "#8f4a00" };
const isSite = (text) => { try { return new URL(text).origin === text; } catch { return false; } };
/** What desk.json may hold, besides ringCallers and webring. */
const DETAILS = "key folder name short prefix kind place tagline about theme layout areas rules ruleWords replyDays contact updated madeUp finder inbox answers".split(" ");
/** The lowest and the highest number that each of a landlord's limits may be. */
const LIMITS = { spareRooms: [0, 8], perRoom: [1, 8] };
const isText = (value) => typeof value === "string";

/** What is wrong with a landlord's rules. A limit that is spelt wrong would be passed over without a word. */
function ruleProblems({ rules = {}, ruleWords = [], replyDays = null }) {
  const problems = Object.entries(rules).flatMap(([name, value]) => {
    if (name === "stepFreeForNeed") return typeof value === "boolean" ? [] : [`The rule "${name}" is true or false.`];
    if (!Object.hasOwn(LIMITS, name)) return [`There is no rule called "${name}". There are ${Object.keys(LIMITS).join(", ")} and stepFreeForNeed. Any other rule goes into "ruleWords", in words.`];
    const [low, high] = LIMITS[name];
    return Number.isInteger(value) && value >= low && value <= high ? [] : [`The rule "${name}" is a whole number from ${low} to ${high}.`];
  });
  if (!Array.isArray(ruleWords) || !ruleWords.every(isText)) problems.push("\"ruleWords\" is a list of sentences.");
  if (replyDays !== null && !(Number.isInteger(replyDays) && replyDays > 0)) problems.push("\"replyDays\" is a number of days, or null.");
  return problems;
}

/** What is wrong with a desk's own details, in plain words. */
export function aboutProblems(about, ringCallers = []) {
  const problems = [];
  if (!about.name?.trim()) problems.push("The desk needs a name.");
  else if (!/^[a-z][a-z0-9_]{1,30}$/.test(about.key || "")) problems.push("The key needs 2 to 31 small letters, digits or underscores, starting with a letter.");
  if (!/^[A-Z]{1,4}$/.test(about.prefix || "")) problems.push("The prefix needs one to four capital letters.");
  if (RESERVED.includes(about.prefix)) problems.push(`The prefix ${about.prefix} means something else already. Take another one.`);
  if (!Object.keys(about.areas || {}).length) problems.push("Name at least one area.");
  else if (Array.isArray(about.areas) || !Object.values(about.areas).every(isText)) problems.push("\"areas\" gives each area a short word and its name, such as { \"harbour\": \"Harbour\" }.");
  for (const name of Object.keys(about).filter((one) => !DETAILS.includes(one))) problems.push(`"${name}" in desk.json means nothing to the kit. Is it spelt right?`);
  problems.push(...ruleProblems(about));
  if (!Object.hasOwn(ACCENTS, about.theme)) problems.push(`The theme is one of ${Object.keys(ACCENTS).join(", ")}.`);
  // A tenant who has handed in a ring must be able to rely on it (see template/bridge/delivery.js).
  for (const name of ["inbox", "answers"]) if (about[name] && !ADDRESS.test(about[name])) problems.push(`"${name}" needs an address that begins with https://.`);
  for (const site of ringCallers) if (!isSite(site)) problems.push(`"${site}" under ringCallers is no site. Write it like https://example.org, with nothing behind it.`);
  if (ringCallers.length && !about.madeUp && !about.inbox && !EMAIL.test(about.contact?.email || "")) problems.push("Signed rings have to arrive somewhere. Give an email address, or name no sites that may bring them.");
  return problems;
}

/** The value that most cards share. */
function commonest(values) {
  const times = new Map();
  for (const value of values) times.set(value, (times.get(value) ?? 0) + 1);
  return [...times].sort(([, a], [, b]) => b - a)[0]?.[0];
}

/** A search for the page to suggest. It finds something on every list, also on one that says little. */
function searchQuestion(homes) {
  const known = homes.filter(({ home }) => home.beds);
  const flat = known.filter(({ home }) => home.stairs === 0);
  const beds = (some) => (some.some(({ home }) => home.beds === 2) ? 2 : commonest(some.map(({ home }) => home.beds)));
  if (flat.length) return `Which ${countWord(beds(flat))}-bedroom homes have no steps?`;
  if (!known.length) return "Which homes are on your list?";
  return `Which homes have ${countWord(beds(known))} ${beds(known) === 1 ? "bedroom" : "bedrooms"}?`;
}

/** Another question to suggest: about something a household has answered, or else about an area. */
function exampleQuestion(homes, flex, areas) {
  for (const [home, answers] of Object.entries(flex)) {
    const stairs = answers.find((one) => one.topic === "stairs" && one.stairsMax);
    if (stairs) return `Would ${home} take a home up ${stairs.stairsMax} flight${stairs.stairsMax === 1 ? "" : "s"} of stairs, pets allowed?`;
  }
  const area = commonest(homes.map(({ home }) => home.area).filter(Boolean));
  return area ? `Which homes are in ${areas[area] ?? area}?` : "Which homes are on your list?";
}

/**
 * Make every generated file of one desk.
 *
 * @param {object} desk
 * @param {object} desk.about name, areas, house rules and contact (see src/desks for examples)
 * @param {object[]} desk.homes swap cards
 * @param {object} desk.flex what households would bend on, by home number
 * @param {string[]} desk.ringCallers sites that may bring signed rings, as exact origins
 * @param {Record<string,string>} desk.template the files named in FILLED, as text
 * @param {object} desk.runtime {parseHocon, AgentNetwork, validateNetwork} of agentic-web
 * @returns {{files: Map<string,string>, problems: string[]}}
 */
export function makeDesk({ about, homes, flex = {}, ringCallers = [], webring = null, template, bridgePage, runtime }) {
  const problems = aboutProblems(about, ringCallers);
  const ids = new Set();
  for (const card of homes) {
    if (ids.has(card.id)) problems.push(`${card.id} is on the list twice.`);
    ids.add(card.id);
    for (const wrong of about.layout === "board" ? [] : cardProblems(card)) problems.push(`${card.id}: ${wrong}`);
  }
  for (const id of Object.keys(flex)) if (!ids.has(id)) problems.push(`There is an answer for ${id}, but no such home.`);
  if (problems.length) return { files: new Map(), problems };

  const accent = ACCENTS[about.theme];
  const [search, example] = [searchQuestion(homes), exampleQuestion(homes, flex, about.areas)];
  const kind = about.kind || "a landlord";
  const who = `${/^[aeiou]/i.test(kind) ? "an" : "a"} ${kind.toLowerCase()}${about.place ? ` in ${about.place}` : ""}`;
  const look = { isTable: about.layout === "table", isBoard: about.layout === "board", isCards: about.layout === "cards", sort: about.layout === "board" ? "noticeboard" : "landlord" };
  const words = { kind: "", tagline: "", about: "", ...about, ...look, accent, search, example, protocol: about.key.replace(/_+/g, "-"), who, rings: ringCallers.length > 0 };
  const files = networkFiles({
    name: about.key,
    hocon: fillText(template["network.hocon"], words),
    manifest: JSON.parse(fillText(template["agent-manifest.json"], words)),
    bridgePage,
    bridgeModule: true,
    runtime,
  });
  files.set("index.html", fillText(template["index.html"], words, { html: true }));
  files.set("icon.svg", fillText(template["icon.svg"], words, { html: true }));
  files.set("start.json", fillText(template["start.json"], words));
  files.set("desk.json", `${JSON.stringify({ ...about, ringCallers, webring }, null, 2)}\n`);
  files.set("homes.json", `[\n${homes.map((card) => `  ${JSON.stringify(card)}`).join(",\n")}\n]\n`);
  // A landlord whose own system answers does not want the answers to lie in a public file.
  files.set("flex.json", `${JSON.stringify(about.answers ? {} : flex, null, 2)}\n`);
  // Other sites can read a desk only from a host that lets them. GitHub Pages always does.
  // Netlify and Cloudflare Pages read this file. And GitHub Pages skips folders that begin
  // with a dot, unless there is a .nojekyll.
  files.set("_headers", "/*\n  Access-Control-Allow-Origin: *\n");
  files.set(".nojekyll", "");
  return { files, problems };
}
