// "What if I could manage two flights?" only tries a wish out. The page says how many rings that
// would leave, writes nothing on the card, and says how to make it a wish.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readPlainly } from "../src/site/js/plain-reader.js";
import { outcome, supposed } from "../src/site/js/what-if.js";
import { areas, ask, upTo } from "./support/town.mjs";

/** Maya's card: 2 bedrooms, Canalside, Harbour or Ropewalks, no stairs without a lift, up to £560. */
const maya = (await upTo.card()).card;
const tried = (text) => supposed(text, maya, areas);

test("each supposition is one wish more on the card, in words of its own", () => {
  for (const [text, words] of [
    ["What if I could manage two flights?", "2 flights at most"], ["what if I took one more flight of stairs?", "one flight at most"], ["how about two flights?", "2 flights at most"], ["Would it help? What about a second floor?", undefined],
    ["what if we took Northgate too?", "Northgate as well"], ["what about Northgate?", "Northgate as well"], ["Northgate?", "Northgate as well"], ["What about Northgate or Millrace?", "Northgate and Millrace as well"],
    ["what if I only want Harbour?", "only Harbour"], ["how about Harbour only?", "only Harbour"], ["and only Harbour?", "only Harbour"], ["How about St Brigid's Hill instead?", "only St Brigid's Hill"], ["what about the Hill?", "St Brigid's Hill as well"],
    ["what if I pay up to 650?", "up to £650 a month"], ["say I went up to 600 a month?", "up to £600 a month"], ["what about £600?", "up to £600 a month"],
    ["what if I took a one bedroom?", "1 to 2 bedrooms"], ["what if I needed three bedrooms?", "3 bedrooms"], ["and if we moved in June?", "a move between 1 June 2027 and 30 June 2027"],
  ]) {
    if (words) assert.equal(tried(text)?.words.replace(/20\d\d/g, "2027"), words, text);
    else assert.equal(tried(text), null, text);
  }
});

test("whatever supposes nothing about a home is left to the other answers", () => {
  for (const text of ["What if I say no?", "what if the landlord refuses?", "What if we don't find anything?", "I could manage two flights", "two flights at most", "Northgate", "Harbour only please", "what about the rent?", "what about my cat?", "how about you?", "What if somebody lies?", "Two bedrooms?", "£600?", "What about the Duartes?"]) assert.equal(tried(text), null, text);
});

test("the sentence that the page suggests is heard as that very wish", () => {
  for (const text of ["What if I could manage two flights?", "what if we took Northgate too?", "what about Northgate?", "how about Harbour only?", "How about St Brigid's Hill instead?", "what if I pay up to 650?", "what about £600?", "what about a one-bedroom flat?", "and if we moved in June?", "if i said yes to one more flight of stairs than i put, would that open anything up"]) {
    const { card, sentence } = tried(text);
    const said = readPlainly(sentence).filter(({ field }) => /^(?:want|move)_/.test(field));
    assert.ok(said.length, `${text}: nobody hears a wish in “${sentence}”`);
    for (const { field, value } of said) {
      if (field === "want_areas") assert.ok([value].flat().every((one) => card.wants.areas.includes(one)), `${text}: ${sentence}`);
      if (field === "want_rent_max") assert.equal(Number(value), card.wants.rentMax, `${text}: ${sentence}`);
      if (field === "want_stairs_max") assert.equal(Number(value), card.wants.stairsMax, `${text}: ${sentence}`);
    }
  }
  // Somebody who manages two flights already would then climb three.
  const climbs = supposed("what if I took one more flight of stairs?", { ...maya, wants: { ...maya.wants, stairsMax: 2 } }, areas);
  assert.deepEqual([climbs.card.wants.stairsMax, climbs.sentence], [3, "I could manage 3 flights of stairs"]);
});

