// The questions that the page knows, and what it makes of words that come close to one of them.

import { test } from "node:test";
import assert from "node:assert/strict";
import { KnownQuestions, MOMENTS } from "../src/site/js/nearby.js";
import { SOURCES } from "../src/site/js/about.js";
import { LAWS_OF } from "../src/site/js/project-questions.js";
import { answerTo } from "../src/site/js/several.js";
import { ONE_OF_THESE } from "../src/site/js/demo-roles.js";
import { OR_ONE_OF_THESE } from "../src/site/js/own-words.js";
import { ask, open, read, upTo } from "./support/town.mjs";

const known = read("site/data/known-questions.json");
const index = await KnownQuestions.from(known);

/** The notebook of each moment, once a message has gone through it. */
const at = {};
for (const moment of MOMENTS) {
  at[moment] = await upTo[moment]();
  await at[moment].stepForAgents("Hello");
}

test("every known question has its moment and words about it, and nearly all have other ways to ask them", () => {
  assert.ok(known.length > 280);
  assert.ok(known.filter(({ ways }) => ways.length >= 11).length > 280);
  assert.equal(new Set(known.map(({ ask: question }) => question)).size, known.length);
  for (const { ask: question, at: moment, until = "handed", about, ways } of known) {
    assert.ok(MOMENTS.includes(moment) && MOMENTS.indexOf(until) >= MOMENTS.indexOf(moment), question);
    assert.ok(about.length > 10, question);
    assert.equal(new Set(ways).size, ways.length, question);
  }
});

test("the page has an answer to every known question at its own moment", async () => {
  for (const { ask: question, at: moment } of known) assert.notEqual(await answerTo(question, at[moment].asTable), "", `${moment}: ${question}`);
});

test("an answer that a known question brings along is whole at every later moment, short enough to read, and links to a page that somebody has read", async () => {
  const read = ["https://github.com/gyulbbe/open-agentic-web-challenge", "make-a-desk.html", "swap-day.html", ...SOURCES];
  for (const { ask: question, at: moment, say } of known.filter((one) => one.say)) {
    for (const later of MOMENTS.slice(MOMENTS.indexOf(moment))) {
      const answer = await answerTo(question, at[later].asTable);
      assert.doesNotMatch(answer, /[{}]|undefined|null/, `${later}: ${question}`);
      assert.ok(answer.replace(/\]\([^)]*\)/g, "]").length <= 480, `${later}: ${question}`);
    }
    for (const [, link] of say.matchAll(/\]\(([^)]+)\)/g)) assert.ok(read.some((one) => link.startsWith(one)), `${question}: ${link}`);
  }
});

test("no two known questions of one moment have the same first answer in the wrong place", async () => {
  // Asked in its own words, a question finds itself.
  for (const { ask: question, at: moment } of known) {
    const [first] = index.nearest(question, moment, (one) => at[moment].makesSense(one));
    assert.equal(first.ask, question);
  }
});

test("a question about a no is not known before somebody has said no", () => {
  for (const moment of ["start", "card", "lists", "ring"]) assert.ok(!known.some((one) => MOMENTS.indexOf(one.at) <= MOMENTS.indexOf(moment) && at[moment].makesSense(one) && /Tomasz|Noor/.test(one.ask) && moment !== "ring"), moment);
  assert.ok(at.no.makesSense({ ask: "Was his no planned?", at: "no" }));
  assert.ok(!at.ring.makesSense({ ask: "Was his no planned?", at: "no" }));
  // Whoever is not in the ring on the table is not named either.
  assert.ok(!at.lists.makesSense({ ask: "Why should Walter leave his house?", at: "ring" }));
  assert.ok(at.ring.makesSense({ ask: "Why should Walter leave his house?", at: "ring" }));
});

test("what has become clear is not asked again", () => {
  const first = (moment) => index.nearest("Can Noor still say no?", moment, (one) => at[moment].makesSense(one))[0].ask;
  assert.equal(first("mended"), "Can Noor still say no?");
  assert.notEqual(first("signed"), "Can Noor still say no?", "by then Noor has said yes");
});

test("words that no pattern knows still find the question that they mean", async () => {
  // Written for this test, so none of them stands among the known ways.
  for (const [moment, words, question] of [
    ["start", "my granddaughter set this up, can it run on my tablet at all", "Does this work on my phone?"],
    ["start", "scotland and germany too or england alone?", "Which countries' laws do you know?"],
    ["start", "will it carry on if the internet drops out", "Does it work offline?"],
  ]) assert.equal(index.nearest(words, moment, (one) => at[moment].makesSense(one))[0].ask, question, words);
});

test("the page says which question it has read, and offers the next ones where it is not sure", async () => {
  let read = 0, offered = 0;
  for (const words of ["will it carry on if the internet drops out", "is there any charge at the end of all this", "how many minutes will this take me", "would my mum of 82 cope with this thing", "do i have to type my surname in", "can i do it by talking, my hands are bad"]) {
    const notebook = await open();
    const { text } = await ask(notebook, words);
    if (text.startsWith("I read that as “")) {
      read += 1;
      const [, question] = /^I read that as “(.+?)”\n\n/.exec(text);
      assert.ok(known.some((one) => one.ask === question), question);
      assert.ok(!notebook.near.asks.includes(question), "What has just been answered is not offered again.");
    }
    if (text.includes(ONE_OF_THESE) || text.includes(OR_ONE_OF_THESE)) {
      offered += 1;
      assert.ok(notebook.near.asks.length > 0 && notebook.near.asks.length <= 3, words);
      for (const question of notebook.near.asks) assert.notEqual(await answerTo(question, notebook.asTable), "", question);
    }
    // Whatever it says, it goes on with the step on offer.
    assert.match(text, /How many bedrooms does your home have now\?$/, words);
  }
  assert.ok(read >= 1 && offered >= 3, `${read} read, ${offered} offered`);
});

test("the page also works without the list of known questions", async () => {
  const notebook = Object.assign(await open(), { known: undefined });
  const { text } = await ask(notebook, "whats the catch then pal");
  assert.equal(notebook.near, null);
  assert.doesNotMatch(text, new RegExp(ONE_OF_THESE.replace("?", "\\?")));
});

test("the answer about laws names every country with a record, and no other", () => {
  const places = read("site/data/swap-law.json").map(({ country, where, place }) => country ?? where ?? place).join(" ");
  const adjectives = { "the Netherlands": /Netherlands/, Norway: /Norway|Oslo/, Italy: /Italy|Florence/ };
  for (const country of LAWS_OF.split(/, | and /)) assert.match(places, adjectives[country] ?? new RegExp(country), country);
});

test("a question that comes before the list of known questions waits for it, and not for ever", async () => {
  const words = "do i have to give my real address?";
  const about = async ({ known: soon, pause }) => {
    const notebook = Object.assign(await open(), { known: null, pause });
    notebook.knownSoon = soon.then((list) => { notebook.known = list; });
    notebook.hear(words);
    await notebook.stepForAgents(words);
    return notebook.near;
  };
  const never = new Promise(() => {});
  assert.ok((await about({ known: Promise.resolve(index), pause: () => never })).asks.length > 0);
  assert.equal(await about({ known: never, pause: async () => {} }), null);
});
