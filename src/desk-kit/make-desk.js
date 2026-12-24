// The desk kit: turns a landlord's list into a complete swap desk, a small website whose
// agent other sites can talk to. It is pure text in, text out, so the same code runs in the
// command line tool (kit.mjs), in this project's build and on the "Make a desk" page.

import { cardProblems } from "../lib/swap-card.js";
import { fillText, networkFiles } from "./network-files.js";

/** Template files that hold <<placeholders>>. All the others are copied as they are. */
export const FILLED = ["index.html", "icon.svg", "network.hocon", "agent-manifest.json"];

const ACCENTS = { council: "#1c5d8f", coop: "#2f7048", trust: "#7a3c78", board: "#8f4a00" };

/** What is wrong with a desk's own details, in plain words. */
export function aboutProblems(about) {
  const problems = [];
  if (!/^[a-z][a-z0-9_]{1,30}$/.test(about.key || "")) problems.push("The key needs 2 to 31 small letters, digits or underscores, starting with a letter.");
  if (!about.name?.trim()) problems.push("The desk needs a name.");
  if (!/^[A-Z]{1,4}$/.test(about.prefix || "")) problems.push("The prefix needs one to four capital letters.");
  if (!Object.keys(about.areas || {}).length) problems.push("Name at least one area.");
  if (!Object.hasOwn(ACCENTS, about.theme)) problems.push(`The theme is one of ${Object.keys(ACCENTS).join(", ")}.`);
  return problems;
}

/** A question for the page's example, about something a household has answered. */
function exampleQuestion(homes, flex) {
  for (const [home, answers] of Object.entries(flex)) {
    const stairs = answers.find((one) => one.topic === "stairs" && one.stairsMax);
    if (stairs) return `Would ${home} take a home up ${stairs.stairsMax} flight${stairs.stairsMax === 1 ? "" : "s"} of stairs, pets allowed?`;
  }
  return `Would ${homes[0]?.id || "A-01"} take a home up 2 flights of stairs?`;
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
  const problems = aboutProblems(about);
  const ids = new Set();
  for (const card of homes) {
    if (ids.has(card.id)) problems.push(`${card.id} is on the list twice.`);
    ids.add(card.id);
    for (const wrong of about.layout === "board" ? [] : cardProblems(card)) problems.push(`${card.id}: ${wrong}`);
  }
  for (const id of Object.keys(flex)) if (!ids.has(id)) problems.push(`There is an answer for ${id}, but no such home.`);
  if (problems.length) return { files: new Map(), problems };

  const accent = ACCENTS[about.theme];
  const example = exampleQuestion(homes, flex);
  const kind = about.kind || "a landlord";
  const words = { ...about, accent, example, protocol: about.key.replace(/_+/g, "-"), kind_lower: `${/^[aeiou]/i.test(kind) ? "an" : "a"} ${kind.toLowerCase()}` };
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
  files.set("desk.json", `${JSON.stringify({ ...about, example, ringCallers, webring }, null, 2)}\n`);
  files.set("homes.json", `[\n${homes.map((card) => `  ${JSON.stringify(card)}`).join(",\n")}\n]\n`);
  files.set("flex.json", `${JSON.stringify(flex, null, 2)}\n`);
  return { files, problems };
}
