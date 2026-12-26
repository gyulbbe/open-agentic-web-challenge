// Short talks in which a message depends on the ones before it: a slip put right, a wish taken
// back, an offer turned down, a card that changes after everybody has signed.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readField } from "../src/lib/swap-card.js";
import { VISITORS } from "../src/site/js/visitors.js";
import { ask, knock, landlords, open, readNotes, tell, upTo, use } from "./support/town.mjs";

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

test("a ring set aside comes back when somebody asks for it, and their reason is no new wish", async () => {
  const notebook = await talk(await upTo.ring(), [
    ["show me another one", /^All right, I set ring FNJV-K7XJ aside\. If you change your mind, say “I want that one back”\./],
    ["nah go back to the first one, harbour is better for me. ask them all", /^All right, ring FNJV-K7XJ is back on the table\. Ring FNJV-K7XJ is possible\./, { want_areas: ["canalside", "harbour", "ropewalks"] }],
  ]);
  assert.equal(notebook.aside.length, 0);
});

test("somebody takes back what they have just said, and hears why a ring no longer fits", async () => {
  await talk(await upTo.ring(), [
    ["at most £450", /^Noted\. Your next home: up to £450 a month\. Ring FNJV-K7XJ no longer fits, because CQ-05 costs £498 a month\./, { want_rent_max: 450 }],
    ["undo that", /^All right, I took that back\. Your next home: up to £560 a month\. Ring FNJV-K7XJ is possible\./, { want_rent_max: 560, home_rent: 428 }],
    ["no lifts please", /^Noted\. Your next home: no lift\. Ring FNJV-K7XJ no longer fits, because CQ-05 has a lift, and you want none\./],
    ["ok forget that, lifts are fine", /Ring FNJV-K7XJ is possible\./, { want_lift_ok: true }],
    ["Our flat has 2 bedrooms, not one", /Ring FNJV-K7XJ no longer fits, because SB-07 would not take your home as it is now\./, { home_beds: 2 }],
  ]);
  // Nothing is left to take back once something has followed from it.
  const notebook = await talk(await upTo.ring(), [["up to £570", /^Noted\./]]);
  await notebook.propose((await notebook.next()).ring);
  await ask(notebook, "undo that");
  assert.equal(readField(notebook.card, "want_rent_max"), 570);
});

test("“undo that” takes back what the message just before has changed, and nothing older", async () => {
  const notebook = await talk(await upTo.card(), [
    ["up to £600", /^Noted\. Your next home: up to £600 a month\./, { want_rent_max: 600 }],
    ["Is this legal?", /^\*\*England\.\*\*/],
    ["undo that", /^Nothing has gone out yet, so there is nothing to take back\./, { want_rent_max: 600, home_beds: 1, want_beds_min: 2 }],
    ["up to £650", /^Noted\./, { want_rent_max: 650 }],
    ["undo that", /^All right, I took that back\. Your next home: up to £600 a month\./, { want_rent_max: 600 }],
    ["undo that", /./, { want_rent_max: 600, home_beds: 1, want_beds_min: 2 }],
  ]);
  assert.equal(notebook.card.id, "HR-12");
});

