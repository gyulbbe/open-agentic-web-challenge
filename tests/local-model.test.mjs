// A model on the visitor's own computer is mostly a small one. The page's checked answers go
// out as they stand there, whichever tool the model has called to find one. A large model
// still gets the facts and words its own answer.

import { test } from "node:test";
import assert from "node:assert/strict";
import { forgive } from "../src/lib/assistant/small-models.js";
import { use, upTo } from "./support/town.mjs";

/** A visit up to one moment, with the visitor's next words and a model of their own. */
async function visit(moment, words, { modelIsLocal = true, inEnglish } = {}) {
  const notebook = Object.assign(await upTo[moment](), { model: "a model", modelIsLocal });
  notebook.hear(words);
  await notebook.stepForAgents(words, inEnglish);
  return notebook;
}

test("the page's own answer stands, and the homes that a small model asks for do not matter", async () => {
  const notebook = await visit("ring", "who are the other people?");
  const { say, stands } = await use(notebook, "read_table", { homes: ["CQ-06", "CQ-07", "CQ-08"] });
  assert.ok(stands);
  assert.match(say, /You would get CQ-05: .* CQ-05 gets MC-08, MC-08 gets SB-07 and SB-07 gets your home/s);
  assert.match(say, /Shall I put ring FNJV-K7XJ to everyone\?$/);
});

test("where the page's line names one tool, that one answers", async () => {
  for (const [moment, words, name, args, says] of [
    ["card", "who are the four doors?", "explain_page", { about: "agents" }, /Harbour Row Homes.*Millrace Housing Co-op.*Saint Brigid's Trust.*Canal Quarter Tenants' Union/s],
    ["mended", "does Noor know its 4 floors up? I'd hate for her to be stuck", "save_card", { home_stairs: { words: "4 floors up", value: "4" } }, /^Yes\. Every household sees what is known of its next home before it answers/],
    ["signed", "how long do they have to answer?", "explain_page", { about: "how" }, /42 days/],
    ["lists", "what if I pay up to 650?", "read_table", {}, /^With up to £650 a month, no ring is possible yet either\./],
    ["card", "is this real?", "read_table", { homes: ["HR-12"] }, /made up/],
  ]) {
    const notebook = await visit(moment, words);
    const before = JSON.stringify(notebook.card);
    const { say, stands } = await use(notebook, name, args);
    assert.ok(stands, words);
    assert.match(say, says, words);
    assert.equal(JSON.stringify(notebook.card), before, `${words}: a question puts nothing on the card`);
  }
});

test("facts still go on the card, and what is left to do is still to be done", async () => {
  const notebook = await visit("card", "My rent is £430");
  const { say, stands } = await use(notebook, "save_card", { home_rent: { words: "£430", value: "430" } });
  assert.ok(stands);
  assert.match(say, /^Noted\. Your home: £430 a month\./);
  assert.equal(notebook.card.home.rent, 430);

  const other = await visit("card", "My rent is £430, and we need three bedrooms");
  const result = await use(other, "save_card", { home_rent: { words: "£430", value: "430" } });
  assert.match(result.now, /Call website_save_card once more with want_beds_min/);
  assert.equal(result.stands, undefined);
});

test("one of two questions that has no answer is not passed over", async () => {
  const notebook = await visit("ring", "Is this real, and what is your favourite colour?");
  const { say } = await use(notebook, "read_table");
  assert.match(say, /^The town and everybody in it are made up.*\n\nYou also asked: “what is your favourite colour\?” Please ask me that once more, because I do one thing at a time\.\n\nShall I put/s);
  const other = await visit("start", "One bedroom. What colour should I paint the hall?");
  assert.match((await use(other, "save_card", { home_beds: { words: "One bedroom", value: "1" } })).say, /^You also asked: “What colour should I paint the hall\?” Please ask me that once more.*\n\nNoted\. Your home: 1 bedroom\./s);
});

test("a model has to word the answer itself in another language, and so does one at a provider", async () => {
  const german = await visit("ring", "Wer sind die anderen Leute in diesem Ring, bitte?", { inEnglish: async () => "Who are the other people in this ring, please?" });
  assert.equal((await use(german, "read_table")).stands, undefined);
  const large = await use(await visit("ring", "who are the other people?", { modelIsLocal: false }), "read_table");
  assert.equal(large.stands, undefined);
  assert.match(large.known, /You would get CQ-05/);
  assert.match(large.answer, /^If "known" answers what the visitor asked, say just that\./);
});

test("the page speaks for a model that has used no tool or has no words left", async () => {
  const notebook = await visit("handed", "thanks!");
  assert.match(await notebook.ownWords(false), /^You're welcome\.$/);
  assert.match(await (await visit("ring", "who are the other people?", { modelIsLocal: false })).ownWords(true), /You would get CQ-05.*\n\nShall I put ring FNJV-K7XJ to everyone\?$/s);
});

test("a result that stands ends the turn, unless there are two of them", async () => {
  const llm = { asked: 0, async chat() { this.asked += 1; return { content: "In my own words.", toolCalls: [], finishReason: "stop", usage: {}, model: "m" }; } };
  forgive(llm);
  const result = (say) => ({ role: "tool", content: JSON.stringify({ action: "read_table", result: { ok: true, say, stands: true } }) });
  const calls = (n) => ({ role: "assistant", content: "", tool_calls: Array.from({ length: n }, (_, i) => ({ id: `c${i}`, type: "function", function: { name: "website_read_table", arguments: "{}" } })) });
  const user = { role: "user", content: "Who are the others?" };
  assert.equal((await llm.chat({ messages: [user, calls(1), result("They are Walter and Tomasz.")] })).content, "They are Walter and Tomasz.");
  assert.equal(llm.asked, 0);
  assert.equal((await llm.chat({ messages: [user, calls(2), result("One."), result("Two.")] })).content, "In my own words.");
  assert.equal(llm.asked, 1);
});

test("whoever tells a fact and says to go on gets both", async () => {
  for (const words of ["looks good but we can move from march, not february. then go", "We can only move from March, go ahead"]) {
    const notebook = await visit("card", words, { modelIsLocal: false });
    const result = await use(notebook, "save_card", { move_from: { words: /from march|from March/.exec(words)[0], value: "2027-03-01" } });
    assert.equal(notebook.card.from, "2027-03-01", words);
    assert.equal(result.now, "The visitor also said to go on: call door_knocker with this request: Fetch the lists and look for rings.", words);
    assert.match(notebook.beside, /^Noted\. The move: from 1 March 2027/, "the sheet and the next answer tell what was noted");
  }
  // A plain yes beside a fact may be about the fact.
  const notebook = await visit("card", "Yes, we have a dog and a rent of £431");
  assert.equal((await use(notebook, "save_card", { home_rent: { words: "a rent of £431", value: "431" } })).now, undefined);
});
