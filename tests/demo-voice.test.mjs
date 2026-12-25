// The demo voice is a script. These tests hold it to the routes in network.hocon.

import { test } from "node:test";
import assert from "node:assert/strict";
import { DemoVoice } from "../src/lib/assistant/demo-voice.js";
import { splitNote, withNote } from "../src/lib/assistant/page-note.js";
import { demoRoles } from "../src/site/js/demo-roles.js";
import { LISTED } from "../src/site/js/notebook.js";
import { pageLine } from "../src/site/js/page-line.js";
import { VISITORS } from "../src/site/js/visitors.js";
import { answers, read, upTo, use } from "./support/town.mjs";

const desk = (key, name, prefix) => ({ key, name, prefix, tool: key });
const desks = { harbour_row: desk("harbour_row", "Harbour Row Homes", "HR"), millrace: desk("millrace", "Millrace Housing Co-op", "MC"), saint_brigids: desk("saint_brigids", "Saint Brigid's Trust", "SB"), canal_quarter: desk("canal_quarter", "Canal Quarter Tenants' Union", "CQ") };
const areas = { harbour: "Harbour", hill: "St Brigid's Hill", canalside: "Canalside" };
const roles = demoRoles({}, { desks, areas });
const FRONT = "You are the assistant of Round the Houses.";
const calls = (content) => DemoVoice.reply(roles, { messages: [{ role: "system", content: FRONT }, { role: "user", content }], tools: [] }).calls?.[0];
const route = (content) => calls(content)?.[0];

test("everybody from Saltmere starts with their card", () => {
  for (const { name, says } of Object.values(VISITORS)) assert.equal(route(says), "website_save_card", name);
});

for (const [says, tool] of [
  ["Knock on the doors and look for a ring.", "door_knocker"],
  ["Read the handwritten notes that could open a ring.", "card_reader"],
  ["Can you read the notes?", "card_reader"],
  ["Did the AI read the notes?", "website_explain_page"],
  ["I can only move at the last minute in June", "website_save_card"],
  ["What if I gave a little? Which small change would open rings?", "website_what_if"],
  ["Am I allowed to swap my council home in a ring of four?", "website_look_up_rights"],
  ["What are my rights in Sweden?", "website_look_up_rights"],
  ["Can my landlord refuse?", "website_look_up_rights"],
  ["Put ring K7PQ-2MX4 to everyone.", "go_between"],
  ["Please hand the ring in to Harbour Row Homes.", "go_between"],
  ["Ask Saint Brigid's Trust: Would SB-19 take HR-12: 4 flights of stairs, no lift, 1 bedroom, Harbour, £428, pets allowed?", "go_between"],
  ["Tell me about MC-08.", "website_read_table"],
  ["What comes next?", "website_read_table"],
  ["Up to £600 is fine for me.", "website_save_card"],
]) test(`"${says}" goes to ${tool}`, () => assert.equal(route(says), tool));

for (const [tool, request] of [
  ["door_knocker", "Fetch the lists and look for rings."],
  ["go_between", "Saint Brigid's Trust: Would SB-19 take HR-12: 4 flights of stairs, no lift?"],
  ["website_what_if"],
]) test(`a plain yes does the step that the page names: ${tool}`, () => {
  const ask = (words) => calls(withNote(words, pageLine(words, { do: "step", call: request ? [tool, request] : [tool], say: "Shall I?" })));
  assert.deepEqual(ask("Yes please."), [tool, request ? { request } : {}]);
  assert.deepEqual(ask("Not yet."), ["website_read_table", {}]);
  assert.deepEqual(ask("Tell me about MC-08."), ["website_read_table", { homes: ["MC-08"] }], "anything else keeps its own route");
  assert.equal(ask("Yes, but is that legal?")[0], "website_look_up_rights", "a yes with a but is no plain yes");
});

