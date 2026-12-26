// A page here is a hundred small files, and hosts have bad moments. One lost file must not
// be the end of the page, of a visit or of a desk.

import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { get, getJson } from "../src/lib/get.js";
import { Visits } from "../src/lib/assistant/visits.js";

/** A host that gives these answers, one after the other. A text is a line that breaks. */
function host(t, ...answers) {
  const asked = [];
  t.mock.method(globalThis, "fetch", async (address) => {
    asked.push(String(address));
    const answer = answers.length > 1 ? answers.shift() : answers[0];
    if (typeof answer === "string") throw new TypeError(answer);
    return new Response(answer === 200 ? '{"homes":4}' : "no", { status: answer });
  });
  t.mock.method(globalThis, "setTimeout", (go) => { queueMicrotask(go); return 0; });
  return asked;
}

test("a busy host and a broken line get two more chances", async (t) => {
  const asked = host(t, 503, "Failed to fetch", 200);
  assert.deepEqual(await getJson("https://homes.example/one/homes.json"), { homes: 4 });
  assert.equal(asked.length, 3);
});

test("after three times it says which file is missing, and why", async (t) => {
  const asked = host(t, 503);
  await assert.rejects(get(new URL("https://homes.example/one/homes.json")), /^Error: homes\.json answered 503\.$/);
  assert.equal(asked.length, 3);
});

test("the excuse of a busy host does not keep the line busy", async (t) => {
  const busy = new Response("Too many visitors", { status: 503 });
  const answers = [busy, new Response("{}")];
  t.mock.method(globalThis, "fetch", async () => answers.shift());
  t.mock.method(globalThis, "setTimeout", (go) => { queueMicrotask(go); return 0; });
  await getJson("https://homes.example/one/homes.json");
  assert.equal(busy.bodyUsed, true);
});

test("a file that is not there is asked for once", async (t) => {
  const asked = host(t, 404);
  await assert.rejects(get("https://homes.example/desk.json"), /desk\.json answered 404/);
  assert.equal(asked.length, 1);
});

/** One load of a page with again.js on it. `tab` outlasts the load, as the storage of a tab does. */
function page(tab, { isOnline = true, sheet = { cssRules: ["body {}"] } } = {}) {
  class Element { setAttribute(name, value) { this[name] = value; } }
  class HTMLScriptElement extends Element {}
  class HTMLImageElement extends Element {}
  const heard = {};
  const said = [];
  const waits = [];
  const window = {
    HTMLScriptElement,
    addEventListener: (name, hear) => { (heard[name] ??= []).push(hear); },
    navigator: { onLine: isOnline },
    document: { createElement: () => new Element(), querySelectorAll: () => [{ sheet }], body: { prepend: ({ role, textContent }) => said.push([role, textContent]) } },
    location: { reload: () => { tab.loads += 1; } },
    setTimeout: (go, wait) => { waits.push(wait); go(); },
    Date,
  };
  Object.defineProperty(window, "sessionStorage", { get: () => { if (!tab.store) throw new Error("blocked"); return tab.store; } });
  vm.runInNewContext(readFileSync(new URL("../src/lib/again.js", import.meta.url), "utf8"), window);
  const lose = (Kind) => { for (const hear of heard.error) hear({ target: new Kind() }); };
  return { said, waits, script: () => lose(HTMLScriptElement), picture: () => lose(HTMLImageElement), module: (detail = null) => { for (const hear of heard["file-lost"]) hear({ detail }); } };
}

const newTab = () => {
  const kept = new Map();
  return { loads: 0, store: { getItem: (name) => kept.get(name) ?? null, setItem: (name, value) => kept.set(name, String(value)) } };
};

test("a page that has lost a script or its style loads itself again, three times in ten minutes at most", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 0, 13) });
  const tab = newTab();
  const waits = [];
  for (const sheet of [undefined, { cssRules: [] }, undefined]) { const one = page(tab, { sheet }); one[tab.loads ? "module" : "script"](); one.script(); waits.push(...one.waits); assert.deepEqual(one.said, []); }
  assert.equal(tab.loads, 3);
  assert.deepEqual(waits, [400, 1500, 4000]);
  const last = page(tab);
  last.script();
  assert.equal(tab.loads, 3);
  assert.deepEqual(last.said, [["alert", "A part of this page did not arrive. Please load the page again in a minute."]]);
  t.mock.timers.tick(600_000);
  page(tab).script();
  assert.equal(tab.loads, 4);
});

test("a host that will never send a file rightly is named, and the page does not load again", () => {
  const tab = newTab();
  const one = page(tab);
  one.module("This web server sends .mjs files with the wrong type.");
  assert.equal(tab.loads, 0);
  assert.deepEqual(one.said, [["alert", "This web server sends .mjs files with the wrong type."]]);
});

test("a lost picture is no reason to begin", () => {
  const tab = newTab();
  page(tab).picture();
  assert.equal(tab.loads, 0);
});

test("without a line or a place to count, the page says it at once", () => {
  for (const [tab, options] of [[newTab(), { isOnline: false }], [{ loads: 0, store: null }, {}]]) {
    const one = page(tab, options);
    one.script();
    assert.equal(tab.loads, 0);
    assert.equal(one.said.length, 1);
  }
});

test("a door that does not open is knocked on once more, and the visitor is asked once", async () => {
  const knocks = [];
  let sheets = 0;
  const visits = new Visits({ dialogs: { askVisits: async (asked) => { sheets += 1; return asked; } } });
  const engine = {
    trace: { spans: new Map([["s", { args: { request: "Your list, please." } }]]), note: () => {} },
    askVisitor: (ask) => ask(),
    _compile: async () => ({}),
    _makeCtx: () => ({ resolveRemote: async (ref) => { knocks.push(ref); if (ref.includes("closed") || knocks.length === 1) throw new Error("fetch 503"); return { invoke: async () => ({ result: { text: "Here it is." } }) }; } }),
  };
  visits.guard(engine);
  const context = engine._makeCtx({ network: { linkLabels: {} } });
  const session = await context.resolveRemote("https://homes.example/one/one_desk", [], "s");
  assert.equal((await session.invoke({ user_message: { text: "Your list, please." }, sly_data: {} }, {})).result.text, "Here it is.");
  assert.deepEqual([knocks.length, sheets], [2, 1]);
  await assert.rejects(context.resolveRemote("https://homes.example/closed/closed_desk", [], "s"), /could not be asked. fetch 503/);
  assert.deepEqual([knocks.length, sheets], [4, 2]);
});
