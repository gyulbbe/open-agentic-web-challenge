// Short talks in which a message depends on the ones before it: a slip put right, a wish taken
// back, an offer turned down, a card that changes after everybody has signed.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readField } from "../src/lib/swap-card.js";
import { VISITORS } from "../src/site/js/visitors.js";
import { ask, knock, open, readNotes, tell, upTo, use } from "./support/town.mjs";

/** Say one thing after the other. Each line is the words, what the answer has to say, and what the card says then. */
async function talk(notebook, lines) {
  for (const [words, answer, card = {}] of lines) {
    const { text } = await ask(notebook, words);
    assert.match(text, answer, words);
    for (const [field, value] of Object.entries(card)) assert.deepEqual(readField(notebook.card, field), value, `${words}: ${field}`);
  }
  return notebook;
}

test("a slip is put right, also when the page has already asked for something else", async () => {
  await talk(open(), [
    ["I live in a 2 bed flat in Harbour, ground floor, £430 a month", /How many bedrooms do you need next\?$/, { home_beds: 2, home_rent: 430 }],
    ["2", /^Noted\. Your next home: 2 bedrooms\. How many flights of stairs/, { want_beds_min: 2 }],
    ["sorry, 3", /^Noted\. Your next home: 3 bedrooms\. How many flights of stairs/, { want_beds_min: 3, want_beds_max: 3, home_beds: 2, want_stairs_max: null }],
    ["one flight", /Which areas would you move to\?/, { want_stairs_max: 1 }],
    ["Harbour", /What is the most rent you could pay\?$/, { want_areas: ["harbour"], home_area: "harbour" }],
    ["600", /Your card is ready/, { want_rent_max: 600, home_rent: 430 }],
    ["actually make that 650", /^Noted\. Your next home: up to £650 a month\./, { want_rent_max: 650, home_rent: 430 }],
  ]);
});

test("who pays by the week may say so, and the card holds the rent by the month", async () => {
  await talk(open(), [
    ["I live in a 1 bed flat in Harbour, ground floor, £98 a week", /1 bedroom, Harbour, no stairs, £425 a month \(£98 a week\)\. How many bedrooms do you need next\?$|^Saved 4 facts/, { home_rent: 425 }],
    ["up to £130", /^Noted\. Your next home: up to £563 a month \(£130 a week\)\./, { home_rent: 425, want_rent_max: 563 }],
    ["Actually my rent is £99.50 a week.", /^Noted\. Your home: £431 a month \(£99\.50 a week\)\./, { home_rent: 431, want_rent_max: 563 }],
  ]);
  await talk(await upTo.card(), [["£120 a week", /^Is that your rent now, or the most you could pay\? Say “My rent is £120 a week” or “Up to £120 a week”\./, { home_rent: 428, want_rent_max: 560 }]]);
});

test("the number of somebody's home may come at any time, and a question about a home is none", async () => {
  const notebook = await talk(open(), [
    ["I live in a 1 bed flat in Harbour, third floor, no lift, £428 a month. I need two bedrooms, up to £560, one flight at most", /Which areas would you move to\?/],
    ["anywhere", /Your card is ready/],
    ["What about HR-13?", /^- \*\*HR-13\*\*: not on any list that came in\.\n\nIf HR-13 is your own home, say “I live in HR-13”\./],
    ["I live in HR-12", /^Your home is HR-12\. Your card is ready\./],
    ["What about HR-13?", /^- \*\*HR-13\*\*: not on any list that came in\.\n\nYour card is ready/],
    ["My home is HR-14, sorry", /^Your home is HR-14\./],
  ]);
  assert.deepEqual([notebook.card.id, notebook.landlord.name], ["HR-14", "Harbour Row Homes"]);
  assert.deepEqual([notebook.card.home.beds, notebook.card.wants.rentMax], [1, 560]);
});

test("a slip about the home of today is put right in the home of today", async () => {
  await talk(await upTo.card(), [
    ["Sorry, I meant 2 bedrooms now not 1", /^Noted\. Your home: 2 bedrooms\./, { home_beds: 2, want_beds_min: 2, want_beds_max: 2 }],
    ["It's a studio now, sorry", /^Noted\. Your home: a studio\./, { home_beds: 0, want_beds_min: 2 }],
    ["between 2 and 4 bedrooms would be fine", /^Noted\. Your next home: 2 to 4 bedrooms\./, { home_beds: 0, want_beds_min: 2, want_beds_max: 4 }],
    ["£1,100", /Say “My rent is £1,100” or “Up to £1,100”\./, { home_rent: 428 }],
    ["Up to £1,100", /^Noted\. Your next home: up to £1100 a month\./, { want_rent_max: 1100 }],
  ]);
});

