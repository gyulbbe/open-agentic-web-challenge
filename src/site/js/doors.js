// The doors that this page may knock on. The published network names the four desks of
// Saltmere, and stays as it is. A visitor can add any other landlord's desk by its address.
// It joins the copy of the network that runs in this tab, under the same rules as the four.

import { countWord } from "../lib/numbers.js";
import { parseExternalAgent } from "../runtime/kernel.js";
import { safeName } from "../runtime/runner.js";
import { RESERVED } from "../lib/swap-card.js";

/** Names go to a model and onto the page, so they are short and hold no signs but these. */
const NAME = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,'’&()/-]{1,59}$/u;
const plainName = (text) => (typeof text === "string" && NAME.test(text.trim()) ? text.trim() : "");
const whole = (value, low, high, other) => (Number.isInteger(value) && value >= low && value <= high ? value : other);

/** The address that agents use: the desk's folder, and the name of its network. */
const agentAt = (desk) => new URL(desk.key, desk.url).href;

/** The folders to look in, whether somebody pastes a desk's address or the one for its agent. */
function foldersFrom(address) {
  if (/\s/.test(address)) throw new TypeError("No address has a space in it.");
  const url = new URL(/^https?:/i.test(address) ? address : `https://${address}`);
  const path = `${url.origin}${url.pathname}`;
  return path.endsWith("/") ? [path] : [`${path}/`, new URL("./", path).href];
}

/**
 * Take from a stranger's desk.json only what has the right shape.
 *
 * @param {object} about the file
 * @param {string} folder where it lies
 * @param {object} known the desks that this page has already, by key
 */
export function checkDesk(about, folder, known = {}) {
  const [key, prefix] = [about?.key, about?.prefix].map((text) => (typeof text === "string" ? text : ""));
  const name = plainName(about?.name);
  const rules = about?.rules ?? {};
  const areas = Object.fromEntries(Object.entries(about?.areas ?? {}).filter(([slug, label]) => /^[a-z0-9_]{1,40}$/.test(slug) && plainName(label)).slice(0, 30));
  if (!/^[a-z][a-z0-9_]{1,30}$/.test(key) || !/^[A-Z]{1,4}$/.test(prefix) || RESERVED.includes(prefix) || !name || !Object.keys(areas).length) throw new Error("There is a desk.json, but it is not the one of a swap desk.");
  const url = new URL("./", folder).href;
  const tool = safeName(parseExternalAgent(new URL(key, url).href, new URL(url).origin).agentName);
  const twin = Object.values(known).find((desk) => desk.key === key || desk.prefix === prefix || desk.tool === tool);
  if (twin) throw new Error(twin.url === url ? `${twin.name} is on the ring road already.` : `${name} has the same ${twin.prefix === prefix ? `home numbers, ${prefix}-01 and so on,` : "name for agents"} as ${twin.name}. Nobody could tell them apart.`);
  return {
    key, name, prefix, areas, url, tool,
    short: plainName(about.short).slice(0, 18) || name.split(" ").slice(0, 2).join(" ").slice(0, 18),
    kind: plainName(about.kind) || "Landlord",
    rules: { spareRooms: whole(rules.spareRooms, 0, 8, 1), perRoom: whole(rules.perRoom, 1, 8, 2), stepFreeForNeed: rules.stepFreeForNeed === true },
    // Only a desk that names this site opens its window for a signed ring from here.
    takesRings: Array.isArray(about.ringCallers) && about.ringCallers.includes(globalThis.location?.origin),
    added: true,
  };
}

/** Read the public file of the desk at an address. Throws a sentence for the visitor. */
export async function findDesk(address, known) {
  let folders = [];
  try { folders = foldersFrom(address.trim()); } catch { throw new Error("That is not a web address."); }
  for (const folder of folders) {
    const about = await fetch(new URL("desk.json", folder), { credentials: "omit", signal: AbortSignal.timeout(10_000) }).then((response) => (response.ok ? response.json() : null)).catch(() => null);
    if (about) return checkDesk(about, folder, known);
  }
  throw new Error("There is no swap desk at that address, or its host does not let other sites read its files.");
}

/**
 * Get the loaded network ready for one message: on which doors the door knocker is to knock,
 * and whom the go-between may ask. For the four desks of Saltmere this gives the published
 * network, word for word (tests/doors.test.mjs).
 *
 * @param {object} engine the runtime's engine with this site's network in it
 * @param {object} desks every desk, by key
 * @param {object[]} round the desks to ask for their lists now
 */
export function setDoors({ top: { network }, runtimeAllowedPeers }, desks, round) {
  const all = Object.values(desks);
  const landlords = all.filter((desk) => desk.takesRings || desk.added);
  const [knocker, between] = ["door_knocker", "go_between"].map((name) => network.getAgentSpec(name));
  const own = ({ tools }) => tools.filter((tool) => tool.startsWith("website_"));
  for (const desk of all.filter(({ added }) => added)) {
    network.linkLabels[agentAt(desk)] = desk.name;
    runtimeAllowedPeers.add(new URL(desk.url).origin);
  }
  knocker.tools = [...round.map(agentAt), ...own(knocker)];
  knocker.allow.from_downstream.sly_data = all.map(({ key }) => `swap_list_${key}`);
  const call = round.length === 1 ? "Call this partner tool" : `Call these ${countWord(round.length)} partner tools in one go, each`;
  knocker.instructions = knocker.instructions.replace(/^1\. Call .+ with exactly this request: (.+)\n.+$/m, (_, request) => `1. ${call} with exactly this request: ${request}\n   ${round.map(({ tool }) => tool).join(", ")}`);
  between.tools = [...landlords.map(agentAt), ...own(between)];
  between.instructions = between.instructions.replace(/^Partner tools: .+$/m, () => `Partner tools: ${landlords.map(({ tool, name }) => `${tool} is ${name}`).join(", ")}.`);
}
