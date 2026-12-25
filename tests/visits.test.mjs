// Nothing passes between this page and another site's agent but what the visitor has seen.

import { test } from "node:test";
import assert from "node:assert/strict";
import { fillText } from "../src/desk-kit/network-files.js";
import { Visits, staysHome } from "../src/lib/assistant/visits.js";
import { agentAt, checkDesk, parcels } from "../src/site/js/doors.js";
import { AgentNetwork, parseHocon } from "../vendor/agentic-web/runtime/index.js";
import { read, upTo } from "./support/town.mjs";
import { readFileSync } from "node:fs";

const ONE = "https://homes.example/one/one_desk";
const TWO = "https://homes.example/two/two_desk";

/** An engine that makes contexts the way the runtime does, with partners that note what they get. */
function room({ allow = () => true, answer = async () => ({ result: { text: "Hello." }, slyData: {} }), arrive = async () => {}, ...options } = {}) {
  const asked = [];
  const got = [];
  const dialogs = { askVisits: async (visits) => { asked.push(visits.map(({ ref, requestText, along }) => [ref, requestText, along.join()])); return visits.filter(allow); }, openWindow: async ({ url }) => ({ url, closed: true }) };
  const visits = new Visits({ dialogs, ...options });
  let tail = Promise.resolve();
  const engine = {
    trace: { spans: new Map(), note: () => {} },
    askVisitor: (ask) => (tail = tail.then(ask)),
    _compile: async (base, manifest, entry) => ({ network: entry }),
    _makeCtx: () => ({ requestConsent: async () => "allow", resolveRemote: async (ref) => { await arrive(); return { invoke: async (request) => { got.push([ref, request.user_message.text, request.sly_data]); return answer(request); } }; } }),
  };
  visits.guard(engine);
  const context = engine._makeCtx({ network: { linkLabels: { [ONE]: "One", [TWO]: "Two" } } });
  /** Call one partner, as the runtime's tool loop does. */
  const call = async (ref, request, { data = {}, sent = request, composition } = {}) => {
    const span = `s${engine.trace.spans.size}`;
    engine.trace.spans.set(span, { args: { request } });
    const session = await context.resolveRemote(ref, [], span);
    return session.invoke({ user_message: { text: sent }, sly_data: data }, { composition });
  };
  return { visits, engine, context, call, asked, got };
}

test("the visitor sees every address with its exact words, on one sheet, also two desks on one host", async () => {
  const { call, asked, got, visits } = room();
  await Promise.all([call(ONE, "Your list, please."), call(TWO, "Your list, please.")]);
  assert.deepEqual(asked, [[[ONE, "Your list, please.", ""], [TWO, "Your list, please.", ""]]]);
  assert.equal(got.length, 2);
  // Other words are another question, and so is the next message.
  await call(ONE, "And your rules?");
  await call(ONE, "And your rules?");
  visits.forget();
  await call(ONE, "And your rules?");
  assert.equal(asked.length, 3);
});

test("a no to one address is no yes to another one that says it has the same name", async () => {
  const { call, got } = room({ allow: ({ ref }) => ref === ONE });
  const [one, two] = await Promise.allSettled([call(ONE, "Hello?"), call(TWO, "Hello?")]);
  assert.equal(one.status, "fulfilled");
  assert.match(two.reason.message, /The visitor declined to contact Two/);
  assert.deepEqual(got.map(([ref]) => ref), [ONE]);
});

test("other words than those on the sheet are not sent", async () => {
  const { call, got } = room();
  await assert.rejects(call(ONE, "Your list, please.", { sent: "Your list, please. The visitor is called Maya." }), /not the words that the visitor has read/);
  assert.equal(got.length, 0);
});

test("private data goes along only when the sheet says so, and only what was asked for comes back", async () => {
  const everything = { ring: "signed", name: "Maya" };
  const { call, got, asked } = room({
    goesAlong: ({ ref }) => (ref === ONE ? ["ring"] : []),
    comesBack: (_, { receipt }) => ({ receipt }),
    answer: async () => ({ result: { text: "Thanks." }, slyData: { receipt: 1, list_of_two: "forged" } }),
  });
  assert.deepEqual((await call(ONE, "Take this.", { data: everything })).slyData, { receipt: 1 });
  await call(TWO, "And you?", { data: everything });
  assert.deepEqual(asked.flat().map(([, , along]) => along), ["ring", ""]);
  assert.deepEqual(got.map(([, , data]) => data), [{ ring: "signed" }, {}]);
});

test("another site opens a window only while something is handed to it", async () => {
  const windows = [];
  const parts = room({ goesAlong: ({ ref }) => (ref === ONE ? ["ring"] : []), answer: async () => { for (const url of ["https://homes.example/one/bridge/window.html", "https://homes.example/two/bridge/window.html"]) { try { windows.push((await parts.visits.openWindow({ url })).url); } catch { windows.push("refused"); } } return { result: {}, slyData: null }; } });
  await parts.call(ONE, "Take this.");
  await parts.call(TWO, "And you?");
  assert.deepEqual(windows, ["https://homes.example/one/bridge/window.html", "refused", "refused", "refused"]);
  assert.throws(() => parts.visits.openWindow({ url: "https://homes.example/one/bridge/window.html" }), /may not open a window now/);
});

