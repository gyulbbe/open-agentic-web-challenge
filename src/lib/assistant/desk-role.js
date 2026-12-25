// What a swap desk's agent says in the demo voice. It follows the same instructions a model
// gets: one tool per request, and only what the tool returned.

import { dayWords } from "../dates.js";
import { count } from "../numbers.js";

const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const N = `(\\d+|${Object.keys(COUNT).join("|")})`;
const number = (text) => COUNT[text.toLowerCase()] ?? Number(text);

/** The area that a text names, among the ones this desk knows. "The Hill" is St Brigid's Hill. */
function areaIn(text, areas) {
  const said = (name) => new RegExp(`(?<!\\p{L})${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "iu").test(text);
  const names = Object.entries(areas).sort(([, a], [, b]) => b.length - a.length);
  return (names.find(([, label]) => said(label)) || names.find(([slug]) => said(slug.replaceAll("_", " "))))?.[1];
}

/** Read the facts about a home out of a question such as "Would SB-19 take …? (HR-12: …)". */
function factsIn(text, areas) {
  const facts = {};
  const beds = new RegExp(`\\b${N}[ -]?bed`, "i").exec(text);
  const stairs = new RegExp(`\\b${N}(?: more)? flights?`, "i").exec(text);
  const rent = /£\s?(\d{2,4})/.exec(text);
  if (beds) facts.beds = number(beds[1]);
  if (stairs) facts.stairs = number(stairs[1]);
  if (/\b(?:no|without) (?:any )?(?:steps|stairs)|step-free|ground floor/i.test(text)) facts.stairs = 0;
  if (/no lift|without a lift/i.test(text)) facts.lift = false;
  else if (/\blift\b/i.test(text)) { facts.lift = true; facts.stairs ??= 0; }
  if (rent) facts.rent = Number(rent[1]);
  if (/no pets|pets (are )?not/i.test(text)) facts.pets = false;
  else if (/pets? (is |are )?allowed|pets ok/i.test(text)) facts.pets = true;
  if (/garden/i.test(text)) facts.outdoor = "garden";
  else if (/balcony/i.test(text)) facts.outdoor = "balcony";
  const area = areaIn(text, areas);
  if (area) facts.area = area;
  return facts;
}

/** The homes that a search found, and the cards that leave it open. */
function foundWords({ found, homes, not_stated: open = "" }, wishes) {
  if (!found) return open || "Nothing on our list fits that. Try fewer wishes.";
  const lines = homes.slice(0, 5).map((one) => `- **${one.home}**: ${one.is}`).join("\n");
  const all = Object.keys(wishes).length ? `${found === 1 ? "One home fits" : `${found} homes fit`}` : `We have ${count(found, "home")} on our list`;
  return `${all}:\n${lines}${found > 5 ? "\n\nThe page shows them all." : ""}${open && `\n\n${open}`}`;
}

/** Put one tool's answer into a sentence or two. */
function report({ tool, args, data, text }) {
  if (!data || typeof data !== "object") return `That did not work here: ${text}`;
  // An action that did not come through, such as a window that the visitor left closed.
  if (/bridge closed/.test(data.error)) return "The window was closed before the end, so there is no receipt.";
  if (data.ok === false || data.error) return data.reason || data.error;
  if (tool === "website_read_swap_list") return `We have ${data.homes} on our list, last updated on ${dayWords(data.updated)}. The list went to your page.`;
  // Without an answer from the household, the words are the desk's own.
  if (tool === "website_ask_household") return data.answer === "no_answer" ? data.says : `${data.home} says: "${data.says}"`;
  if (tool === "website_hand_in_ring") return data.say;
  if (tool === "website_read_house_rules") return `${data.rules.map((rule) => `- ${rule}`).join("\n")}\n\n${typeof data.answer_within_days === "number" ? `We answer a swap within ${data.answer_within_days} days.` : data.answer_within_days}${data.contact.phone ? ` You can reach us on ${data.contact.phone}.` : ""}`;
  return foundWords(data, args);
}

/** The script of a desk's agent. `areas` are the desk's own: the short word and the printed name of each. */
export const deskRole = (areas) => ({
  knows: (instructions) => /^\s*You are the swap desk of /m.test(instructions),
  answer({ request, results }) {
    const last = results.at(-1);
    if (last) return { text: report(last) };
    const code = /\b[2-9A-Z]{4}-[2-9A-Z]{4}\b/.exec(request)?.[0];
    if (code && /ring|hand|take in/i.test(request)) return { calls: [["website_hand_in_ring", { code }]] };
    const home = /\b[A-Z]{1,4}-\d{1,3}\b/.exec(request)?.[0];
    if (home && /would|could|can |take|accept|manage|mind/i.test(request)) return { calls: [["website_ask_household", { home, ...factsIn(request.replace(home, ""), areas) }]] };
    if (/swap list|knock|whole list|your list/i.test(request)) return { calls: [["website_read_swap_list", {}]] };
    if (/rule|money|pay|cash|how long|wait|phone|contact|reach|allowed to/i.test(request)) return { calls: [["website_read_house_rules", {}]] };
    const facts = factsIn(request, areas);
    const wishes = {};
    if (facts.beds) wishes.beds = facts.beds;
    if (facts.stairs === 0) wishes.no_steps = true;
    if (facts.area) wishes.area = facts.area;
    if (facts.rent) wishes.rent_max = facts.rent;
    if (/\bpets?\b|\bdog|\bcat\b/i.test(request)) wishes.pets = true;
    if (facts.outdoor) wishes[facts.outdoor] = true;
    else if (/\b(?:outside|outdoors?) space|sit outside/i.test(request)) wishes.outside = true;
    if (Object.keys(wishes).length || /home|house|flat/i.test(request)) return { calls: [["website_find_homes", wishes]] };
    return { text: "I can look for homes on our list, read you our rules, or check whether one of our households would take a certain home. What would you like?" };
  },
});
