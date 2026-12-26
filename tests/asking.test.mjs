// Many people ask without a question mark, and a question is not a fact about their home.

import { test } from "node:test";
import assert from "node:assert/strict";
import { asksSomething, asksWhatIf, asksWhatNext, onlyAsked } from "../src/site/js/asking.js";

test("a question is one with and without its question mark", () => {
  for (const text of [
    "how does this work", "whats the catch", "who's said yes so far and who's still holding out", "any three beds on them lists", "tell me about MC-17", "HR-41, how much is the rent on that one and how many stairs",
    "is this safe to use or will i regret it", "right thats my card filled in. what happens now", "Read my card back to me, would you", "does my api key get saved", "So are there real people behind this?",
    "if i could manage one more flight of stairs would that open anything up", "me and my mate have agreed to swap flats, does anyone else legally have to ok it", "¿Es legal?",
  ]) assert.equal(asksSomething(text), true, text);
});

test("what somebody tells or orders is no question", () => {
  for (const text of [
    "What a lovely page", "We live in Harbour, where the ferry stops", "My sister, who lives with me, uses a wheelchair", "One bedroom, which is far too small", "When the baby comes we need two bedrooms", "May is fine",
    "Can you change my rent to £500?", "Could you put us down for three bedrooms, please?", "Show me two-bedroom homes in Canalside", "Would you take the garden off again?", "Any floor, any area", "Is fine", "yes please",
  ]) assert.equal(asksSomething(text), false, text);
});

test("what would be if somebody gave a little is a question of its own", () => {
  for (const text of [
    "What if I gave a little? Which small change would open rings?", "if i could manage one more flight of stairs would that open anything up", "Suppose I stretched to another £40 a month. Would it get me anywhere?",
    "Would I stand a better chance if I looked at Northgate too?", "would i have more luck if me and the kids squeezed into two bedrooms instead of three", "I do love having a balcony, but say I did without one. Would it make any difference?",
    "no joy yet then. what could i give up to get things moving", "am I being too fussy? Which of my demands is costing me?", "My knees say no: two floors up instead of the ground floor, would that change the odds?", "What would help most?",
  ]) assert.equal(asksWhatIf(text), true, text);
  for (const text of [
    "What if I say no?", "What if two people want the same home?", "What if my landlord refuses?", "What happens if somebody backs out?", "We could manage one more flight of stairs", "If possible we'd take a garden", "Just give me an idea of what has come in.",
    "The lift goes to my door, I'll give it that. How many stairs there are I don't care.",
  ]) assert.equal(asksWhatIf(text), false, text);
});

test("somebody who waits asks what comes next", () => {
  for (const text of ["what now", "What's next?", "right thats my card filled in. what happens now", "What are we waiting for at the moment?", "What do I do now?", "So?", "What else?"]) assert.equal(asksWhatNext(text), true, text);
  for (const text of ["What is this?", "What is my rent now going to be?", "We live here now", "The next home needs a garden"]) assert.equal(asksWhatNext(text), false, text);
});

test("words that only stand in a question tell nothing", () => {
  for (const [text, words] of [
    ["Suppose the computer gets it wrong and puts me down for a fourth floor when I said ground. Then what?", "fourth floor"], ["Is SB-30 upstairs or on the ground floor?", "ground floor"], ["any three beds on them lists", "three beds"],
    ["March or April, is that realistic?", "March or April"], ["If I had two bedrooms, would that help?", "two bedrooms"],
  ]) assert.equal(onlyAsked(text, words), true, text);
  for (const [text, words] of [
    ["We have two bedrooms. Is that enough?", "two bedrooms"], ["We have two bedrooms, is that enough?", "two bedrooms"], ["It's a studio, does that count as one?", "a studio"], ["What about the Hill? Put it in as well.", "the Hill"], ["Can you make it three bedrooms?", "three bedrooms"], ["Two bedrooms, or could I get three bedrooms?", "somewhere else"],
  ]) assert.equal(onlyAsked(text, words), false, text);
});
