// What people ask a page they have just opened, and what it may say about itself.

import { test } from "node:test";
import assert from "node:assert/strict";
import { ABOUT, aboutTopic } from "../src/site/js/about.js";
import { QUESTIONS } from "../scripts/model-report-tasks.mjs";

for (const [says, topic] of [
  ["hi", "what"], ["Hello!", "what"], ["Guten Tag", "what"], ["What is this?", "what"], ["what's this", "what"], ["What can you do for me?", "what"], ["help", "what"],
  ["How does this work?", "how"], ["How do rings work?", "how"],
  ["Is this real? Are those real people?", "real"], ["Is Maya a real person?", "real"], ["Are these homes made up?", "real"],
  ["Who can see what I write here?", "privacy"], ["Is my data safe?", "privacy"],
  ["Where does my key go?", "key"], ["What happens to my API key?", "key"], ["Is my API key safe?", "key"], ["Do you store my key?", "key"], ["Do I need a key?", "key"],
  ["Is this AI?", "ai"], ["Are you a robot?", "ai"], ["Are you a real person?", "ai"], ["Am I talking to a human?", "ai"], ["Which model do you use?", "ai"],
  ["What does it cost?", "cost"], ["Is it free?", "cost"], ["Who made this?", "maker"], ["Is it open source?", "maker"],
  ["Hello, I live in a one bedroom flat.", ""], ["What's the flat MC-08 like?", ""], ["What comes next?", ""], ["Yes, please.", ""], ["Can you help me find a ring?", ""], ["Who has said yes so far?", ""],
  ["When do I get the key to the new flat?", ""], ["Does my landlord keep the key?", ""], ["Do I need the keys on the day?", ""],
]) test(`"${says}" is about ${topic || "something else"}`, () => assert.equal(aboutTopic(says), topic));

test("a question about homes or the law is not about the page", () => {
  for (const [says] of QUESTIONS) assert.equal(aboutTopic(says), "", says);
});

test("the page tells what is made up, and where the words and a key go", () => {
  assert.match(ABOUT.real, /made up/);
  assert.match(ABOUT.privacy, /said yes/);
  assert.match(ABOUT.key, /never comes to us/);
  for (const text of Object.values(ABOUT)) assert.ok(text.length < 400, "short enough for a small model to repeat");
});