test("the rent that somebody pays and the most that they could pay stay apart", async () => {
  await talk(open(), [
    ["It's in Harbour and I pay 430 quid a month", /^Noted\. Your home: Harbour, £430 a month\./, { home_rent: 430 }],
    ["no more than 600", /^Noted\. Your next home: up to £600 a month\./, { home_rent: 430, want_rent_max: 600 }],
    ["actually make that 650", /^Noted\. Your next home: up to £650 a month\./, { home_rent: 430, want_rent_max: 650 }],
    ["my rent is wrong, it is 438", /^Noted\. Your home: £438 a month\./, { home_rent: 438, want_rent_max: 650 }],
  ]);
  const card = await upTo.card();
  await talk(card, [["620", /^Is that your rent now, or the most you could pay\? Say “My rent is £620” or “Up to £620”\./, { home_rent: 428, want_rent_max: 560 }]]);
});

test("an area that somebody turns down goes off their card, and the others stay", async () => {
  await talk(await upTo.card(), [
    ["not Harbour", /^Noted\. Your next home: Canalside or Ropewalks\./, { want_areas: ["canalside", "ropewalks"] }],
    ["I'd also take the Hill", /Canalside or Ropewalks or St Brigid's Hill/, { want_areas: ["canalside", "ropewalks", "hill"] }],
    ["Canalside is too far", /^Noted\. Your next home: Ropewalks or St Brigid's Hill\./],
    ["we'd rather not move to the Hill", /^Noted\. Your next home: Ropewalks\./],
    ["I don't like Ropewalks", /^Noted\. Your next home: no area yet\. Which areas would you move to\?/, { want_areas: null }],
    ["Millrace instead of Harbour", /^Noted\. Your next home: Millrace\./, { want_areas: ["millrace"] }],
    ["anywhere but the Hill", /^Noted\./, { want_areas: ["harbour", "ropewalks", "canalside", "millrace", "northgate"] }],
  ]);
});

test("whoever does not mind an area takes it as well as the others", async () => {
  await talk(open(), [
    ["I live in a 1 bed flat in Harbour, third floor, no lift, £428 a month. I need two bedrooms, one flight at most", /Which areas would you move to\?/],
    ["I don't mind", /^Noted\. Your next home: any area\./, { want_areas: [] }],
    ["we don't mind Harbour either", /^Noted\. Your next home: any area\./, { want_areas: [] }],
    ["only Canalside", /^Noted\. Your next home: Canalside\./, { want_areas: ["canalside"] }],
    ["We wouldn't mind moving to Millrace", /^Noted\. Your next home: Canalside or Millrace\./, { want_areas: ["canalside", "millrace"] }],
    ["yes", /^A number is enough\. What is the most rent you could pay\?$/],
  ]);
});

test("a reader's areas count when the visitor turns another one down", async () => {
  const notebook = open();
  notebook.hear("Vivo en Harbour, 1 dormitorio. not Harbour, algo junto al canal");
  notebook.saveCard([{ field: "home_area", value: "harbour", quote: "Vivo en Harbour" }, { field: "want_areas", value: "canalside", quote: "junto al canal" }]);
  assert.deepEqual(notebook.card.wants.areas, ["canalside"]);
  const other = open();
  other.hear("I live in Harbour. I need 2 beds, but not in Millrace.");
  other.saveCard([{ field: "home_area", value: "harbour", quote: "live in Harbour" }, { field: "want_areas", value: "harbour", quote: "Harbour" }]);
  assert.deepEqual([...other.card.wants.areas].sort(), ["canalside", "harbour", "hill", "northgate", "ropewalks"], "where they live now is no wish");
});

test("a rent stays by the month when the sentence goes on about a week", async () => {
  const notebook = await talk(await upTo.signed(), [["My rent is £428 and I can show the flat at the weekend.", /The ring still fits, so every yes still counts\./, { home_rent: 428 }]]);
  assert.ok(notebook.papers.sealed);
});

test("a wish that comes with a no is written on the card", async () => {
  await talk(await upTo.ring(), [["I don't like this ring, we need three bedrooms", /^Noted\. Your next home: 3 bedrooms\. All right, I set ring FNJV-K7XJ aside\./, { want_beds_min: 3 }]]);
  await talk(await upTo.ring(), [["Not this one. My rent is £440 now", /^Noted\. Your home: £440 a month\. All right, I set ring FNJV-K7XJ aside\./, { home_rent: 440 }]]);
  await talk(await upTo.ring(), [["I don't like the home in Canalside", /^All right, I set ring FNJV-K7XJ aside\./, { home_area: "harbour" }]]);
  await talk(await upTo.ring(), [["Something else in the Ropewalks", /^Noted\. Your next home: Ropewalks\. All right, I set ring FNJV-K7XJ aside\./, { home_area: "harbour" }]]);
  await talk(await upTo.ring(), [["Not this one, the rent of £505 is too much", /^All right, I set ring FNJV-K7XJ aside\./, { home_rent: 428, want_rent_max: 560 }]]);
  const notebook = await talk(await upTo.ring(), [["No, but someone else in my house has a dog", /./]]);
  assert.equal(notebook.aside.length, 0);
});

test("a pet that is gone does not move along, and a new one does", async () => {
  for (const words of ["we don't have a cat any more", "Actually the cat died, no pets", "the dog died", "I no longer have a cat", "we gave the cat away", "no pets"]) {
    await talk(await upTo.card(), [[words, /^Noted\. The move: without a pet\./, { want_pets: false }], ["we got a new cat", /^Noted\. The move: with a pet\./, { want_pets: true }], ["No.", /./, { want_pets: true }]]);
  }
});

test("“the same as now” takes the answer from the home that is on the card", async () => {
  await talk(open(), [
    ["We have two bedrooms in Millrace, first floor, £450", /How many bedrooms do you need next\?$/],
    ["the same", /^Noted\. Your next home: 2 bedrooms\./, { want_beds_min: 2 }],
    ["same as now", /Which areas would you move to\?/, { want_stairs_max: 1 }],
    ["same area", /^Noted\. Your next home: Millrace\. What is the most rent/, { want_areas: ["millrace"] }],
    ["same", /Your card is ready/, { want_rent_max: 450 }],
  ]);
});

test("a ring that somebody turns down stays away until they ask for it", async () => {
  const notebook = await talk(await upTo.ring(), [["ok show me another", /^All right, I set ring FNJV-K7XJ aside\..* 6 more handwritten notes could open a ring for you\. Shall I read them\?$/]]);
  assert.deepEqual([notebook.rings.length, notebook.aside.map((ring) => ring.code)], [0, ["FNJV-K7XJ"]]);
  assert.equal((await ask(notebook, "is there another ring?")).text.split("\n")[0], "No other ring is possible yet. You set FNJV-K7XJ aside.");
  assert.ok(await notebook.ringByCode("FNJV-K7XJ"), "it can still be put to everyone");
  await readNotes(notebook);
  const { do: step, code } = await notebook.next();
  assert.notEqual(`${step} ${code}`, "propose FNJV-K7XJ");
  assert.deepEqual(await ask(notebook, "Put ring FNJV-K7XJ to everyone"), { tools: ["go_between"], text: "Put ring FNJV-K7XJ to everyone." });
  notebook.takeBack(notebook.aside[0]);
  assert.deepEqual([notebook.rings.length > 0, notebook.aside.length], [true, 0]);
});

test("a mended ring that somebody set aside can still be put to everyone by its code", async () => {
  const notebook = await upTo.mended();
  const { do: step, ring, code } = await notebook.next();
  assert.deepEqual([step, code], ["propose", "VG6W-VC3B"]);
  notebook.setAside(ring, code);
  assert.deepEqual(notebook.aside.map((one) => one.code), [code]);
  const again = await notebook.ringByCode(code);
  assert.deepEqual([again?.homes, notebook.standing(again).length], [ring.homes, notebook.standing(ring).length], "the yeses still stand");
});

test("a question to a landlord that the visitor does not want can be offered again", async () => {
  const notebook = await upTo.no();
  await ask(notebook, "ask someone else");
  assert.deepEqual(notebook.unasked.map(({ question }) => question.home), ["SB-19"]);
  notebook.takeBack(notebook.unasked[0]);
  const { do: step, home } = await notebook.next();
  assert.deepEqual([step, home, notebook.unasked.length], ["ask", "SB-19", 0]);
});

test("after a change to the card another ring can go to the landlord, with a receipt of its own", async () => {
  const notebook = await upTo.handed();
  const first = notebook.receipt;
  assert.equal((await notebook.next()).do, "done");
  await talk(notebook, [["my rent is £440 now", /The ring that Harbour Row Homes has still says what your card said before, so tell them about it\./]]);
  assert.deepEqual([notebook.isHandedIn, notebook.receipt], [false, first], "the old receipt is still there to read");
  for (let turn = 0; turn < 8 && !notebook.papers?.sealed; turn += 1) {
    const { do: step, ring } = await notebook.next();
    if (step === "propose") await notebook.propose(ring);
    else await readNotes(notebook);
  }
  assert.notEqual(notebook.papers.code, first.code);
  assert.deepEqual([(await notebook.next()).do, notebook.step], ["hand_in", 5]);
  notebook.takeReceipt({ ...first, desk: "harbour_row", code: notebook.papers.code, reference: "HR-2026-NEW01" });
  assert.deepEqual([(await notebook.next()).do, notebook.receipt.reference], ["done", "HR-2026-NEW01"]);
});

test("one message turns one offer down, and the next message can turn down the next", async () => {
  const notebook = await upTo.no();
  notebook.hear("ask someone else");
  await notebook.stepForAgents("ask someone else");
  await notebook.stepForAgents("ask someone else");
  assert.deepEqual([...notebook.turnedDown.keys()], ["SB-19 stairs"]);
  await readNotes(notebook);
  const { do: step } = await notebook.next();
  await ask(notebook, "another one please");
  assert.equal(notebook.turnedDown.size, ["propose", "ask"].includes(step) ? 2 : 1);
});

test("a yes counts as long as the home and the move stay the same", async () => {
  const notebook = await upTo.signed();
  await talk(notebook, [
    ["actually we could go up to £600", /^Noted\. Your next home: up to £600 a month\. The ring still fits, so every yes still counts\. Everybody has said yes\. Shall I hand the ring in/],
    ["two flights would be ok", /The ring still fits, so every yes still counts\./],
  ]);
  assert.ok(notebook.papers.sealed);
  await talk(notebook, [["actually my rent is £500", /^Noted\. Your home: £500 a month\. The others said yes to what your card said before, so they have to be asked again\./]]);
  assert.equal(notebook.papers, null);

  const other = await upTo.signed();
  await talk(other, [["not Canalside", /they have to be asked again/]]);
  const moved = await upTo.signed();
  await talk(moved, [["we can only move in May", /they have to be asked again/]]);
  const done = await upTo.handed();
  await talk(done, [
    ["actually up to £600", /The ring still fits, so every yes still counts\. Harbour Row Homes has your ring under HR-/],
    ["my rent is £500 now", /The ring that Harbour Row Homes has still says what your card said before, so tell them about it\./],
  ]);
});

test("somebody whose landlord has no desk here hears how the ring gets there", async () => {
  for (const [says, why] of [
    ["My partner and I live in a 1 bed flat in Harbour, 2nd floor, no lift, 445 a month. We need two bedrooms in Canalside, Millrace or Ropewalks, one flight at most or a lift, max 580.", "I do not know your landlord"],
    [VISITORS.duartes.says, "Canal Quarter Tenants' Union takes in no rings"],
  ]) {
    const notebook = open();
    await tell(notebook, says);
    knock(notebook);
    for (let turn = 0; turn < 8 && !notebook.papers?.sealed; turn += 1) {
      const { do: step, ring } = await notebook.next();
      if (step === "propose") await notebook.propose(ring);
      else await readNotes(notebook);
    }
    const { do: step, say, papers, button } = await notebook.next();
    assert.deepEqual([step, papers, button], ["done", true, undefined]);
    assert.equal(say, `Everybody has said yes. ${why}, so you take this one to your landlord yourself. The others hand the same ring in to theirs. Open the papers to save, print or send them.`);
    const { ok, say: refused } = await use(notebook, "ready_papers");
    assert.deepEqual([ok, refused], [false, say], "an agent that tries to hand it in hears the same");
  }
});

test("a change that comes while the others are answering ends that round", async () => {
  const notebook = await upTo.ring();
  const { ring } = await notebook.next();
  notebook.pause = async () => { notebook.pause = async () => {}; notebook.setField("home_rent", "500"); };
  assert.equal((await notebook.propose(ring)).dropped, true);
  assert.equal(notebook.papers, null);
});
