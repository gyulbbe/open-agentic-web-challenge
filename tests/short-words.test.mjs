// "Really?", "Why?", "I'm stuck": by themselves such words say little, and the step on offer tells
// what they mean. So each of them has an answer of its own at every step.

import { test } from "node:test";
import assert from "node:assert/strict";
import { inShort } from "../src/site/js/short-words.js";
import { ask, open, upTo } from "./support/town.mjs";

const KNOCK = "Your card is ready. Shall I knock on the four doors and ask for their lists?";
const LOST = /did not understand/;

test("a message of a few words is one of a few kinds", () => {
  for (const [kind, ...ways] of [
    ["sure", "really?", "Are you sure about that?", "seriously", "oh really??"],
    ["why", "why?", "How come?", "and why is that?"],
    ["who", "who?", "who are they?", "and who are those people?"],
    ["should", "should I?", "Is that a good idea?", "what would you do?", "is it worth it?", "is it even worth going on", "worth it?", "should I bother?", "should we go on?"],
    ["wait", "can I think about it?", "not sure yet", "maybe", "I'll have to ask my wife first", "too fast for me"],
    ["scared", "I'm so scared", "we are a bit nervous about it"],
    ["help", "help", "I'm totally lost", "what?", "huh?", "???", "say that again please", "ELI5", "this is confusing", "what do I type?"],
    ["all", "just do it all for me", "Can you run the whole demo automatically?"],
    ["meet", "can I talk to them?", "Can we meet the others first?"],
    ["save", "can I save this?", "is my card saved?"],
    ["back", "go back", "undo", "can I cancel this?", "I've changed my mind"],
    ["dislike", "boring", "this is really stupid", "whatever"],
    ["steps", "how many steps are there?", "how many more clicks?"],
    ["broken", "nothing happens", "it's still not working", "is it frozen?", "are you there?"],
  ]) for (const text of ways) assert.equal(inShort(text, KNOCK)?.kind, kind, text);
});

test("the same words with anything more behind them mean something else", () => {
  for (const text of ["Why do you need my rent?", "How many homes are there?", "Who is Noor?", "when will I hear from the landlord?", "I'm stuck on the fourth floor", "What is a ring?", "maybe two bedrooms", "I need help with my heating", "Can I talk to Noor's landlord?", "really big rooms", "whatever Harbour has"]) assert.equal(inShort(text, KNOCK), null, text);
  assert.equal(inShort(`why ${"oh ".repeat(40)}`, KNOCK), null, "nobody writes a word or two at such length");
});

test("such a word gets an answer at every step, and each step its own", async () => {
  const words = ["really?", "why?", "how?", "who?", "where?", "when?", "should I?", "can I think about it?", "I'm stuck", "go back", "what?", "what then?"];
  const heard = new Map(words.map((word) => [word, new Set()]));
  for (const step of ["card", "lists", "ring", "no", "signed", "handed"]) {
    for (const word of words) {
      const { text, tools } = await ask(await upTo[step](), word);
      assert.doesNotMatch(text, LOST, `${step}: ${word}`);
      assert.doesNotMatch(text, /^I read that as/, `${step}: ${word}`);
      assert.deepEqual(tools, ["website_read_table"], `${step}: ${word}`);
      heard.get(word).add(text.split("\n")[0]);
    }
  }
  for (const [word, answers] of heard) assert.ok(answers.size >= 5, `${word}: only ${answers.size} different answers at six steps`);
});

test("before there is a card, such a word is about the page itself", async () => {
  for (const [text, says] of [
    ["what?", /^I look for a ring of homes to swap, and for that I ask one thing at a time\./], ["help", /^I look for a ring of homes to swap/], ["then what?", /^When your card is ready, I ask the four landlords/],
    ["maybe", /^Take your time\. A rough answer will do/], ["is it broken?", /^I am here, and I wait for your answer\./], ["options", /swap homes in a ring/], ["login", /^This page costs nothing, needs no account/],
    ["terms", /^This page costs nothing/], ["what's your name?", /^I have none\. I am the agent of this page/], ["do you like cats?", /^Very much\./], ["is there an API?", /^Yes\. There is no endpoint to sign up for/],
  ]) {
    const { text: answer } = await ask(open(), text);
    assert.match(answer, says, text);
    assert.match(answer, /How many bedrooms does your home have now\?$/, `${text}: the page's own question stays`);
  }
});

test("👍 is a yes and 👎 is a no, as they are everywhere else", async () => {
  assert.deepEqual((await ask(await upTo.lists(), "👍")).tools, ["card_reader"]);
  assert.match((await ask(await upTo.lists(), "👎")).text, /^All right, I leave that for now\./);
});