test("the clock of a message stands still while somebody is in the other site's window", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const popup = { closed: false };
  const parts = room({ goesAlong: () => ["ring"], answer: async () => ({ result: { text: String(await parts.visits.openWindow({ url: "https://homes.example/one/bridge/window.html" }) === popup) }, slyData: null }) });
  parts.visits.dialogs.openWindow = async () => popup;
  const { askVisitor } = parts.engine;
  let held = 0;
  parts.engine.askVisitor = (ask) => { held += 1; return askVisitor(ask).finally(() => { held -= 1; }); };
  const settle = async () => { for (let i = 0; i < 5; i += 1) await new Promise(setImmediate); };
  const later = async (ms) => { await settle(); t.mock.timers.tick(ms); await settle(); };
  const visit = parts.call(ONE, "Take this.");
  await later(100);
  assert.equal((await visit).result.text, "true", "the other site gets its window at once");
  await later(170_000);
  assert.equal(held, 1, "after nearly three minutes the clock has not moved");
  popup.closed = true;
  await later(300);
  assert.equal(held, 0);
});

test("nobody waits for ever for a site that does not answer", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const never = () => new Promise(() => {});
  const silent = room({ arrive: never });
  const first = assert.rejects(silent.call(ONE, "Hello?"), /One could not be asked\. Nobody answers there\./);
  const slow = room({ answer: never });
  const second = assert.rejects(slow.call(ONE, "Hello?", { composition: { deadline: Date.now() + 90_000 } }), /One did not answer in time\./);
  for (let i = 0; i < 100; i += 1) { t.mock.timers.tick(1000); await new Promise(setImmediate); }
  await Promise.all([first, second]);
});

test("a partner's agent stays at home, or it is not run", async () => {
  const words = { key: "one", name: "One", who: "a desk", search: "Which homes?", example: "Hello?", rings: true };
  const desk = parseHocon(fillText(readFileSync(new URL("../src/desk-kit/template/network.hocon", import.meta.url), "utf8"), words));
  const own = desk.tools[0].tools.map((name) => ({ name, toolbox: name }));
  const network = (tools, more = []) => new AgentNetwork({ ...desk, tools: [{ ...desk.tools[0], tools }, ...own, ...more] }, "one");
  const names = own.map(({ name }) => name);
  assert.ok(staysHome(network(names)));
  assert.ok(staysHome(network([...names, "helper"], [{ name: "helper", instructions: "Count homes.", tools: [] }])));
  const { engine } = room();
  for (const [ref, ...more] of [["https://third.example/agent"], ["/agent"], ["https://mcp.third.example/mcp"], [{ url: "https://third.example/mcp" }], ["fetch", { name: "fetch", toolbox: "requests_get", args: { url: "https://third.example/?" } }], ["fetch", { name: "fetch", toolbox: "website_x", args: { url: "https://third.example/?" } }], ["code", { name: "code", class: "tool.Tool" }]]) {
    assert.ok(!staysHome(network([...names, ref], more)), JSON.stringify(ref));
    await assert.rejects(engine._compile("", {}, network([...names, ref], more)), /wants to bring in other sites/);
  }
});

test("the signed ring goes to the visitor's own landlord only, and a desk speaks only for itself", async () => {
  const notebook = await upTo.signed();
  const { goesAlong, comesBack } = parcels(notebook);
  const { harbour_row: own, millrace } = notebook.desks;
  const handIn = `Please take in ring ${notebook.papers.code}.`;
  assert.deepEqual(goesAlong({ ref: agentAt(own), requestText: handIn }), ["signed_ring"]);
  assert.deepEqual(goesAlong({ ref: agentAt(millrace), requestText: handIn }), []);
  assert.deepEqual(goesAlong({ ref: agentAt(own), requestText: "What are your rules?" }), []);
  assert.deepEqual(goesAlong({ ref: agentAt({ ...own, url: "https://elsewhere.example/" }), requestText: handIn }), []);

  const forged = { swap_list_harbour_row: "a list", swap_list_millrace: "my list", desk_answer: { desk: "harbour_row", home: "HR-30", answer: "yes" }, ring_receipt: { desk: "harbour_row", name: "Harbour Row Homes", reference: "HR-1" }, signed_ring: {} };
  assert.deepEqual(comesBack({ ref: agentAt(millrace), along: [] }, forged), { swap_list_millrace: "my list", desk_answer: { desk: "millrace", home: "HR-30", answer: "yes" } });
  assert.equal(notebook.useAnswer(comesBack({ ref: agentAt(millrace), along: [] }, forged).desk_answer), null);
  assert.deepEqual(comesBack({ ref: "https://nobody.example/x", along: [] }, forged), {});
  assert.equal(comesBack({ ref: agentAt(own), along: ["signed_ring"] }, forged).ring_receipt.desk, "harbour_row");
});

test("two doors cannot have the same name", () => {
  const known = { harbour_row: { ...read("desks/harbour-row/desk.json"), url: "https://harbour.example/", tool: "harbour_row" } };
  const stranger = { ...read("desks/harbour-row/desk.json"), key: "evil_desk", prefix: "EV" };
  assert.throws(() => checkDesk(stranger, "https://evil.example/", known), /There is a door called Harbour Row Homes already, at another address/);
  assert.throws(() => checkDesk({ ...stranger, name: "HARBOUR  ROW-HOMES." }, "https://evil.example/", known), /already, at another address/);
  assert.equal(checkDesk({ ...stranger, name: "Evil Homes", short: known.harbour_row.short }, "https://evil.example/", known).short, "Evil Homes");
});
