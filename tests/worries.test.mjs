// "I have a dog, is that ok?" tells a fact and asks whether it stands in the way. The page files
// the one and answers the other, and what has no line on a card is no obstacle to a ring.

import { test } from "node:test";
import assert from "node:assert/strict";
import { onlyJudges, worryIn } from "../src/site/js/worries.js";
import { ask, open, upTo } from "./support/town.mjs";

test("a worry names the line of the card that it is about, and how it is put", () => {
  for (const [text, field, isGood] of [
    ["I have a dog, is that ok?", "want_pets", true], ["Is it a problem that I have a cat?", "want_pets", false], ["are dogs allowed?", "want_pets", true], ["is my rent high?", "home_rent", false], ["I pay 428, is that a lot?", "home_rent", false],
    ["is 428 cheap?", "home_rent", false], ["there are 5 of us, is that too many?", "people", false], ["Does it matter that we are four?", "people", false], ["my flat is a bit small, does that matter?", "home_beds", false], ["Its a studio, does that count as one?", "home_beds", true],
    ["I live on the fourth floor. Is that a problem?", "home_stairs", false], ["I'm on benefits, is that ok?", "benefits", true], ["I smoke, is that a problem?", "", false], ["I like cooking, is that relevant?", "", true],
  ]) { const worry = worryIn(text); assert.deepEqual([worry?.field, worry?.isGood], [field, isGood], text); }
});

test("what is about a home on the table, somebody else or nothing at all is no worry", () => {
  for (const text of ["is that ok?", "OK, is that enough?", "is the ring good?", "Is this page any good?", "are pets allowed in my flat?", "are pets allowed in CQ-05?", "Is Walter ok with that?", "I have told you everything, is that enough?", "We have a dog", "Is it far from the harbour?", "What if my rent is too high?"]) assert.equal(worryIn(text), null, text);
  for (const text of ["is that a lot?", "Is that too many?", "would that be a problem?"]) assert.ok(onlyJudges(text), text);
  for (const text of ["is that a real home?", "do they mind?", "how much is that?"]) assert.ok(!onlyJudges(text), text);
});

test("the fact goes on the card, and the question gets its answer", async () => {
  for (const [text, facts, answer] of [
    ["there are 5 of us, is that too many?", { people: 5 }, /^Noted\. The move: 5 people\.\n\nIt only decides how big the next home has to be: .* at most two people for each bedroom/],
    ["Its a studio, does that count as one?", { beds: 0 }, /^Noted\. Your home: a studio\.\n\nA studio counts as no bedroom here/],
    ["one bedroom, is that enough?", { beds: 1 }, /^Noted\. Your home: 1 bedroom\.\n\nYes\. Homes of every size are welcome here/],
    ["My rent is £428, is that ok?", { rent: 428 }, /^Noted\. Your home: £428 a month\.\n\nI can compare it as soon as the lists are in/],
  ]) {
    const notebook = open();
    const { tools, text: says } = await ask(notebook, text);
    assert.deepEqual(tools, ["website_save_card"], text);
    assert.match(says, answer, text);
    const { home, household } = notebook.card;
    for (const [name, value] of Object.entries(facts)) assert.equal({ ...home, ...household }[name], value, text);
  }
});

test("with the lists on the table the answer counts", async () => {
  for (const [moment, text, answer] of [
    ["ring", "Is my rent high?", /^53 other homes on the lists have as many bedrooms as yours, and 25 of them cost less\. They go from £404 to £446 a month\.\n\nShall I put/],
    ["ring", "I have a dog, is that ok?", /^Yes\. CQ-05 takes pets\./], ["ring", "We have a cat, is that a problem?", /^No\. CQ-05 takes pets\./],
    ["ring", "I live on the fourth floor. Is that a problem?", /^It makes a ring rarer, but not impossible\. .* your home would suit 1 household\./],
    ["card", "I smoke, is that a problem?", /^My search does not mind\. A ring only looks at what stands on the cards/], ["card", "I'm on benefits, is that ok?", /^My search does not mind, .*\[tell your council about the move and the new rent\]\(https:\/\/www\.gov\.uk\//],
    ["no", "are pets allowed in my flat?", /^Yes\. Your card says that pets are allowed in HR-12\./],
  ]) assert.match((await ask(await upTo[moment](), text)).text, answer, `${moment}: ${text}`);
});
