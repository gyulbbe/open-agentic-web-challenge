// Two things in one message: two questions, or a question beside a fact. Neither may get lost.

import { test } from "node:test";
import assert from "node:assert/strict";
import { isLeftOpen, questionsBeside, questionsIn } from "../src/site/js/asking.js";
import { ask, open, upTo } from "./support/town.mjs";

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
