// "Show me two bedrooms in Canalside": somebody looks through the homes on the lists. That is no
// wish for their card, a card that does not say something is no "no", and a home that fits is not free.

import { test } from "node:test";
import assert from "node:assert/strict";
import { fitting } from "../src/lib/find-homes.js";
import { checkMove } from "../src/lib/ring-finder.js";
import { homesLike } from "../src/site/js/homes-like.js";
import { ask, open, upTo } from "./support/town.mjs";

const lists = async (moment = "ring") => {
  const notebook = await upTo[moment]();
  const { id } = notebook.card;
  return { cards: () => notebook.cards().slice(1), areas: notebook.areas, desks: Object.values(notebook.desks), suiting: () => notebook.finder.suiting(id), nearest: () => notebook.finder.nearest(id), reach: notebook.rings.map(({ moves }) => moves.find(({ from }) => from === id).to) };
};
const home = (id, facts) => ({ id, home: { beds: null, stairs: null, lift: null, area: null, rent: null, pets: null, outdoor: null, ...facts } });

test("a card that does not say something may still fit", () => {
  const cards = [home("AA-01", { beds: 2, rent: 450, pets: true }), home("AA-02", { beds: 2, rent: null, pets: true }), home("AA-03", { beds: 2, rent: 600, pets: true }), home("AA-04", { beds: 2, rent: 440, pets: false })];
  const { found, unsure, open } = fitting(cards, { beds: 2, rent_max: 500, pets: true });
  assert.deepEqual([found, unsure].map((all) => all.map(({ id }) => id)), [["AA-01"], ["AA-02"]]);
  assert.equal(open, "1 more card may fit, but does not say what the rent is: AA-02.");
});

test("no steps may be a lift, and a ground floor is none", () => {
  const cards = [home("AA-01", { stairs: 0, lift: true }), home("AA-02", { stairs: 0, lift: false }), home("AA-03", { stairs: 2, lift: false })];
  for (const [wish, its] of [["no_steps", ["AA-01", "AA-02"]], ["ground", ["AA-02"]], ["lift", ["AA-01"]]]) assert.deepEqual(fitting(cards, { [wish]: true }).found.map(({ id }) => id), its, wish);
});

test("whoever wants to see homes gets them from the lists", async () => {
  const them = await lists();
  for (const [text, answer] of [
    ["no thanks, just show me 2 beds in Canalside", /^6 homes on the lists fit that\. These are the 5 cheapest:\n- \*\*HR-34\*\*: 2 bedrooms, Canalside, .*\n\nA ring could bring you to CQ-05 now\. A home here is only free when its household gets another one/s],
    ["which flats have a lift", /^39 homes on the lists fit that\./], ["is there anything on the ground floor?", /^42 homes/], ["do you have something with a balcony?", /^47 homes/],
    ["show me homes with at least 3 bedrooms", /^37 homes/], ["Are there any two bedroom flats in Canalside?", /^6 homes/], ["show me all homes in Canalside with a lift under 500", /^3 homes on the lists fit that, the cheapest first:/],
    ["What is the cheapest?", /^The cheapest home on the lists is \*\*HR-07\*\*: 1 bedroom, Northgate, lift to the door, £404 a month/], ["which one is the biggest?", /^The biggest home on the lists is \*\*MC-31\*\*: 4 bedrooms/],
    ["What is the most expensive one on there? Just nosy", /^The dearest home on the lists is \*\*MC-39\*\*.*£639/], ["show me the cheapest two bed", /^The cheapest home of the 55 that fit is \*\*SB-23\*\*/],
    ["show me the homes of Millrace Housing Co-op", /^40 homes/], ["which homes would suit me?", /^2 homes on the lists suit you/], ["show me studios", /^No home on the lists fits that\./],
    ["anything cheaper than 400?", /^No home on the lists fits that\. \d+ cards may fit, but do not say what the rent is/],
  ]) assert.match(homesLike(text, them), answer, text);
});

test("a wish, a ring, or one home that both sides know is something else", async () => {
  const them = await lists();
  for (const text of [
    "I want 2 beds in Canalside", "2 bedrooms, Canalside", "find me a 2 bed with a garden", "Is there a lift in the new flat?", "does CQ-05 have a garden?", "Is there a ring with a 3 bed?", "What if I took one in Northgate?", "do we need 3 bedrooms?",
    "Actually ground floor only please, my knees are bad", "Only homes with a lift please", "what about a 3 bed in Northgate?", "How many people want a flat in Canalside?", "what homes does Walter want", "is there a school near the homes in Canalside", "which one would I get?",
  ]) assert.equal(homesLike(text, them), "", text);
});

test("whoever asks for the closest homes sees what speaks against each of them", async () => {
  const them = await lists();
  for (const text of ["no thanks, just show me what's closest to what I want", "what's the closest match?", "which ones nearly fit?", "is that the closest match you have"]) {
    const says = homesLike(text, them);
    assert.match(says, /^2 homes on the lists have all that your card asks for, and \d+ homes miss only one thing\. The closest:\n- \*\*CQ-05\*\*/, text);
    assert.match(says, /\n- \*\*SB-26\*\*: 2 bedrooms, Northgate, .*\. Against it: the area\n/, text);
    assert.match(says, /\n\nA ring could bring you to CQ-05 now\. A home here is only free when its household gets another one/, text);
  }
  for (const text of ["what is the nearest school?", "what's the closest ring?", "which is the best ring", "close to the shops", "which home is closest to the harbour?", "almost right, but I need a garden", "it's nearly perfect", "what's the best one?"]) {
    assert.doesNotMatch(homesLike(text, them), /The closest:/, text);
  }
  assert.match(homesLike("what's the best one?", await lists("lists")), /^1 home on the lists has all that your card asks for/, "as long as there is no ring, the best one is a home");
  const notebook = await upTo.lists();
  for (const { card, against } of notebook.finder.nearest(notebook.card.id)) {
    const wrong = checkMove(notebook.card, card, notebook.finder.rules[card.desk]).filter(({ ok }) => !ok).map(({ topic }) => topic);
    assert.deepEqual(wrong, against && against !== "dates" ? [against] : [], card.id);
  }
  assert.match((await ask(await upTo.card(), "what's the closest match?")).text, /^I have no list yet, so I cannot show you any homes\./);
});

test("looking through the lists leaves the card as it is, and the offer stands", async () => {
  const notebook = await upTo.lists();
  const before = JSON.stringify(notebook.card);
  const { tools, text } = await ask(notebook, "no thanks, just show me 2 beds in Canalside");
  assert.deepEqual(tools, ["website_read_table"]);
  assert.match(text, /^6 homes on the lists fit that\..*Your card stays as it is\.\n\n6 handwritten notes could open a ring for you\. Shall I read them\?$/s);
  assert.equal(JSON.stringify(notebook.card), before);
});

test("before a list has come in there is nothing to look through, and a finished card stays as it is", async () => {
  const notebook = await upTo.card();
  const before = JSON.stringify(notebook.card);
  const { tools, text } = await ask(notebook, "Show me two-bedroom flats in Canalside under £500");
  assert.deepEqual(tools, ["website_read_table"]);
  assert.match(text, /^I have no list yet, so I cannot show you any homes\. Your card stays as it is\.\s+Your card is ready\./);
  assert.equal(JSON.stringify(notebook.card), before);
});

test("on an empty card the same words are wishes", async () => {
  const { tools, text } = await ask(await open(), "Show me two-bedroom flats in Canalside under £500");
  assert.deepEqual(tools, ["website_save_card"]);
  assert.match(text, /^Saved 4 facts from your own words\./);
});