test("a landlord named by mistake is taken back, and may be named again", async () => {
  const notebook = await talk(open(), [
    ["My landlord is Saint Brigid's Trust", /^All right, your landlord is Saint Brigid's Trust\./],
    ["undo that", /^All right, I took that back\./],
  ]);
  assert.equal(notebook.landlord, null);
  await talk(notebook, [["My landlord is Saint Brigid's Trust", /^All right, your landlord is Saint Brigid's Trust\./]]);
  assert.equal(notebook.landlord.name, "Saint Brigid's Trust");
});

test("a button does its step, whatever was typed before it", async () => {
  for (const words of ["another one", "undo that", "no thanks"]) {
    const notebook = await upTo.lists();
    await ask(notebook, words);
    const { message } = await notebook.next();
    // Nobody types the words of a button, so the notebook does not hear them.
    await notebook.stepForAgents(message);
    assert.equal(await notebook.shortAnswer(), "", words);
  }
});

test("a changed limit is put right in the limit, whatever stood there before", async () => {
  await talk(await upTo.ring(), [
    ["make it 700 at most", /^Noted\. Your next home: up to £700 a month\./, { want_rent_max: 700 }],
    ["ok forget that, back to 560", /^Noted\. Your next home: up to £560 a month\./, { want_rent_max: 560, home_rent: 428 }],
    ["up to 680", /./, { want_rent_max: 680 }],
    ["no i said 650 not 680", /^Noted\. Your next home: up to £650 a month\./, { want_rent_max: 650, home_rent: 428 }],
  ]);
});

test("a no to one more door leaves the ring that is there, and the ring can go to everyone without it", async () => {
  const extra = { ...landlords.millrace.about, key: "net_loft", name: "Net Loft Homes", prefix: "NL", url: "https://net-loft.example/", tool: "net_loft", takesRings: false };
  const notebook = await upTo.ring();
  notebook.addDesk({ ...extra });
  assert.deepEqual([(await notebook.next()).do, (await notebook.next()).ready], ["knock", "FNJV-K7XJ"]);
  assert.deepEqual(await ask(notebook, "put the ring to everyone"), { tools: ["go_between"], text: "Put ring FNJV-K7XJ to everyone." });
  await talk(notebook, [["not now", /^All right, I do not ask Net Loft Homes\. If you change your mind, say “Knock on the doors again”\. Ring FNJV-K7XJ is possible\./]]);
  assert.deepEqual([(await notebook.next()).do, notebook.doors.map(({ key }) => key)], ["propose", ["net_loft"]]);
  // Whoever is on the way to mend a ring is not sent to a new door first.
  const broken = await upTo.no();
  broken.addDesk({ ...extra });
  assert.equal((await broken.next()).do, "ask");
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
  await talk(notebook, [["actually my rent is £430", /^Noted\. Your home: £430 a month\. The others said yes to what your card said before, so they have to be asked again\./]]);
  assert.equal(notebook.papers, null);

  for (const [says, why] of [["actually my rent is £500", "SB-19 would not take your home as it is now"], ["not Canalside", "CQ-05 is in Canalside"], ["we can only move in November", "the others cannot move on your new dates"], ["at most £450", "CQ-05 costs £498 a month"]]) {
    const other = await upTo.signed();
    assert.ok((await ask(other, says)).text.includes(` Ring VG6W-VC3B no longer fits, because ${why}.`), says);
    assert.equal(other.papers, null);
  }
  const later = await upTo.signed();
  await talk(later, [["we can only move in May", /^Noted\. The move: from 1 May 2027, until 31 May 2027\. The others said yes to what your card said before, so they have to be asked again\. Ring \S+ is possible\./]]);
  const done = await upTo.handed();
  await talk(done, [
    ["actually up to £600", /The ring still fits, so every yes still counts\. Harbour Row Homes has your ring under HR-/],
    ["my rent is £500 now", /The ring that Harbour Row Homes has still says what your card said before, so tell them about it\./],
  ]);
});

/** Somebody's own story up to the ring that everybody has signed. */
async function signedBy(says) {
  const notebook = open();
  await tell(notebook, says);
  knock(notebook);
  for (let turn = 0; turn < 8 && !notebook.papers?.sealed; turn += 1) {
    const { do: step, ring } = await notebook.next();
    if (step === "propose") await notebook.propose(ring);
    else await readNotes(notebook);
  }
  return notebook;
}
const NO_NAMES = "My partner and I live in a 1 bed flat in Harbour, 2nd floor, no lift, 445 a month. We need two bedrooms in Canalside, Millrace or Ropewalks, one flight at most or a lift, max 580.";

test("somebody whose landlord has no desk here hears how the ring gets there", async () => {
  for (const [says, asks] of [
    [NO_NAMES, "Everybody has said yes. Who is your landlord? If it is Harbour Row Homes, Millrace Housing Co-op or Saint Brigid's Trust, I hand the ring in there. If not, open the papers and take them to your landlord yourself."],
    [VISITORS.duartes.says, "Everybody has said yes. Canal Quarter Tenants' Union takes in no rings, so you take this one to your landlord yourself. The others hand the same ring in to theirs. Open the papers to save, print or send them."],
  ]) {
    const notebook = await signedBy(says);
    const { do: step, say, papers, button } = await notebook.next();
    assert.deepEqual([step, papers, button, say], ["done", true, undefined, asks]);
    const { ok, say: refused } = await use(notebook, "ready_papers");
    assert.deepEqual([ok, refused], [false, say], "an agent that tries to hand it in hears the same");
  }
});

test("a home of one's own ends at the landlord's window too, once somebody says who that is", async () => {
  for (const [says, key] of [["my landlord is millrace co-op tho. can u send it to them", "millrace"], ["Harbour Row", "harbour_row"], ["the trust", "saint_brigids"]]) {
    const notebook = await signedBy(NO_NAMES);
    const { about } = landlords[key];
    assert.equal((await ask(notebook, says)).text, `All right, your landlord is ${about.name}. Everybody has said yes. Shall I hand the ring in to ${about.name}?`, says);
    assert.deepEqual([notebook.papers.sealed, notebook.card.home.area], [true, "harbour"], "the yeses still count, and Millrace is no area here");
    const check = await landlords[key].checkRing(notebook.signedRing(), notebook.papers.code);
    assert.ok(check.ok && check.unlisted.includes("NEW-01"), says);
    notebook.takeReceipt({ ...landlords[key].receiptFor(check), desk: key });
    assert.match((await notebook.next()).say, new RegExp(`^${about.name} has your ring under ${about.prefix}-`));
  }
  for (const says of ["none of those", "it's the council", "my landlord is private"]) assert.match((await ask(await signedBy(NO_NAMES), says)).text, /^Then open the papers|^(?=.*\bprivate\b)/i, says);
  // Before that, the page keeps it in mind.
  const early = await upTo.start();
  await talk(early, [["My landlord is Saint Brigid's Trust", /^All right, your landlord is Saint Brigid's Trust\. How many bedrooms does your home have now\?$/], ["who is my landlord?", /^Your landlord is Saint Brigid's Trust\./]]);
  assert.equal(early.landlord.name, "Saint Brigid's Trust");
  assert.equal((await upTo.card()).landlord.name, "Harbour Row Homes", "a number says it by itself");
});

test("a change that comes while the others are answering ends that round", async () => {
  const notebook = await upTo.ring();
  const { ring } = await notebook.next();
  notebook.pause = async () => { notebook.pause = async () => {}; notebook.setField("home_rent", "500"); };
  assert.equal((await notebook.propose(ring)).dropped, true);
  assert.equal(notebook.papers, null);
});
