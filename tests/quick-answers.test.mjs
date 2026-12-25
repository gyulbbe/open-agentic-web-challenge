// The ready-made answers under the chat. Whoever presses only those must get a card that
// can be used, and nobody may end up in front of a button that leads nowhere.

import { test } from "node:test";
import assert from "node:assert/strict";
import { quickAnswers } from "../src/site/js/quick-answers.js";
import { FIELDS, readField } from "../src/lib/swap-card.js";
import { areas, ask, knock, landlords, open, use } from "./support/town.mjs";

const printed = Object.values(areas);

/** Answer the page's question for one field, after everything that comes before it has been answered. */
async function answer(field, words) {
  const notebook = open();
  notebook.begin("own");
  for (let i = 0; i < 12; i += 1) {
    const next = await notebook.next();
    if (next.field === field) { const heard = await ask(notebook, words); return { notebook, heard, value: readField(notebook.card, field) }; }
    await ask(notebook, quickAnswers(next.field, printed)[0] ?? "£500");
  }
  return assert.fail(`the page never asks for ${field}`);
}

const MEANT = {
  home_beds: [0, 1, 2, 3], home_stairs: [0, 1, 2, 0], home_area: Object.keys(areas), want_beds_min: [1, 2, 3], want_stairs_max: [0, 1, 2, 9],
  want_areas: [[], ...Object.keys(areas).map((slug) => [slug])],
};

for (const [field, meant] of Object.entries(MEANT)) {
  test(`the ready-made answers to “${FIELDS[field].ask}”`, async () => {
    const all = quickAnswers(field, printed);
    assert.equal(all.length, meant.length);
    for (const [i, words] of all.entries()) {
      const { heard, value } = await answer(field, words);
      assert.deepEqual(heard.tools, ["website_save_card"], words);
      assert.deepEqual(value, meant[i], words);
    }
  });
}

test("a lift is a lift, and not only no stairs", async () => {
  assert.equal((await answer("home_stairs", "There is a lift")).notebook.card.home.lift, true);
  assert.equal((await answer("home_stairs", "No stairs")).notebook.card.home.lift, false);
});

test("a search with a question still open says what is missing, not that there is no ring", async () => {
  const { notebook } = await answer("want_areas", "I do not know");
  assert.equal((await notebook.next()).field, "want_areas");
  notebook.round = Object.values(notebook.desks);
  const lists = Object.fromEntries(Object.entries(landlords).map(([key, desk]) => [`swap_list_${key}`, desk.publicList()]));
  const { say } = await use(notebook, "find_rings", {}, { slyData: lists });
  assert.equal(say, `154 homes came in from 4 desks. ${(await notebook.next()).say}`);
  assert.match(say, /Which areas would you move to\?/);

  assert.match((await use(notebook, "what_if")).say, /^I can work that out when your card and the lists are here\. Which areas/);
  for (const words of ["Anywhere", "Up to £500"]) await ask(notebook, words);
  assert.notEqual((await notebook.next()).do, "card");
  knock(notebook);
  assert.match((await use(notebook, "what_if")).say, /ring/);
});
