// 823 messages in English for practice, 667 of them whole stories and the others short answers
// and remarks. Other agents wrote the first 386, each with its key, and the reader for English
// was improved with them. We wrote the next 277 ourselves, and their keys are what the reader
// found, checked by eye. The last 160 were blind tests once, before we read them. So this test
// shows that nothing gets lost, and not how well it reads what it has never seen: that stands in
// docs/MODELS.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FIELDS, readField } from "../src/lib/swap-card.js";
import { readPlainly } from "../src/site/js/plain-reader.js";
import { areas, open } from "./support/town.mjs";

const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));
const PRACTICE = [...read("support/practice.json"), ...[2, 3, 4, 5].flatMap((round) => read(`../docs/evidence/unseen/round-${round}-english.json`).people)];
/** What the card says before an answer, up to the line that the page asks for. */
const EARLIER = { home_beds: 2, home_stairs: 1, home_area: "northgate", home_rent: 500, want_beds_min: 2, want_stairs_max: 2, want_areas: "harbour", want_rent_max: 600 };
const READY = "Your card is ready. Shall I knock on the four doors and ask for their lists?";
const slugs = Object.keys(areas);

/** A value of the card in words. "millrace harbour" and all six areas are the same wish in any order. */
function words(field, value) {
  if (value === null || value === undefined) return "";
  if (field !== "want_areas") return String(value);
  const names = [value].flat().join(" ").split(/[\s,]+/).filter(Boolean);
  return names.length && names.length < slugs.length && names[0] !== "any" ? names.sort().join(" ") : "any";
}

/** What the key expects of the areas: some names, or "+hill" and "-hill" for one more and one less. */
function wanted(field, value, before) {
  if (field !== "want_areas" || !/^[+-]/.test(value)) return words(field, value);
  const names = new Set(before);
  for (const change of value.split(" ")) names[change[0] === "+" ? "add" : "delete"](change.slice(1));
  return words(field, [...names]);
}

/** Read one message the way the demo voice does, and compare the card with the key. */
function slipsIn({ asked, says, facts }) {
  const notebook = open();
  for (const [field, value] of asked === undefined ? [] : Object.entries(EARLIER)) {
    if (field === asked) break;
    notebook.setField(field, String(value));
  }
  const before = structuredClone(notebook.card);
  notebook.hear(says);
  const { kept } = notebook.saveCard(readPlainly(says, asked === undefined ? "" : asked ? FIELDS[asked].ask : READY).map(({ field, value, quote }) => ({ field, value, quote })));
  const slips = [];
  for (const [field, value] of Object.entries(facts)) {
    const [has, right] = [words(field, readField(notebook.card, field)), wanted(field, value, readField(before, field) ?? [])];
    if (has !== right) slips.push({ field, wrong: has !== "" && has !== words(field, readField(before, field)), text: `${field} is ${has || "open"}, not ${right}: ${says}` });
  }
  for (const { field, quote } of kept) if (!(field in facts) && !["want_beds_max", "rooms_needed", "home_number"].includes(field)) slips.push({ field, extra: true, text: `nobody said ${field}, “${quote}”: ${says}` });
  return slips;
}

test(`${PRACTICE.length} practice messages in English`, () => {
  const all = PRACTICE.reduce((sum, { facts }) => sum + Object.keys(facts).length, 0);
  const slips = PRACTICE.flatMap(slipsIn);
  assert.deepEqual(slips.filter(({ wrong }) => wrong).map(({ text }) => text), [], "a wrong fact is worse than a missing one");
  assert.ok(slips.length <= all * 0.005, `${slips.length} slips in ${all} facts:\n${slips.map(({ text }) => text).join("\n")}`);
});
