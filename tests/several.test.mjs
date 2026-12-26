// Two things in one message: two questions, or a question beside a fact. Neither may get lost.

import { test } from "node:test";
import assert from "node:assert/strict";
import { isLeftOpen, questionsBeside, questionsIn } from "../src/site/js/asking.js";
import { ask, open, upTo, use } from "./support/town.mjs";

test("a message is cut where both halves ask, and only there", () => {
  const parts = {
    "Is this real, and who sees my rent?": ["Is this real", "who sees my rent?"],
    "How does a ring work? Is it legal?": ["How does a ring work?", "Is it legal?"],
    "what does it cost and who made this": ["what does it cost", "who made this"],
    "Which parts were AI and which were scripted?": ["Which parts were AI and which were scripted?"],
    "Where does it go? A server, or does it stay in this tab?": ["Where does it go? A server, or does it stay in this tab?"],
    "Do you ask Walter and Noor?": ["Do you ask Walter and Noor?"],
    "Is it legal? Is that ok?": ["Is it legal?"],
    "We have two bedrooms. The rent is £450.": [],
  };
  for (const [text, its] of Object.entries(parts)) assert.deepEqual(questionsIn(text), its, text);
});

test("beside facts, only the parts without a fact in them are questions", () => {
  assert.deepEqual(questionsBeside("It's a one bed, does my landlord see any of this?", ["one bed"]), ["does my landlord see any of this?"]);
  assert.deepEqual(questionsBeside("Is a one bed enough?", ["one bed"]), []);
});

test("what the page's next line answers by itself is not left open", () => {
  for (const one of ["does that still work?", "is there another one then?", "what now?", "so none, really?", "would that help?"]) assert.ok(!isLeftOpen(one), one);
  for (const one of ["what colour is the front door?", "can Walter play the piano?"]) assert.ok(isLeftOpen(one), one);
});

test("two questions get two answers, and then the page goes on", async () => {
  const { text, tools } = await ask(await open(), "What does it cost, and who made this?");
  assert.deepEqual(tools, ["website_read_table"]);
  assert.match(text, /^This page costs nothing.*\n\nRound the Houses is an entry.*\n\nHow many bedrooms does your home have now\?$/s);
  assert.match((await ask(await upTo.ring(), "Is this real, and who gets my flat?")).text, /^The town and everybody in it are made up.*\n\nThe household in SB-07 would move into your home.*\n\nShall I put ring FNJV-K7XJ to everyone\?$/s);
});

test("of two questions, the one without an answer is named", async () => {
  const { text } = await ask(await open(), "Is this real, and what is your favourite colour?");
  assert.match(text, /^The town and everybody in it are made up.*\n\nYou also asked: “what is your favourite colour\?” I am only a script, and have no answer to that\.\n\nHow many bedrooms does your home have now\?$/s);
  const { text: both } = await ask(await upTo.ring(), "What if Tomasz says no and what happens to my rent?");
  assert.match(both, /^A yes is no contract.*\n\nYou pay £428 now, and CQ-05 costs £498\. That is £70 a month more\.\n\nShall I put ring FNJV-K7XJ to everyone\?$/s);
  assert.match((await ask(await open(), "Who sees my rent?")).text, /^Your card stays in this tab/);
});

test("a question beside a fact is answered, and the fact is filed", async () => {
  const notebook = await open();
  const { text, tools } = await ask(notebook, "One bedroom. Does my landlord see any of this?");
  assert.deepEqual(tools, ["website_save_card"]);
  assert.equal(notebook.card.home.beds, 1);
  assert.match(text, /^Noted\. Your home: 1 bedroom\..*Your landlord hears nothing from this page.*How do you get to your front door/s);
});

test("a question beside a fact that the script cannot answer is not passed over", async () => {
  const { text } = await ask(await open(), "One bedroom. What colour should I paint the hall?");
  assert.match(text, /^You also asked: “What colour should I paint the hall\?” I am only a script, and have no answer to that\.\n\nNoted\. Your home: 1 bedroom\./);
});

