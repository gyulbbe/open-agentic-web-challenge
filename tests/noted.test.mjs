// What the assistant says after it has written on the visitor's card. Somebody who answers the
// page's questions one by one should hear at once when an answer was misunderstood.

import { test } from "node:test";
import assert from "node:assert/strict";
import { FIELDS } from "../src/lib/swap-card.js";
import { noted } from "../src/site/js/noted.js";
import { actionsFor } from "../src/site/site-actions.js";
import { areas, ask, open, read, tell, use } from "./support/town.mjs";

test("a short answer comes back in the page's words", async () => {
  const notebook = open();
  for (const [says, heard] of [
    ["One bedroom", "Noted. Your home: 1 bedroom."],
    ["third floor, no lift", "Noted. Your home: 3 flights of stairs, no lift."],
    ["Ropewalks", "Noted. Your home: Ropewalks."],
    ["£444", "Noted. Your home: £444 a month."],
    ["two would be great", "Noted. Your next home: 2 bedrooms."],
    ["one flight at most", "Noted. Your next home: 1 flight of stairs at most."],
    ["Millrace or Canalside", "Noted. Your next home: Millrace or Canalside."],
    ["We'd take Harbour too.", "Noted. Your next home: Millrace or Canalside or Harbour."],
    ["We have a cat and can move from February to April.", "Noted. The move: with a pet, from 1 February 2027, until 30 April 2027."],
  ]) {
    const { text } = await ask(notebook, says);
    assert.ok(text.startsWith(`${heard} `), `${says}: ${text}`);
  }
});

test("a whole story is counted, not repeated", async () => {
  const { say } = await tell(open(), "I live in a one bedroom flat in Harbour, four flights up, no lift, £428 a month. We need two bedrooms with no stairs in Canalside, up to £560.");
  assert.match(say, /^Saved \d+ facts from your own words\. Your card is ready\./);
});

test("there are words for every fact that the assistant may file, whatever its value", () => {
  const { properties } = actionsFor(open(), read("site/data/swap-law.json")).find(({ name }) => name === "save_card").inputSchema;
  const values = { yesno: [true, false], outdoor: ["none", "balcony", "garden"], area: ["harbour"], areas: [[], ["harbour"]], date: ["2027-03-01"], count: [0, 1, 2, 9] };
  for (const field of Object.keys(properties).filter((name) => FIELDS[name])) {
    for (const value of values[FIELDS[field].kind]) {
      const notebook = open();
      const [group, name = group] = FIELDS[field].at;
      if (name === group) notebook.card[group] = value; else notebook.card[group][name] = value;
      const said = noted([{ field }], notebook.card, areas);
      assert.match(said, /^(?:Your home|Your next home|The move): [^.]+\.$/, `${field} ${value}: ${said}`);
      assert.doesNotMatch(said, /undefined|null|not stated/, `${field} ${value}: ${said}`);
    }
  }
});

test("the assistant names what is answering", async () => {
  const notebook = open();
  assert.match((await use(notebook, "explain_page", { about: "ai" })).say, /^The demo voice answers you now\. You choose that under AI model settings\. The demo voice is a script, no AI\./);
  notebook.model = "qwen3-vl:4b";
  assert.match((await use(notebook, "explain_page", { about: "ai" })).say, /^Your own model answers you now: qwen3-vl:4b\. /);
});
