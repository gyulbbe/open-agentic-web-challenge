// A visitor's key may be found only where the visitor wants it.

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { KeyStore } from "../src/lib/assistant/key-store.js";
import { findLocal, SettingsDialog } from "../src/lib/assistant/settings-dialog.js";
import { upsertByokProfile, saveTabByokSetup } from "../vendor/agentic-web/runtime/byok.js";
import { emptyPage } from "./support/page.mjs";

/** The browser's own places to keep something. The cookie goes to every server on localhost. */
class Shelf extends Map { getItem(name) { return this.get(name) ?? null; } setItem(name, value) { this.set(name, String(value)); } removeItem(name) { this.delete(name); } }
const cookies = new Map();
globalThis.location = new URL("http://localhost:4100/");
globalThis.document = {
  get cookie() { return [...cookies].map((one) => one.join("=")).join("; "); },
  set cookie(text) { const [pair, ...rest] = text.split("; "); const [name, value] = pair.split("="); if (rest.includes("Max-Age=0")) cookies.delete(name); else cookies.set(name, value); },
};
beforeEach(() => { globalThis.localStorage = new Shelf(); globalThis.sessionStorage = new Shelf(); cookies.clear(); });

const setup = { key: "gsk_test", router: "https://api.groq.com/openai/v1", model: "some-model" };
const none = { key: "", router: "", model: "" };
const inBrowser = () => JSON.stringify([...localStorage]).includes("gsk_test") || document.cookie.includes("gsk_test");
/** The same browser in a new tab. */
const newTab = () => { globalThis.sessionStorage = new Shelf(); };
/** What the runtime does when a sign-in at a provider is finished. */
const signIn = () => { const { profile } = upsertByokProfile({ name: "OpenRouter", ...setup }); saveTabByokSetup(profile); };

test("a key stays in the tab, and in the browser only when the visitor asks for it", () => {
  KeyStore.save(setup, false);
  assert.deepEqual([KeyStore.load(), KeyStore.isKept, inBrowser()], [setup, false, false]);
  newTab();
  assert.deepEqual(KeyStore.load(), none);

  KeyStore.save(setup, true);
  newTab();
  assert.deepEqual([KeyStore.load(), KeyStore.isKept], [setup, true]);
});

test("a kept key is never in a cookie, which every local server would receive", () => {
  KeyStore.save(setup, true);
  assert.equal(document.cookie, "");
});

test("the key of a sign-in follows the visitor's choice too", () => {
  KeyStore.choose(false);
  signIn();
  assert.ok(inBrowser() && document.cookie, "the runtime itself keeps it");
  KeyStore.settle();
  assert.deepEqual([KeyStore.load(), KeyStore.isKept, inBrowser()], [setup, false, false]);

  KeyStore.choose(true);
  signIn();
  KeyStore.settle();
  assert.deepEqual([KeyStore.isKept, document.cookie], [true, ""]);
});

test("another key takes the place of the kept one, and forgetting leaves nothing behind", () => {
  KeyStore.save(setup, true);
  KeyStore.save({ ...setup, key: "another" }, false);
  assert.ok(!inBrowser());
  KeyStore.save(setup, true);
  signIn();
  KeyStore.forget();
  assert.deepEqual([KeyStore.load(), KeyStore.isKept, inBrowser()], [none, false, false]);
  newTab();
  assert.deepEqual(KeyStore.load(), none);
});

test("a key without its provider's address is not used", () => {
  saveTabByokSetup({ key: "gsk_test", router: "", model: "" });
  assert.deepEqual(KeyStore.load(), none);
});

test("a model on the visitor's own computer is found by itself, without a key", async () => {
  const asked = [];
  const only = (address, ids) => async (url) => {
    asked.push(url);
    if (!url.startsWith(address)) throw new TypeError("Failed to fetch");
    return { json: async () => ({ data: ids.map((id) => ({ id })) }) };
  };
  assert.deepEqual(await findLocal(only("http://localhost:1234", ["qwen3-4b", "nomic-embed-text"])), { name: "LM Studio", router: "http://localhost:1234/v1", models: ["qwen3-4b"] });
  assert.equal((await findLocal(only("http://localhost:11434", ["gemma3:4b"]))).name, "Ollama");
  assert.equal(await findLocal(only("nowhere", [])), null);
  assert.ok(asked.every((url) => new URL(url).hostname === "localhost"), "it looks nowhere else");
});

/** What the dialog hands over when somebody has pasted a key, done what `then` does and saved. */
async function saved(t, key, then) {
  const page = emptyPage(t);
  t.mock.method(globalThis, "fetch", async (url) => {
    if (!url.startsWith("http://localhost:11434")) throw new TypeError("Failed to fetch");
    return { json: async () => ({ data: [{ id: "qwen3" }] }) };
  });
  let chosen;
  const room = { isDemo: true, setup: {}, useOwnModel: async (one) => { chosen = one; } };
  new SettingsDialog(room, { siteName: "Round the Houses" }).open();
  page.type("Or paste a key", key);
  await then?.(page);
  await page.press("Save and use this model");
  return chosen;
}

test("a pasted key goes to the provider that it belongs to", async (t) => {
  const { key, router } = await saved(t, "sk-or-v1-0123456789abcdef");
  assert.deepEqual([key, new URL(router).hostname], ["sk-or-v1-0123456789abcdef", "openrouter.ai"]);
});

test("a pasted key does not go along to a model on the visitor's own computer", async (t) => {
  const { key, router, model } = await saved(t, "sk-or-v1-0123456789abcdef", (page) => page.press("Use a model on this computer"));
  assert.deepEqual([key, router, model], ["local", "http://localhost:11434/v1", "qwen3"]);
});
