// What a swap desk's agent says in the demo voice. It follows the same instructions a model
// gets: one tool per request, and only what the tool returned.

import { dayWords } from "../dates.js";

const FLIGHTS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };

/** Read the facts about a home out of a question such as "Would SB-19 take …? (HR-12: …)". */
function factsIn(text) {
  const facts = {};
  const beds = /(\d)[ -]?bed/i.exec(text);
  const stairs = /(\d+|one|two|three|four|five|six)(?: more)? flights?/i.exec(text);
  const rent = /£\s?(\d{2,4})/.exec(text);
  if (beds) facts.beds = Number(beds[1]);
  if (stairs) facts.stairs = FLIGHTS[stairs[1].toLowerCase()] ?? Number(stairs[1]);
  if (/no steps|step-free|ground floor/i.test(text)) facts.stairs = 0;
  if (/no lift|without a lift/i.test(text)) facts.lift = false;
  else if (/\blift\b/i.test(text)) { facts.lift = true; facts.stairs ??= 0; }
  if (rent) facts.rent = Number(rent[1]);
  if (/no pets|pets (are )?not/i.test(text)) facts.pets = false;
  else if (/pets? (is |are )?allowed|pets ok/i.test(text)) facts.pets = true;
  if (/garden/i.test(text)) facts.outdoor = "garden";
  else if (/balcony/i.test(text)) facts.outdoor = "balcony";
  const area = /\b(harbour|ropewalks|canalside|millrace|northgate|st brigid's hill|hill)\b/i.exec(text);
  if (area) facts.area = /hill/i.test(area[1]) ? "St Brigid's Hill" : area[1][0].toUpperCase() + area[1].slice(1).toLowerCase();
  return facts;
}

/** Put one tool's answer into a sentence or two. */
function report({ tool, data, text }) {
  if (!data || typeof data !== "object") return `That did not work here: ${text}`;
  if (data.ok === false) return data.reason;
  if (tool === "website_read_swap_list") return `We have ${data.homes} on our list, last updated on ${dayWords(data.updated)}. The list went to your page.`;
  if (tool === "website_ask_household") return `${data.home} says: "${data.says}"`;
  if (tool === "website_hand_in_ring") return `We have your ring. Reference ${data.reference}. ${/^\d/.test(data.answer_by) ? `We answer by ${dayWords(data.answer_by)}.` : data.answer_by}`;
  if (tool === "website_read_house_rules") return `${data.rules.map((rule) => `- ${rule}`).join("\n")}\n\n${typeof data.answer_within_days === "number" ? `We answer a swap within ${data.answer_within_days} days.` : data.answer_within_days}${data.contact.phone ? ` You can reach us on ${data.contact.phone}.` : ""}`;
  if (!data.found) return "Nothing on our list fits that. Try fewer wishes.";
  return `${data.found === 1 ? "One home fits" : `${data.found} homes fit`}:\n${data.homes.slice(0, 5).map((one) => `- **${one.home}**: ${one.is}`).join("\n")}${data.found > 5 ? "\n\nThe page shows them all." : ""}`;
}

export const deskRole = {
  knows: (instructions) => /^\s*You are the swap desk of /m.test(instructions),
  answer({ request, results }) {
    const last = results.at(-1);
    if (last) return { text: report(last) };
    const code = /\b[2-9A-Z]{4}-[2-9A-Z]{4}\b/.exec(request)?.[0];
    if (code && /ring|hand|take in/i.test(request)) return { calls: [["website_hand_in_ring", { code }]] };
    const home = /\b[A-Z]{1,4}-\d{1,3}\b/.exec(request)?.[0];
    if (home && /would|could|can |take|accept|manage|mind/i.test(request)) return { calls: [["website_ask_household", { home, ...factsIn(request.replace(home, "")) }]] };
    if (/swap list|knock|whole list|your list/i.test(request)) return { calls: [["website_read_swap_list", {}]] };
    if (/rule|money|pay|cash|how long|wait|phone|contact|reach|allowed to/i.test(request)) return { calls: [["website_read_house_rules", {}]] };
    const facts = factsIn(request);
    const wishes = {};
    if (facts.beds) wishes.beds = facts.beds;
    if (facts.stairs === 0) wishes.no_steps = true;
    if (facts.area) wishes.area = facts.area;
    if (facts.rent) wishes.rent_max = facts.rent;
    if (/\bpets?\b|\bdog|\bcat\b/i.test(request)) wishes.pets = true;
    if (facts.outdoor) wishes.outside = true;
    if (Object.keys(wishes).length || /home|house|flat/i.test(request)) return { calls: [["website_find_homes", wishes]] };
    return { text: "I can look for homes on our list, read you our rules, or check whether one of our households would take a certain home. What would you like?" };
  },
};
