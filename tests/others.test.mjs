// With the card filled in, a message may speak of anybody's home. What it says of Walter's or of
// MC-08 must not end up on the visitor's own card.

import { test } from "node:test";
import assert from "node:assert/strict";
import { namesOwnHome, readPlainly } from "../src/site/js/plain-reader.js";
import { stated, withoutOthers } from "../src/site/js/others.js";
import { FIELDS } from "../src/lib/swap-card.js";
import { open, tell, use } from "./support/town.mjs";

const RING = "Ring FNJV-K7XJ is possible. You would get CQ-05: 2 bedrooms, Canalside, lift to the door, £498. Shall I put it to everyone?";
const said = (text, question = RING) => Object.fromEntries(readPlainly(text, question).map(({ field, value }) => [field, value]));
const fact = (words, value) => ({ words, value });
const beds = (n) => ({ want_beds_max: String(n), want_beds_min: String(n) });

test("what a message says of somebody else's home is not the writer's", () => {
  for (const text of ["Walter pays £520, that is a lot", "MC-08 has three bedrooms, one flight up", "SB-19 costs £436 a month", "Offer Tomasz fifty quid to change his mind", "Could I offer Tomasz £50?", "Could the Duartes get a bigger one than MC-08? Five people in 3 bedrooms is tight", "Do the Duartes have 5 people in 2 bedrooms", "SB-19 stairs", "Yes, but not SB-07", "nobody in CQ-01 has said anything"]) assert.deepEqual(said(text), {}, text);
  assert.deepEqual(said("Is Walter's place 3 bedrooms? we need 2"), beds(2));
  assert.deepEqual(said("Tomasz has 2 bedrooms and we need 3"), beds(3));
  assert.deepEqual(said("Walter has 3 bedrooms, one flight up, and I pay £451 now"), { home_rent: "451" });
});

test("what a message says of family, friends and places is not the writer's home, and what these need is a wish", () => {
  for (const text of [
    "My sister has two bedrooms in Northgate", "My sister's flat has two bedrooms", "I have a friend in Millrace", "My doctor is in Millrace", "My kids go to school on the Hill", "My landlord lives in Canalside", "my dad was a docker in Harbour",
    "My old flat had two bedrooms", "In my previous flat we paid £500", "We looked at a flat in Northgate last year", "My boss gave me £200", "a colleague swapped a one-bed for a three-bed", "A friend of mine got a flat on the ground floor",
  ]) assert.deepEqual(said(text), {}, text);
  assert.deepEqual(said("My daughter needs her own room, so three bedrooms"), beds(3));
  assert.deepEqual(said("My wife's job is in Canalside so we want to be there"), { want_areas: "canalside" });
  assert.deepEqual(said("My doctor says no more stairs"), { want_stairs_max: "0" });
  assert.deepEqual(said("My partner has a cat"), { want_pets: "yes" });
  assert.deepEqual(said("the office says my rent is £445"), { home_rent: "445" });
  assert.deepEqual(said("The kids share the one bedroom, we need two"), { home_beds: "1", ...beds(2) });
});

test("a list of facts with a home number in it may well be the writer's", () => {
  const { home_number, home_beds, home_stairs, home_lift, home_rent } = said("HR-12, 1 bed, 4 flights, no lift, £428, pets allowed. Need 2 beds, 0 stairs, Canalside, £560.");
  assert.deepEqual([home_number, home_beds, home_stairs, home_lift, home_rent], ["HR-12", "1", "4", "no", "428"]);
  assert.equal(said("it's HR-14").home_number, "HR-14");
  assert.equal(said("Walter here, MC-08. Three bedrooms", FIELDS.home_beds.ask).home_number, "MC-08");
  for (const [text, own] of [["HR-12", true], ["£428 a month, HR-12", true], ["I'm in HR-12", true], ["HR-12 has three bedrooms", false], ["is HR-12 still free", false]]) assert.equal(namesOwnHome(text, "HR-12", true), own, text);
  assert.equal(namesOwnHome("HR-12 has three bedrooms", "HR-12"), true, "without a number on the card");
});

test("a model that files somebody else's home does not change the card", async () => {
  const notebook = open();
  await tell(notebook, "I live in HR-12: one bedroom in Harbour, four flights up, no lift, £428 a month. We need two bedrooms in Canalside, no stairs, up to £560.");
  notebook.hear("Walter pays £520 and MC-08 has three bedrooms. That is a lot.");
  await use(notebook, "save_card", { home_number: "MC-08", home_beds: fact("three bedrooms", "3"), home_rent: fact("£520", "520") });
  assert.deepEqual([notebook.card.id, notebook.card.home.beds, notebook.card.home.rent], ["HR-12", 1, 428]);
  notebook.hear("Sorry, my rent is £451.");
  await use(notebook, "save_card", { home_rent: fact("£451", "451") });
  assert.equal(notebook.card.home.rent, 451);
});

