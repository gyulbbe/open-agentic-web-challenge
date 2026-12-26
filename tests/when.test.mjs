// Once the page has said that a card has no dates, "April", "in spring" and "as soon as possible"
// are whole answers. Anywhere else such a word says nothing of a move.

import { test } from "node:test";
import assert from "node:assert/strict";
import { anyDay, daysAsked, daysOfMove, moreDays, onlyWhen } from "../src/site/js/when.js";
import { ask, open, upTo, use } from "./support/town.mjs";

const NOW = "2026-12-27";
/** A card that is ready, and leaves the dates and the pets open. */
async function withoutDates() {
  const notebook = open();
  const { text } = await ask(notebook, "I have one bedroom in Harbour, 4 flights, no lift, £428. I need two bedrooms, no stairs, up to £560, anywhere");
  assert.match(text, /It does not say whether a pet comes along or when the move could be\. Shall I knock/);
  return notebook;
}

test("a message that names nothing but a time says when somebody can move", () => {
  for (const [text, from, to] of [
    ["April", "2027-04-01", "2027-04-30"], ["in April, please", "2027-04-01", "2027-04-30"], ["maybe april?", "2027-04-01", "2027-04-30"], ["may to june", "2027-05-01", "2027-06-30"], ["between April and June", "2027-04-01", "2027-06-30"],
    ["in spring", "2027-03-01", "2027-05-31"], ["the summer would be best", "2027-06-01", "2027-08-31"], ["next month", "2027-01-01", "2027-01-31"], ["at Easter", "2027-03-22", "2027-04-05"], ["after Easter", "2027-03-29", undefined],
    ["from April", "2027-04-01", undefined], ["not before April", "2027-04-01", undefined], ["from the 15th of May", "2027-05-15", undefined], ["in two months", "2027-02-27", undefined], ["in 3 weeks' time", "2027-01-17", undefined],
    ["by April", undefined, "2027-04-01"], ["until June", undefined, "2027-06-30"], ["June at the latest", undefined, "2027-06-30"],
  ]) assert.deepEqual(onlyWhen(text, NOW), { ...(from && { move_from: from }), ...(to && { move_to: to }) }, text);
  for (const text of ["the baby is due in April", "April Smith is my neighbour", "I may move", "we march on", "What happens in April?", "2 bedrooms", "£428 a month", "yes"]) assert.equal(onlyWhen(text, NOW), null, text);
});

test("some answers mean that no day matters", () => {
  for (const text of ["asap", "as soon as possible", "we'd like to move as soon as possible", "any time is fine", "whenever", "I'm flexible", "the sooner the better", "right away please"]) assert.ok(anyDay(text), text);
  for (const text of ["now what?", "now I pay £500", "soon the baby comes", "April", "any lift?"]) assert.ok(!anyDay(text), text);
});

test("a time behind the move says when somebody can move, too", () => {
  for (const [text, days] of [
    ["We have to be out by April", { move_to: "2027-04-01" }], ["I'd like to move some time in spring", { move_from: "2027-03-01", move_to: "2027-05-31" }], ["we need to be out by the summer, two kids", { move_to: "2027-06-01" }],
    ["I need to get out by February because of the baby", { move_to: "2027-02-01" }], ["We're hoping to swap homes after Easter", { move_from: "2027-03-29" }],
  ]) assert.deepEqual(Object.fromEntries(daysOfMove(text).map(({ field, value }) => [field, value])), days, text);
  for (const text of ["We moved here in March 2020", "I want to move in with my boyfriend", "I'd like to move in to a bigger place", "We don't want to move in winter", "My sister wants to move in June", "I need to move by Friday", "I have to leave the house by eight"]) assert.deepEqual(daysOfMove(text), [], text);
});

test("a time alone fills in the dates that the page has just called open", async () => {
  for (const [text, from, to, pets] of [
    ["April", "2027-04-01", "2027-04-30", null], ["Is April ok?", "2027-04-01", "2027-04-30", null], ["by April", null, "2027-04-01", null], ["no pets, April", "2027-04-01", "2027-04-30", false], ["a cat, and in spring", "2027-03-01", "2027-05-31", true],
  ]) {
    const notebook = await withoutDates();
    const { text: says } = await ask(notebook, text);
    assert.match(says, /^Noted\. The move: /, text);
    assert.deepEqual([notebook.card.from, notebook.card.to, notebook.card.wants.pets], [from, to, pets], text);
  }
});

test("whoever wants to move as soon as possible is not told again that the dates are missing", async () => {
  const notebook = await withoutDates();
  const { text } = await ask(notebook, "as soon as possible");
  assert.equal(text, "Fine. I leave the dates open then, so that you can move as early as a ring allows.\n\nYour card is ready. It does not say whether a pet comes along. Shall I knock on the four doors and ask for their lists?");
  assert.deepEqual([notebook.card.from, notebook.card.to], [null, null]);
});

test("with the dates filled in, a month alone changes nothing", async () => {
  const notebook = await withoutDates();
  await ask(notebook, "March to May");
  await ask(notebook, "April");
  assert.deepEqual([notebook.card.from, notebook.card.to], ["2027-03-01", "2027-05-31"]);
});