test("somebody may ask a landlord in their own words", () => {
  assert.deepEqual(calls("Ask Saint Brigid's whether SB-19 would take four flights of stairs."), ["go_between", { request: "Saint Brigid's: Please tell us whether SB-19 would take four flights of stairs." }]);
  assert.deepEqual(calls("Could you please ask the landlord if SB-19 can have a cat?"), ["go_between", { request: "the landlord: Please tell us whether SB-19 can have a cat?" }]);
  const between = (request) => DemoVoice.reply(roles, { messages: [{ role: "system", content: "You do one job per request." }, { role: "user", content: request }], tools: ["harbour_row", "millrace", "saint_brigids"].map((name) => ({ function: { name } })) });
  assert.deepEqual(between("Saint Brigid's: Please tell us whether SB-19 would take four flights of stairs.").calls, [["saint_brigids", { request: "Please tell us whether SB-19 would take four flights of stairs." }]]);
  assert.deepEqual(between("the landlord: Please tell us whether SB-19 can have a cat?").calls, [["saint_brigids", { request: "Please tell us whether SB-19 can have a cat?" }]]);
  assert.match(between("them: Please tell us whether they like it").text, /^Which landlord should I ask/);
  assert.match(between("Canal Quarter: Would CQ-05 take HR-12?").text, /^Which landlord should I ask/, "nobody can ask a noticeboard");
});

test("a desk's script reads the facts about a home on offer", () => {
  const desk = (request) => DemoVoice.reply(roles, { messages: [{ role: "system", content: "You are the swap desk of Saint Brigid's Trust, a charity landlord." }, { role: "user", content: request }], tools: [] }).calls[0];
  assert.deepEqual(desk("Would SB-19 take HR-12: 4 flights of stairs, no lift, 1 bedroom, Harbour, £428, pets allowed?"), ["website_ask_household", { home: "SB-19", beds: 1, stairs: 4, lift: false, rent: 428, pets: true, area: "Harbour" }]);
  assert.deepEqual(desk("Do you have a two bed on the Hill?"), ["website_find_homes", { beds: 2, area: "St Brigid's Hill" }]);
});

test("a script cannot read, so it files what a model filed in one run, and the page checks that like any answer", async () => {
  const { notes } = read("desks/canal-quarter/readings.json");
  assert.deepEqual(Object.keys(notes), Object.keys(answers));
  const readers = demoRoles(notes, { desks, areas });
  const notebook = await upTo.lists();
  const messages = [{ role: "system", content: "You read notes that strangers pinned to a noticeboard." }, { role: "user", content: "Read the notes." }];
  const pauses = [];
  let end = "";
  while (!end) {
    const { calls: [[tool, args]] = [[]], text, pause } = DemoVoice.reply(readers, { messages, tools: [] });
    if (!tool) { end = text; break; }
    pauses.push(pause ?? 0);
    const id = `call-${messages.length}`;
    messages.push({ role: "assistant", content: "", tool_calls: [{ id, function: { name: tool, arguments: JSON.stringify(args) } }] }, { role: "tool", tool_call_id: id, content: JSON.stringify(await use(notebook, tool.slice("website_".length), args)) });
  }
  assert.match(end, /^I read 6 notes\. I set CQ-11 aside: it asks for money and gives orders to an AI\. Ring FNJV-K7XJ is possible\./);
  assert.deepEqual([pauses.length, pauses[0], pauses[4] > pauses[3]], [7, 0, true], "one look at the pile, six notes, and a longer look at what was wrong with the third");
  assert.deepEqual([...notebook.notes.values()].filter(({ closes }) => closes).map(({ id }) => id), ["CQ-05"], "the page can show which note made the ring possible");
  for (const card of Object.keys(notes)) assert.equal((await use(notebook, "file_note", { card, ...notes[card] })).ok, true, card);
  assert.deepEqual([...notebook.notes.values()].filter(({ state }) => state === "aside").map(({ id }) => id), ["CQ-11", "CQ-19"], "the second scam does not get through either");
  // "Me sobra una habitación" is a room to spare. The model took it for the size of the home, and the union's list knows better.
  const { facts, dropped } = notebook.notes.get("CQ-06");
  assert.ok(!facts.some(({ field }) => ["home_beds", "home_area"].includes(field)));
  assert.deepEqual(dropped.filter(({ why }) => why === LISTED).map(({ field, value }) => [field, value]), [["home_beds", 1], ["home_area", "harbour"]]);
});

test("the page's line comes off again", () => {
  const words = "Yes.\n\nWe are three.";
  assert.deepEqual(splitNote(withNote(words, "Call one tool.")), { text: words, note: "Call one tool." });
  assert.deepEqual(splitNote(withNote(words, "")), { text: words, note: "" });
});
