// With the card filled in, people name numbers, areas and pets in passing. What of that is a fact
// about the writer, and what is only a remark? Most of these messages come from people played by
// coding agents that had not seen the page's code.

import { test } from "node:test";
import assert from "node:assert/strict";
import { FIELDS } from "../src/lib/swap-card.js";
import { readPlainly } from "../src/site/js/plain-reader.js";
import { countsThem, isRemark } from "../src/site/js/remarks.js";
import { ask, upTo } from "./support/town.mjs";

const HOME = "You would get CQ-05: 2 bedrooms, Canalside, lift to the door, £498.";
/** What the page has just said, at each moment of the story. */
const SAID = {
  open: FIELDS.home_beds.ask,
  card: "Your card is ready. Shall I knock on the four doors and ask for their lists?",
  lists: "6 handwritten notes could open a ring for you. Shall I read them?",
  ring: `Ring FNJV-K7XJ is possible. ${HOME} Three other households move too, each into the next home. Shall I put it to everyone?`,
  no: "One question could mend the ring. Shall I ask Saint Brigid's Trust: “Would SB-19 take HR-12: 4 flights of stairs, no lift, 1 bedroom, Harbour, £428, pets allowed?”",
  mended: `Ring VG6W-VC3B is possible. ${HOME} Three other households move too, each into the next home. The yes of CQ-05 still stands, and so does yours. Shall I put it to MC-08 and SB-19?`,
  signed: "Everybody has said yes. Shall I hand the ring in to Harbour Row Homes?",
  handed: "Harbour Row Homes has your ring under HR-2026-VG6WV and answers by 7 February 2027.",
};

const REMARKS = [
  ["open", "I've got rent arrears, about two hundred quid. dead in the water?", {}],
  ["lists", "Drop anything on the Harbour side, the seagulls there are murder and I'm done with them", { want_areas: "ropewalks, canalside, millrace, northgate, hill" }],
  ["lists", "If you misread a note, say someone wrote 'no dogs' as a joke, who catches it", {}],
  ["ring", "ooh canalside. do it", {}],
  ["ring", "Do it. £498 I can manage", {}],
  ["ring", "Canalside is lovely, I used to work there", {}],
  ["no", "alright ask, but add that the view from up there is lovely, four flights deserves a bit of marketing", {}],
  ["ring", "if there is a fifth floor above me with kids stomping about i want to know NOW", {}],
  ["ring", "why does it take four of us, wasn't there a three-way going", {}],
  ["mended", "Yes, put it to the two of them, and well done that trust", {}],
  ["mended", "Tell Noor there's a nail on the bedroom window, the cat WILL find it", {}],
  ["mended", "Set a deadline, if the two of them haven't replied by sunday i want to look elsewhere", {}],
  ["mended", "could two people be mending the same ring at the same time and trip over each other", {}],
  ["mended", "is my rent locked at 498 or can they whack it up once im in", {}],
  ["signed", "Is it okay I feel sad now? I have painted this kitchen by myself", {}],
  ["signed", "Why only Harbour Row, there are four of us in this", {}],
  ["signed", "why only MY landlord? there's like four of them in this", {}],
  ["handed", "I'm away 3rd to 12th feb so the 7th is no good, make them write to my sister", {}],
  ["handed", "I'm not waiting till february, find me something quicker", {}],
  ["handed", "and Walter, will someone help him pack? 3 bedrooms of stuff and nobody there, that's been bothering me the whole time", {}],
  ["handed", "A man rang and wants £200 to speed up my swap. Is that from you?", {}],
  ["lists", "Leave the notes for now. Among the 154, is there not simply one person who wants mine and has what I want?", {}],
  ["lists", "if I bring a small open model running on my own laptop will it handle the reading or does it need one of the big ones", {}],
  ["card", "Suppose Millrace's assistant lies about a flat, says there's a lift when there isn't. What then?", {}],
  ["mended", "is my new rent fixed at 498 or can they bump it up as soon as im in", {}],
  ["card", "I am £300 behind and I owe £450", {}],
  ["card", "I got a fine of £90", {}],
];