test("parts of a sentence belong to whoever the words before them name", () => {
  const facts = [{ field: "home_beds", quote: "3 bedrooms" }, { field: "home_stairs", quote: "one flight" }, { field: "want_beds_min", quote: "need 2" }];
  assert.deepEqual(withoutOthers("Walter has 3 bedrooms, one flight up, and we need 2", facts).map(({ field }) => field), ["want_beds_min"]);
  assert.equal(withoutOthers("We have 3 bedrooms, one flight up, and need 2", facts).length, 3);
});

test("an area that somebody finds fault with is no wish", () => {
  for (const text of ["No, Canalside floods every winter, find me another one", "Northgate has no shops", "Canalside smells", "the Hill is steep", "Canalside gets very crowded"]) assert.deepEqual(said(text), {}, text);
  for (const text of ["Northgate is fine", "Northgate", "Northgate is too nice to miss", "Northgate is lovely, I used to work there", "Northgate would be great"]) assert.equal(said(text).want_areas, "northgate", text);
  // The ring on offer goes to Canalside, so a kind word about that is no new wish.
  for (const text of ["Canalside is fine", "Canalside is lovely, I used to work there", "Canalside would be great"]) assert.deepEqual(said(text), {}, text);
  for (const text of ["Harbour isn't for me", "Harbour is not an option"]) assert.equal(said(text).want_areas, "ropewalks, canalside, millrace, northgate, hill", text);
});

test("a sofa that has to fit in the lift says nothing of the writer's home", () => {
  for (const text of ["my sofa is 2.4 metres wide will it fit in the lift lol", "would our piano fit into the lift?"]) assert.deepEqual(said(text), {}, text);
  assert.deepEqual(said("we have a lift now"), { home_stairs: "0", home_lift: "yes" });
});

test("how many bedrooms there are, and how many are needed now", () => {
  const answers = (text) => said(text, FIELDS.home_beds.ask);
  for (const [text, now, next] of [["4 but i only need 2 now the kids have gone", 4, 2], ["Three, and we only need one now", 3, 1], ["I have 4 but only need 2 now the kids have gone", 4, 2], ["we've got 3 and just need 1 these days", 3, 1], ["3, only want 2 from now on", 3, 2], ["4 beds but only need 2", 4, 2]]) assert.deepEqual(answers(text), { home_beds: String(now), ...beds(next) }, text);
  assert.deepEqual(answers("we need 2 now"), beds(2));
  for (const text of ["its a studio so like zero??", "a studio?", "it's a studio?"]) assert.deepEqual(answers(text), { home_beds: "0" }, text);
  assert.deepEqual(answers("My English not good. House have two room for sleep and one room for sit."), { home_beds: "2" });
});

test("an answer about the home now stays one, also when a reader finds nothing else", async () => {
  const notebook = open();
  await notebook.next();
  notebook.hear("Four, but we do not need them all");
  await use(notebook, "save_card", { home_beds: fact("Four", "4") });
  assert.deepEqual([notebook.card.home.beds, notebook.card.wants.bedsMin], [4, null]);
});

test("nor is what it says of somebody without a name", () => {
  for (const text of ["He's leaving a garden behind, poor man", "There must be more than six people on that board", "What if somebody writes “no stairs, ha ha”?", "Is Walter being nudged out of his house by this? One man, three bedrooms, everybody wanting them. I'd want to know he asked.", "She will miss her balcony"]) assert.deepEqual(said(text), {}, text);
  assert.deepEqual(said("They only allow one cat, and I have two bedrooms now"), { home_pets: "yes", home_beds: "2" }, "“they” may be the writer's landlord");
  assert.deepEqual(said("I need a place where dogs are allowed, they are not allowed here"), { home_pets: "no", want_pets: "yes" });
  assert.deepEqual(said("weve got a balcony here if thats any use to anyone"), { home_outdoor: "balcony" });
  const { home_area, home_beds, home_rent, want_areas } = said("My aunt lives in Harbour and wants to move to Northgate. She has a one bedroom flat on the first floor for £420.");
  assert.deepEqual([home_area, home_beds, home_rent, want_areas], ["harbour", "1", "420", "northgate"], "whoever tells a whole story about somebody wants a home for them");
});

test("what somebody wants passed on is no wish", () => {
  for (const text of ["Add a line that I'm due in the spring and can't manage the stairs much longer", "tell Noor it gets hot up there, with four flights of stairs", "Could you put in a sentence saying we have a cat"]) assert.deepEqual(said(text), {}, text);
  assert.deepEqual(said("Add that we have a dog"), { want_pets: "yes" });
});

test("a question may state something, and mostly does not", () => {
  const states = (text) => stated(text, readPlainly(text, RING)).map(({ field }) => field);
  assert.deepEqual(states("We have a cat, is that a problem?"), ["want_pets"]);
  assert.deepEqual(states("My rent is £451, does that change anything?"), ["home_rent"]);
  for (const text of ["Does my rent stay at £428 till the day I move?", "Would we have a garden there?", "If we have a baby, does that matter?"]) assert.deepEqual(states(text), [], text);
});
