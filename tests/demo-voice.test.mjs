// The demo voice is a script. These tests hold it to the routes in network.hocon.

import { test } from "node:test";
import assert from "node:assert/strict";
import { DemoVoice } from "../src/lib/assistant/demo-voice.js";
import { splitNote, withNote } from "../src/lib/assistant/page-note.js";
import { demoRoles } from "../src/site/js/demo-roles.js";
import { pageLine } from "../src/site/js/page-line.js";
import { VISITORS } from "../src/site/js/visitors.js";

const roles = demoRoles({});
const FRONT = "You are the assistant of Round the Houses.";
const calls = (content) => DemoVoice.reply(roles, { messages: [{ role: "system", content: FRONT }, { role: "user", content }], tools: [] }).calls?.[0];
const route = (content) => calls(content)?.[0];

test("everybody from Saltmere starts with their card", () => {
  for (const { name, says } of Object.values(VISITORS)) assert.equal(route(says), "website_save_card", name);
});

for (const [says, tool] of [
  ["Knock on the doors and look for a ring.", "door_knocker"],
  ["Read the handwritten notes that could open a ring.", "card_reader"],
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

test("the page's line comes off again", () => {
  const words = "Yes.\n\nWe are three.";
  assert.deepEqual(splitNote(withNote(words, "Call one tool.")), { text: words, note: "Call one tool." });
  assert.deepEqual(splitNote(withNote(words, "")), { text: words, note: "" });
});