test("the outcome says what there would be, and what there is now", () => {
  const wish = { words: "2 flights at most", sentence: "I could manage two flights" };
  assert.match(outcome(wish, 9, 1), /^With 2 flights at most, 9 rings are possible instead of 1\. If that suits you, say it as a wish, such as “I could manage two flights”/);
  assert.match(outcome(wish, 1, 0), /^With 2 flights at most, 1 ring is possible\. Now there is none\./);
  assert.equal(outcome(wish, 1, 3), "With 2 flights at most, only 1 ring is possible instead of 3.");
  assert.equal(outcome(wish, 0, 1), "With 2 flights at most, no ring is left. Now there is one.");
  assert.equal(outcome(wish, 0, 3), "With 2 flights at most, no ring is left. Now there are 3.");
  assert.equal(outcome(wish, 2, 2), "With 2 flights at most, 2 rings are possible, the same as now.");
  assert.equal(outcome(wish, 0, 0), "With 2 flights at most, no ring is possible yet either.");
});

test("trying a wish out changes nothing, and saying it changes the card", async () => {
  const notebook = await upTo.ring();
  const before = JSON.stringify(notebook.card);
  const { text, tools } = await ask(notebook, "What if I could manage two flights?");
  assert.deepEqual(tools, ["website_what_if"]);
  const many = Number(/^With 2 flights at most, (\d+) rings are possible instead of 1\./.exec(text)?.[1]);
  assert.ok(many > 1, text);
  assert.equal(JSON.stringify(notebook.card), before, "nothing is filed");
  await ask(notebook, /such as “(.+?)”/.exec(text)[1]);
  assert.equal(notebook.card.wants.stairsMax, 2);
  assert.equal(notebook.finder.rings(notebook.card.id).length, many, "as many rings as the page said");
});

test("a wish that would leave no ring comes with the ones that would open more", async () => {
  const { text } = await ask(await upTo.ring(), "how about Harbour only?");
  assert.match(text, /^CQ-05, the home that you would get, is in Canalside\. With only Harbour, no ring is left\. Now there is one\. Any one of these would open more:\n- /);
  assert.match((await ask(await upTo.lists(), "and only Harbour?")).text, /^With only Harbour, no ring is possible yet either\. Any one of these would open some:\n- /);
});

test("once the ring is handed in, a wish only counts for a new search", async () => {
  const { text } = await ask(await upTo.handed(), "what about Northgate?");
  assert.match(text, /^Your ring is at Harbour Row Homes, so this only counts for a new search\. With Northgate as well, \d+ rings are possible instead of \d+\./);
});

test("“Can we have a garden?” is filed on the card, and only tried out once a ring is on the table", async () => {
  const early = await upTo.card();
  assert.match((await ask(early, "Can we have a garden?")).text, /^Noted\. Your next home: a balcony or a garden\./);
  assert.equal(early.card.wants.outdoor, true);
  // One more area leaves the others as they are.
  await ask(early, "Could we live in Northgate?");
  assert.deepEqual(early.card.wants.areas, ["canalside", "harbour", "ropewalks", "northgate"]);
  await ask(early, "Could we live in Millrace instead?");
  assert.deepEqual(early.card.wants.areas, ["millrace"]);
  const later = await upTo.ring();
  const before = JSON.stringify(later.card);
  const { text, tools } = await ask(later, "Lovely, can we get a garden?");
  assert.deepEqual(tools, ["website_what_if"]);
  assert.match(text, /^CQ-05, the home that you would get, has a balcony\. With a balcony or a garden, 1 ring is possible, the same as now\./);
  assert.equal(JSON.stringify(later.card), before, "nothing is filed");
  // What opens more rings needs no word about the one on the table.
  assert.match((await ask(later, "could we live in Northgate?")).text, /^With Northgate as well, \d+ rings are possible instead of 1\./);
  assert.match((await ask(later, "can we get three bedrooms?")).text, /^CQ-05, the home that you would get, has 2 bedrooms\. With 3 bedrooms, no ring is left\./);
  assert.match((await ask(later, "can we go up to £600?")).text, /^CQ-05, the home that you would get, costs £498 a month\. /);
});
