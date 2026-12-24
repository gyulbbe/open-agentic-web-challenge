// The page's notebook, taken through the whole story without a page, a model or a network.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Notebook } from "../src/site/js/notebook.js";
import { VISITORS } from "../src/site/js/visitors.js";
import { asArguments, asWholeNote, readPlainly } from "../src/site/js/plain-reader.js";
import { actionsFor } from "../src/site/site-actions.js";
import { boardCard } from "../src/lib/town-story.js";
import { packLink, ringCode, unpackLink, checkPapers } from "../src/lib/ring-terms.js";
import { Desk } from "../src/desk-kit/template/desk-data.js";
import { checkSchema, validateData } from "../vendor/agentic-web/runtime/actions.js";

const read = (file) => JSON.parse(readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8"));
const board = read("desks/canal-quarter/cards.json");
const answers = Object.fromEntries(board.map((card) => [card.id, card]));
const landlords = Object.fromEntries(["harbour-row", "millrace", "saint-brigids", "canal-quarter"].map((folder) => {
  const about = read(`desks/${folder}/desk.json`);
  const homes = folder === "canal-quarter" ? board.map(boardCard) : read(`desks/${folder}/homes.json`);
  return [about.key, new Desk(about, homes, folder === "canal-quarter" ? {} : read(`desks/${folder}/flex.json`))];
}));
const desks = Object.fromEntries(Object.entries(landlords).map(([key, { about }]) => [key, { ...about, url: `https://${key.replaceAll("_", "-")}.example/`, tool: key }]));
const areas = Object.assign({}, ...Object.values(landlords).map(({ about }) => about.areas));

const open = () => new Notebook({ desks, areas, cast: read("site/data/cast.json"), pause: async () => {} });

/** Use one of the page's actions the way the runtime does: check the input, then run it. */
const use = async (notebook, name, args = {}, context = {}) => {
  const action = actionsFor(notebook, read("site/data/swap-law.json")).find((one) => one.name === name);
  checkSchema(action.inputSchema);
  validateData(action.inputSchema, args);
  return action.execute(args, context);
};
const tell = (notebook, text) => { notebook.hear(text); return use(notebook, "save_card", asArguments(readPlainly(text))); };
const knock = (notebook) => { for (const [key, desk] of Object.entries(landlords)) assert.ok(notebook.takeList(key, desk.publicList())); };
const readNotes = async (notebook) => {
  for (let i = 0; i < 6 && notebook.notesToRead().length && !notebook.rings.length; i += 1) {
    let { note } = await use(notebook, "take_note");
    while (note) {
      const { facts, warnings = [] } = answers[note.card];
      ({ note } = await use(notebook, "file_note", { card: note.card, ...asWholeNote(facts.map(([field, value, quote]) => ({ field, value, quote }))), ...Object.fromEntries(warnings.map(([kind, words]) => [kind, { words, value: "yes" }])) }));
    }
  }
};

test("Maya's whole story, step by step", async () => {
  const notebook = open();
  notebook.begin("maya");
  assert.equal((await notebook.next()).do, "card");
  assert.deepEqual((await tell(notebook, VISITORS.maya.says)).left_out, []);
  assert.equal((await notebook.next()).do, "knock");

  knock(notebook);
  assert.equal(notebook.homesSeen, 154);
  assert.equal(notebook.rings.length, 0, "no ring closes on the lists alone");
  assert.equal((await notebook.next()).do, "read");

  await readNotes(notebook);
  assert.equal(notebook.notes.get("CQ-11").state, "aside", "the note that asks for money is set aside");
  const first = await notebook.next();
  assert.equal(first.do, "propose");
  assert.deepEqual([...first.ring.homes].sort(), ["CQ-05", "HR-12", "MC-08", "SB-07"]);

  const broken = await notebook.propose(await notebook.ringByCode(first.code));
  assert.equal(broken.broken, true);
  assert.equal(broken.answers.get("SB-07").state, "no");
  assert.equal(notebook.signedRing(), null);

  const ask = await notebook.next();
  assert.equal(ask.do, "ask");
  assert.equal(ask.home, "SB-19");
  assert.equal(ask.text, "Would SB-19 take HR-12: 4 flights of stairs, no lift, 1 bedroom, Harbour, £428, pets allowed?");
  const { sly_data: sent } = landlords.saint_brigids.askHousehold({ home: "SB-19", beds: 1, stairs: 4, lift: false, area: "Harbour", rent: 428, pets: true });
  assert.ok(notebook.useAnswer(sent.desk_answer));

  const again = await notebook.next();
  assert.equal(again.do, "propose");
  assert.match(again.say, /2 earlier yeses still stand/);
  const sealed = await notebook.propose(again.ring);
  assert.equal(sealed.sealed, true);
  assert.equal([...sealed.answers.values()].filter((one) => one.kept).length, 2);

  const papers = notebook.signedRing();
  assert.equal((await landlords.harbour_row.checkRing(papers, sealed.code)).ok, true);
  assert.doesNotMatch(JSON.stringify(papers), /Maya|Duarte|Walter|Noor/, "no names leave the page");
  assert.equal((await notebook.next()).do, "hand_in");
  notebook.takeReceipt({ reference: "HR-2027-ABCDE", name: "Harbour Row Homes", received: "2027-01-05" });
  assert.equal((await notebook.next()).do, "done");
  assert.equal(notebook.step, 5);
});

test("a changed ring is refused by the landlord", async () => {
  const notebook = open();
  await tell(notebook, VISITORS.noor.says);
  knock(notebook);
  await readNotes(notebook);
  const ring = notebook.rings.find((one) => one.homes.every((id) => !notebook.actor(id).no));
  if (!ring) return;
  await notebook.propose(ring);
  const papers = notebook.signedRing();
  const code = await ringCode(papers.ring);
  assert.equal((await landlords.saint_brigids.checkRing(papers, code)).ok, true);
  const later = structuredClone(papers);
  later.ring.window.to = "2027-12-31";
  assert.match((await landlords.saint_brigids.checkRing(later, code)).reason, /papers are for ring/);
  const missing = structuredClone(papers);
  missing.yeses.pop();
  assert.match((await landlords.saint_brigids.checkRing(missing, code)).reason, /Not everybody has said yes/);
});

for (const [key, { home, says }] of Object.entries(VISITORS)) {
  test(`${key} gets from the first words to a ring`, async () => {
    const notebook = open();
    notebook.begin(key);
    await tell(notebook, says);
    assert.equal(notebook.card.id, home);
    assert.deepEqual(notebook.gaps(), []);
    knock(notebook);
    await readNotes(notebook);
    assert.ok(notebook.rings.length > 0 || notebook.question, "something can be done");
  });
}

test("facts that the visitor did not say are dropped", () => {
  const notebook = open();
  notebook.hear("I live in a two bedroom flat in Harbour.");
  const { kept, dropped, number } = notebook.saveCard([{ field: "home_beds", value: "2", quote: "two bedroom" }, { field: "home_rent", value: "500", quote: "£500 a month" }], "HR-12");
  assert.deepEqual([kept.length, dropped.length, number], [1, 1, ""]);
  assert.equal(notebook.card.home.rent, null);
  assert.equal(notebook.card.id, "YOU");
});

test("a ring link carries the ring and nothing about people", async () => {
  const notebook = open();
  await tell(notebook, VISITORS.maya.says);
  knock(notebook);
  await readNotes(notebook);
  const data = notebook.ringForLink();
  const link = await packLink(data);
  assert.ok(link.length < 1500, `the link has ${link.length} letters`);
  assert.deepEqual(await unpackLink(link), JSON.parse(JSON.stringify(data)));
  const checked = await checkPapers({ ring: data.ring, yeses: [] });
  assert.deepEqual(checked.problems, []);
  assert.equal(checked.missing.length, 4);
});

test("a desk can list its own homes only", async () => {
  const notebook = open();
  await tell(notebook, VISITORS.maya.says);
  const list = landlords.millrace.publicList();
  const row = list.table.rows[0].slice();
  row[0] = "SB-19";
  assert.ok(notebook.takeList("millrace", { ...list, table: { ...list.table, rows: [...list.table.rows, row] } }));
  assert.equal(notebook.lists.get("millrace").homes.length, landlords.millrace.homes.length);
  assert.equal(notebook.takeList("saint_brigids", list), false, "one desk cannot answer for another");
});

test("a note adds to what the list says and changes none of it", async () => {
  const notebook = open();
  await tell(notebook, VISITORS.maya.says);
  knock(notebook);
  notebook.fileNote("CQ-03", [{ field: "home_area", value: "hill", quote: "the Hill" }, { field: "home_rent", value: "489", quote: "£489 a month" }], []);
  const { home } = notebook.finder.card("CQ-03");
  assert.deepEqual([home.area, home.rent], ["harbour", 489]);
});

test("a lift to the door means no stairs, whatever floor it is", async () => {
  const notebook = open();
  await tell(notebook, "I live on the third floor with a lift.");
  notebook.saveCard([{ field: "home_stairs", value: "3", quote: "third floor" }]);
  assert.deepEqual([notebook.card.home.stairs, notebook.card.home.lift], [0, true]);
});

test("the page's line names the tool and the language", async () => {
  const notebook = open();
  const says = VISITORS.maya.says;
  assert.match(await notebook.stepForAgents(says), /^The visitor describes their home.*website_save_card.*repeat all its sentences\.$/);
  assert.match(await notebook.stepForAgents("Can you tell me what this page is for, and whether it costs anything?"), /^Call one tool.*If the visitor says anything about their home/);
  await tell(notebook, says);
  assert.match(await notebook.stepForAgents("Yes."), /^Call one tool, and then repeat all its sentences\. .*call door_knocker with this request/);
  notebook.hear("Ja, bitte frag sie nach ihren Listen.");
  assert.match(await notebook.stepForAgents("Ja, bitte frag sie nach ihren Listen."), /into German\. Write German only\. .*door_knocker/);
});