test("a month that somebody adds widens the dates and takes none away", async () => {
  const card = { from: "2027-02-01", to: "2027-04-30" };
  const said = (from, to) => [{ field: "move_from", value: from, quote: "in May" }, { field: "move_to", value: to, quote: "in May" }];
  const widened = (from, to) => { const { facts, leaps } = moreDays(card, said(from, to)); return [...facts.map(({ field, value }) => `${field}=${value}`), leaps]; };
  assert.deepEqual(widened("2027-05-01", "2027-05-31"), ["move_from=2027-02-01", "move_to=2027-05-31", false]);
  assert.deepEqual(widened("2027-07-01", "2027-07-31"), ["move_from=2027-02-01", "move_to=2027-07-31", true]);
  assert.deepEqual(widened("2027-01-01", "2027-01-31"), ["move_from=2027-01-01", "move_to=2027-04-30", false]);
  for (const [text, from, to] of [
    ["I could also move in May", "2027-02-01", "2027-05-31"], ["May would be ok as well", "2027-02-01", "2027-05-31"], ["could also do May", "2027-02-01", "2027-05-31"], ["march too", "2027-02-01", "2027-04-30"],
    ["Also we can only move in May", "2027-05-01", "2027-05-31"], ["We can move in May", "2027-05-01", "2027-05-31"],
  ]) {
    const notebook = await upTo.card();
    await ask(notebook, text);
    assert.deepEqual([notebook.card.from, notebook.card.to], [from, to], text);
  }
  assert.match((await ask(await upTo.card(), "we could also move in July")).text, /^Noted\. .*until 31 July 2027\. A card holds one stretch of time, so that takes in the days in between\./);
});

test("a model that files one end of a month that somebody adds has nothing left to do", async () => {
  for (const args of [{ move_to: { words: "in May", value: "2027-05-31" } }, { move_from: { words: "in May", value: "2027-05-01" } }]) {
    const notebook = Object.assign(await upTo.card(), { model: "a model", modelIsLocal: true });
    notebook.hear("I could also move in May if that helps");
    await notebook.stepForAgents("I could also move in May if that helps");
    const { say, now } = await use(notebook, "save_card", args);
    assert.deepEqual([notebook.card.from, notebook.card.to, now], ["2027-02-01", "2027-05-31", undefined]);
    assert.match(say, /^Noted\. The move: .*until 31 May 2027\./);
  }
});

test("a model that takes a month for its first day gets the whole month, in any language", async () => {
  for (const text of ["April", "en avril", "im April", "in aprile"]) {
    const notebook = await withoutDates();
    notebook.hear(text);
    await notebook.stepForAgents(text, async () => "in April");
    await use(notebook, "save_card", { move_from: { words: text, value: "2027-04-01" } });
    assert.deepEqual([notebook.card.from, notebook.card.to], ["2027-04-01", "2027-04-30"], text);
  }
});

test("a question names the days that it asks for", () => {
  for (const [text, first, last] of [
    ["Can we do it in March? I'm due in April", "2027-03-01", "2027-03-31"], ["like end of april?", "2027-04-30", "2027-04-30"], ["can we move in early march", "2027-03-01", "2027-03-10"], ["would mid-April work?", "2027-04-15", "2027-04-15"], ["is 15 February ok?", "2027-02-15", "2027-02-15"],
    ["the first half of March?", "2027-03-01", "2027-03-15"], ["in the second half of April?", "2027-04-16", "2027-04-30"], ["the first week of April?", "2027-04-01", "2027-04-07"], ["Can we swap in the summer?", "2027-06-01", "2027-08-31"], ["early summer?", "2027-06-01", "2027-06-30"], ["late summer?", "2027-08-01", "2027-08-31"],
    ["can we wait until June?", "2027-06-01", ""], ["is it possible by April?", "", "2027-04-01"], ["could we go after February?", "2027-02-28", ""], ["not before March", "2027-03-01", ""],
  ]) assert.deepEqual(daysAsked(text, NOW), { first, last }, text);
  for (const text of ["how long?", "can we move?", "may I ask something?", "two flights?"]) assert.equal(daysAsked(text, NOW), null, text);
});

test("the ring on the table tells whether those days would do", async () => {
  for (const [text, says] of [
    ["Can we do it in March? I'm due in April", /^Yes, that is possible\. The days that suit all 4 households in this ring are those between 1 February 2027 and 15 April 2027\. On which of them/],
    ["would April work?", /^Only in part\. The days that suit all 4/], ["what about June?", /^Not with this ring\. The days that suit all 4/], ["could we move in after the baby comes, like end of april?", /^Not with this ring\./], ["The baby might come in March. Can the move be January?", /^Not with this ring\./],
  ]) assert.match((await ask(await upTo.ring(), text)).text, says, text);
  assert.match((await ask(await upTo.lists(), "what about June?")).text, /^There is no ring yet, so there is no date\./);
  assert.match((await ask(await upTo.handed(), "can we do it in June instead?")).text, /^Not with this ring\. Another date makes it a new ring, and everybody has to say yes to that once more\./);
});
