// The page tells the assistant which language to answer in, so it has to know it.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { languageName, languageOf } from "../src/lib/language.js";
import { PEOPLE } from "../scripts/model-report-tasks.mjs";

const board = JSON.parse(await readFile(new URL("../src/desks/canal-quarter/cards.json", import.meta.url), "utf8"));

test("every note on the board shows its language", () => {
  for (const { id, lang, note } of board) assert.equal(languageOf(note), lang, id);
});

test("so does what visitors write", () => {
  assert.deepEqual(PEOPLE.map(([says]) => languageOf(says)), ["en", "en", "en", "en", "es", "pl"]);
  for (const [says, lang] of [
    ["Kannst du bitte bei den Vermietern nachfragen, ob es einen Ring gibt?", "de"], ["Sí, por favor.", "es"], ["Oui, vas-y, s'il vous plaît.", "fr"], ["Tak, poproszę. Nie mam nic przeciwko.", "pl"],
    ["네, 해 주세요.", "ko"], ["Дуже дякую, так.", "uk"], ["Да, пожалуйста.", "ru"], ["Да, моля.", "bg"], ["Yes, go ahead and ask them.", "en"], ["What's the flat MC-08 like?", "en"], ["2 bed Harbour, 4th floor, £430", "en"], ["Asun yksiössä neljännessä kerroksessa eikä hissiä ole, ja haluan pois.", "fi"], ["Naninirahan ako sa isang maliit na bahay.", "und"], ["Actually my rent is £431.", "en"],
  ]) assert.equal(languageOf(says), lang, says);
});

test("a short answer keeps the language that was spoken before", () => {
  for (const short of ["OK", "CQ-05?", "Ja", "👍"]) assert.equal(languageOf(short, "de"), "de", short);
  assert.equal(languageOf("OK"), "en");
  assert.equal(languageOf("Yes, please do it.", "de"), "en");
  assert.equal(languageName("de"), "German");
});
