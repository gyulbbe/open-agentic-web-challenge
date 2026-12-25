// The demo voice's scripts for this site's four agents, and the desk's. Each one follows
// the instructions in network.hocon with real tool calls. No model is behind it, and the
// page says so.

import { plainWarnings } from "../lib/quotes.js";
import { deskRole } from "../lib/assistant/desk-role.js";
import { languageOf } from "../lib/language.js";
import { plainAnswer } from "../lib/yes-no.js";
import { aboutTopic } from "./about.js";
import { lawTopic } from "./law.js";
import { asArguments, asWholeNote, readPlainly } from "./plain-reader.js";

const role = (opening, answer) => ({ knows: (instructions) => instructions.trimStart().startsWith(opening), answer });
const CODE = /\b[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}\b/;
const COUNTRIES = /\b(england|wales|scotland|northern ireland|sweden|netherlands|austria|vienna|germany|berlin|denmark|france|norway|oslo|ireland|dublin|italy|florence|south korea|korea|london|uk|spain|portugal|poland|japan|canada|usa|australia|switzerland)\b/i;

/** The plain text of another agent's answer. */
function said({ data, text }) {
  if (typeof data === "string") return data;
  return data?.text || (data && typeof data === "object" ? data.message || "" : text);
}

const refused = (one) => /^(The user declined|The visitor declined|Skipped|Error from)|visitor declined/i.test(said(one));
const failure = ({ data, status, text }) => (status === "cancelled" ? "All right, nothing was sent." : data?.ok === false ? data.say || data.reason : /^Error from/.test(text) ? text.replace(/^Error from tool '[^']*':\s*/, "") : "");

const NOT_ENGLISH = "I am the demo voice, a script, and I read simple English only. A real model reads any language: open AI model settings to use one.\n\n";
const NOT_KNOWN = "I am the demo voice, a script, and I have no answer to that. A real model may have one: open AI model settings to use it.\n\n";

const frontDoor = role("You are the assistant of Round the Houses.", ({ request, note, results, earlier }) => {
  const last = results.at(-1);
  if (last) {
    const wrong = failure(last);
    if (wrong) return { text: wrong };
    const { data, tool } = last;
    if (/_(?:save_card|what_if|look_up_rights|explain_page)$/.test(tool)) return { text: last.data.say };
    if (tool === "website_read_table") {
      if (data.say) return { text: data.say };
      const homes = data.homes.map((one) => `- **${one.home}**${one.landlord ? ` (${one.landlord})` : ""}: ${one.is}${one.wants ? `. Looking for: ${one.wants}` : ""}`);
      const sorry = languageOf(request) === "en" ? NOT_KNOWN : NOT_ENGLISH;
      return { text: homes.length ? homes.join("\n") : `${sorry}${data.answer.split("Then end with this: ")[1]}` };
    }
    return { text: said(last) };
  }
  const code = CODE.exec(request)?.[0];
  if (code) return { calls: [["go_between", { request: `Put ring ${code} to everyone.` }]] };
  if (/\bhand\b.*\b(in|over)\b/i.test(request)) return { calls: [["go_between", { request: "Hand the ring in." }]] };
  const question = /^(?:(?:please|can you|could you),? )*ask (.+?)(: *|,? (?:whether|if) )(.+)$/is.exec(request);
  if (question) return { calls: [["go_between", { request: `${question[1].trim()}: ${question[2].startsWith(":") ? "" : "Please tell us whether "}${question[3].trim()}` }]] };
  // A plain yes agrees to the step that the page has just offered.
  const step = plainAnswer(request) === "yes" && /to the last question: call (\w+)\.?(?: with this request: (.+?))? Then /.exec(note);
  if (step) return { calls: [[step[1], step[2] ? { request: step[2] } : {}]] };
  const facts = readPlainly(request, String(earlier.at(-1)?.content || ""));
  // Three facts or more: the visitor describes a home, whatever other words are in there.
  if (facts.length > 2) return { calls: [["website_save_card", asArguments(facts)]] };
  if (/knock|look for a ring|find (me )?(a |my )?ring|search/i.test(request)) return { calls: [["door_knocker", { request: "Fetch the lists and look for rings." }]] };
  if (/\bread\b.*\b(note|card|advert)|handwritten|adverts/i.test(request)) return { calls: [["card_reader", { request: "Read the notes." }]] };
  if (/what if|gave a little|small change/i.test(request)) return { calls: [["website_what_if", {}]] };
  const country = COUNTRIES.exec(request)?.[0];
  const law = lawTopic(request);
  if (law || country) return { calls: [["website_look_up_rights", { country: country || "England", about: law || "ring" }]] };
  const homes = [...request.matchAll(/\b[A-Z]{1,4}-\d{1,3}\b/g)].map((one) => one[0]);
  if (facts.length > (homes.length || /\?\s*$/.test(request) ? 1 : 0)) return { calls: [["website_save_card", asArguments(facts)]] };
  const topic = homes.length ? "" : aboutTopic(request);
  if (topic) return { calls: [["website_explain_page", { about: topic }]] };
  return { calls: [["website_read_table", homes.length ? { homes: homes.slice(0, 4) } : {}]] };
});

const doorKnocker = role("You fetch swap lists", ({ tools, results }) => {
  const partners = tools.filter((name) => !name.startsWith("website_"));
  if (!results.length) return { calls: partners.map((name) => [name, { request: "Please share your swap list." }]) };
  const last = results.at(-1);
  if (last.tool !== "website_find_rings") return results.every(refused) ? { text: "All right, I knocked on no door. Nothing left this page." } : { calls: [["website_find_rings", {}]] };
  return { text: failure(last) || last.data.say };
});

const cardReader = (answers) => role("You read notes that strangers pinned", ({ results }) => {
  const last = results.at(-1);
  if (!last) return { calls: [["website_take_note", {}]] };
  const { note } = last.data || {};
  if (!note) return { text: failure(last) || last.data.say };
  const known = answers[note.card];
  const facts = known ? known.facts.map(([field, value, quote]) => ({ field, value, quote })) : readPlainly(note.text).filter((fact) => fact.field !== "home_number");
  const warnings = known ? known.warnings || [] : plainWarnings(note.text).map(({ kind, quote }) => [kind, quote]);
  return { calls: [["website_file_note", { card: note.card, ...asWholeNote(facts), ...Object.fromEntries(warnings.map(([kind, words]) => [kind, { words, value: "yes" }])) }]] };
});

/** The landlord that a request names, or the one whose home it names. "St Brigid's" is Saint Brigid's. */
function landlordIn(request, desks) {
  const first = (text) => text.trim().toLowerCase().split(/[^\p{L}\p{N}]/u)[0].replace(/^st$/, "saint");
  const prefix = /\b([A-Z]{1,4})-\d{1,3}\b/.exec(request)?.[1];
  const all = Object.values(desks);
  return all.find((desk) => first(desk.name) === first(request.split(":")[0])) || all.find((desk) => desk.prefix === prefix);
}

const goBetween = (desks) => role("You do one job per request.", ({ request, results, tools }) => {
  const last = results.at(-1);
  if (!last) {
    const code = CODE.exec(request)?.[0];
    if (code) return { calls: [["website_propose_ring", { ring: code }]] };
    if (/^hand/i.test(request)) return { calls: [["website_ready_papers", {}]] };
    const desk = landlordIn(request, desks);
    return tools.includes(desk?.tool) ? { calls: [[desk.tool, { request: request.slice(request.indexOf(":") + 1).trim() }]] } : { text: "Which landlord should I ask, and what exactly?" };
  }
  const wrong = failure(last);
  if (wrong) return { text: wrong };
  const { data, tool } = last;
  if (tool === "website_ready_papers") return { calls: [[data.tool, { request: data.request }]] };
  if (tool === "website_propose_ring" || tool === "website_use_answer") return { text: last.data.say };
  if (refused(last)) return { text: "All right, I asked nobody." };
  if (/^hand/i.test(request)) return { text: said(last) };
  return { calls: [["website_use_answer", {}]] };
});

/** All scripts. `answers` is the noticeboard's answer key, which stands in for reading. */
export const demoRoles = (answers, { desks, areas }) => [frontDoor, doorKnocker, cardReader(answers), goBetween(desks), deskRole(areas)];
