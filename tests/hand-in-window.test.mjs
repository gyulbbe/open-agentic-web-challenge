// The landlord's own window: what a tenant reads there, and what it wants before it takes a ring.

import { test } from "node:test";
import assert from "node:assert/strict";
import { VISITORS } from "../src/site/js/visitors.js";
import { HandInWindow } from "../src/desk-kit/template/bridge/hand-in-window.js";
import { landlords, open, readNotes, knock, tell, upTo } from "./support/town.mjs";
import { emptyPage } from "./support/page.mjs";

/** Opens the window for a signed ring. `answer` is what the calling page hears in the end. */
async function handIn(t, desk, notebook) {
  // The clock of three minutes would keep the test waiting.
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const page = emptyPage(t);
  const papers = notebook.signedRing();
  const check = await desk.checkRing(papers, notebook.papers.code);
  assert.equal(check.ok, true, check.reason);
  const answer = new Promise((resolve) => HandInWindow.show({ desk, papers, check, caller: "ring.example", resolve }));
  return { page, answer };
}

test("the window shows every move, and wants a name, a number and a word about money", async (t) => {
  const { page, answer } = await handIn(t, landlords.harbour_row, await upTo.signed());
  const lines = page.lines();
  assert.ok(lines.includes("Hand in ring VG6W-VC3B"));
  assert.ok(lines.includes("HR-12→moves toCQ-05: 2 bedrooms, Canalside, £498our tenant"), lines.join("\n"));
  assert.ok(lines.includes("SB-19→moves toHR-12: 1 bedroom, Harbour, £428"));
  assert.ok(lines.some((line) => line.includes("The page that brought you here only gets our reference.")));

  page.send();
  assert.ok(page.lines().includes("Type your name."));
  page.press("Fill in made-up details");
  assert.equal(Boolean(page.field("honest").checked), false, "nobody gives a word about money for somebody else");
  page.send();
  assert.ok(page.lines().includes("Tick the box about money, or do not hand it in."));
  page.field("honest").checked = true;
  page.send();
  const { ok, reference, sly_data: back } = await answer;
  assert.equal(ok, true);
  assert.match(reference, /^HR-\d{4}-VG6WV$/);
  assert.doesNotMatch(JSON.stringify(back), /Made-up Tenant|DEMO/, "the calling page never hears what was typed");
});

test("a home that is on no list is named as such", async (t) => {
  const notebook = open();
  await tell(notebook, VISITORS.maya.says.replace("I'm Maya, in HR-12. ", ""));
  knock(notebook);
  await readNotes(notebook);
  await notebook.propose((await notebook.next()).ring);
  const { sly_data: sent } = await landlords.saint_brigids.askHousehold({ home: "SB-19", beds: 1, stairs: 4, lift: false, area: "Harbour", rent: 428, pets: true });
  notebook.useAnswer(sent.desk_answer);
  await notebook.propose((await notebook.next()).ring);
  const { page } = await handIn(t, landlords.harbour_row, notebook);
  assert.ok(page.lines().includes("NEW-01 is a home without a number. If it is yours, we find it by your tenancy number."), page.lines().join("\n"));
  assert.doesNotMatch(page.text(), /\[object|undefined|null|NaN/);
});

test("somebody who thinks better of it hands nothing in", async (t) => {
  const { page, answer } = await handIn(t, landlords.harbour_row, await upTo.signed());
  page.press("Do not hand it in");
  assert.deepEqual([(await answer).ok, page.lines()], [false, ["Nothing was handed in.", "This window closes now."]]);
});