const FACTS = [
  ["open", "Three. It was four people, now it's me and the dog, so really I'm rattling around in here. Does a dog matter?", { home_beds: "3", people: "1", want_pets: "yes" }],
  ["card", "£560 is too much actually, put 530 as my top", { want_rent_max: "530" }],
  ["handed", "the baby came early!! there's two of us now not one and a bump", { people: "2" }],
  ["ring", "April is too late for me now, midwife says I should be moved by mid March. can you put that in", { move_to: "2027-03-15" }],
  ["ring", "we need a lift", { want_lift_ok: "yes", want_stairs_max: "0" }],
  ["ring", "only Canalside please", { want_areas: "canalside" }],
  ["ring", "Actually, my rent is £451", { home_rent: "451" }],
  ["ring", "2 flights would be fine", { want_stairs_max: "2" }],
  ["ring", "I pay £498 now, not £428", { home_rent: "498" }],
  ["lists", "I'd stretch to 575 if there's a balcony. only if", { want_rent_max: "575", want_outdoor: "yes" }],
  ["ring", "I live alone now", { people: "1" }],
  ["ring", "it's just me by myself now", { people: "1" }],
  ["mended", "there will be five of us from March, my brother moves in", { people: "5", move_from: "2027-03-01" }],
  ["mended", "there are four of us, so two bedrooms won't do", { people: "4" }],
  ["ring", "I'm on my own with my daughter", { people: "2" }],
  ["card", "I can pay £600 at most", { want_rent_max: "600" }],
  ["card", "we can't move before March", { move_from: "2027-03-01" }],
  ["card", "not until march", { move_from: "2027-03-01" }],
  ["open", "3, does a dog matter?", { home_beds: "3" }],
  ["open", "Do I count the 2 box rooms, or not?", {}],
  ["ring", "My nephew will be moving with us as well, so please make that 4 people.", { people: "4" }],
  ["card", "there is a garden behind, max £640", { home_outdoor: "garden", want_rent_max: "640" }],
  ["card", "my wages are low, up to £640", { want_rent_max: "640" }],
  ["card", "I'd be fine with £640", { want_rent_max: "640" }],
];

const heard = (text, question) => Object.fromEntries(readPlainly(text, question).map(({ field, value }) => [field, value]));

for (const [name, cases] of Object.entries({ "a remark in passing": REMARKS, "a fact": FACTS })) {
  for (const [moment, text, facts] of cases) test(`${name}, ${moment}: "${text}"`, () => assert.deepEqual(heard(text, SAID[moment]), facts));
}

test("the words of the offer are no wish, unless somebody makes one of them", () => {
  const isWish = (text, quote) => !isRemark(text, { field: "want_areas", quote }, SAID.ring);
  assert.ok(!isWish("Canalside, lovely", "Canalside"));
  assert.ok(isWish("I only want Canalside", "Canalside"));
  assert.ok(isWish("Northgate, lovely", "Northgate"), "nobody has offered that");
});

test("the people of the ring are not the people of the household", () => {
  const counts = (before, people, after) => countsThem(people, [before, after]);
  assert.ok(counts("there are ", "four of us", ""));
  assert.ok(!counts("there are ", "four of us", " in this ring"));
  assert.ok(!counts("put it to the ", "two of them", ""));
  assert.ok(!counts("why does it take ", "four of us", ""));
});

test("whoever would take one bedroom as well keeps the wish for two", async () => {
  const wishes = async (text) => { const notebook = await upTo.card(); await ask(notebook, text); return [notebook.card.wants.bedsMin, notebook.card.wants.bedsMax]; };
  assert.deepEqual(await wishes("one bedroom would do too"), [1, 2]);
  assert.deepEqual(await wishes("I'd take a studio too, if it comes to that"), [0, 2]);
  assert.deepEqual(await wishes("three bedrooms would also be fine"), [2, 3]);
  assert.deepEqual(await wishes("one bedroom would do"), [1, 1]);
  assert.deepEqual(await wishes("we also need three bedrooms"), [3, 3]);
  assert.deepEqual(await wishes("Actually make that three bedrooms, might as well only do this once."), [3, 3]);
});