test("a yes with a question goes ahead, and the answer goes along with what comes of it", async () => {
  const notebook = await upTo.ring();
  const { tools, text } = await ask(notebook, "Yes please. Can I still pull out later?");
  assert.deepEqual([tools, text], [["go_between"], "Put ring FNJV-K7XJ to everyone."]);
  assert.match(notebook.beside, /It is no contract\./, "it stands on the sheet that asks for consent");
  const { say } = await use(notebook, "find_rings");
  assert.match(say, /It is no contract\..*\n\n.*Shall I/s, "and in the next answer");
  assert.doesNotMatch((await use(notebook, "find_rings")).say, /It is no contract/, "once");
});

test("what somebody asks with a yes is about that step first of all", async () => {
  const notebook = await upTo.card();
  assert.deepEqual((await ask(notebook, "Yes please, but don't tell them my name")).tools, ["door_knocker"]);
  assert.equal(notebook.beside, "I only ask each door for its list. Nothing about you goes along, and you read the exact words first.");
});

test("what somebody wants passed on with a yes does not go along, and the sheet says so", async () => {
  for (const [step, words, tool, says] of [
    ["ring", "Yes please, and could you let Walter know that the cat would like the top floor", "go_between", /^What you want to tell them does not go along: only rings, and the answers to them/],
    ["no", "Do it, but tell them the lift isn't coming any time soon either", "go_between", /^The question says what stands on the two cards/],
    ["signed", "ok do it, and tell them we'd like to move on 1 March", "go_between", /^Nothing can be added to the ring, because everybody has signed exactly these words\. .* Write to them with that/],
  ]) {
    const notebook = await upTo[step]();
    assert.deepEqual((await ask(notebook, words)).tools, [tool], words);
    assert.match(notebook.beside, says, words);
  }
  const notebook = await upTo.signed();
  assert.deepEqual([(await ask(notebook, "yes, let them know")).tools, notebook.beside], [["go_between"], ""]);
});

test("beside a yes, a question without an answer is named too", async () => {
  const notebook = await upTo.card();
  assert.deepEqual((await ask(notebook, "Yes! What is your favourite colour?")).tools, ["door_knocker"]);
  assert.equal(notebook.beside, "You also asked: “What is your favourite colour?” I am only a script, and have no answer to that.");
});

test("a yes, a new fact and a question: the fact comes first, and one answer is enough", async () => {
  const { tools, text } = await ask(await upTo.ring(), "Yes. My rent went up to £440, does that matter?");
  assert.deepEqual(tools, ["website_save_card"]);
  assert.match(text, /^Noted\. Your home: £440 a month\..*53 other homes on the lists have as many bedrooms as yours/s);
  assert.equal(text.match(/Whoever moves into your home/g), null);
});

test("two questions with one answer get it once", async () => {
  const { text } = await ask(await upTo.lists(), "Does the AI find the ring or is it normal code?");
  assert.equal(text.match(/Code finds the rings, not a model\./g)?.length, 1);
  assert.match((await ask(await upTo.card(), "does it cost anything? and who pays for the van")).text, /^This page costs nothing.*\n\n\*\*Who pays the movers\?\*\* This page arranges no movers/s);
  assert.match((await ask(await upTo.lists(), "hmm 154 homes and nothing for me? is it even worth going on")).text, /^In a ring every home has to fit.*\n\nI would\. Nothing leaves this page/s);
});

test("“is it free or do I have to pay?” asks one thing", async () => {
  const { text } = await ask(await upTo.card(), "Is it free or do I have to pay?");
  assert.match(text, /^This page costs nothing/);
  assert.doesNotMatch(text, /You also asked/);
});

test("the button on offer asks nothing besides, whatever its words are", async () => {
  for (const at of ["card", "lists", "ring", "no", "mended", "signed"]) {
    const notebook = await upTo[at]();
    const { message } = await notebook.next();
    notebook.hear(message);
    await notebook.stepForAgents(message);
    assert.deepEqual([notebook.beside, notebook.toEach, notebook.near], ["", null, null], message);
  }
  const typed = await upTo.no();
  assert.match((await ask(typed, "Yes, ask them. What does SB-19 look like?")).text, /./);
  assert.match(typed.beside, /SB-19/, "a question that the visitor types gets its answer on the sheet");
});
