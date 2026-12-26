// What happens when a visitor's provider refuses a request: a pause where that helps, and
// never a model that costs money without a click.

import { test } from "node:test";
import assert from "node:assert/strict";
import { paidOne, Patience, pauseBefore } from "../src/lib/assistant/provider.js";
import { ProviderHttpError } from "../vendor/agentic-web/runtime/provider-http-error.js";
import { API_KEY_PROVIDERS } from "../vendor/agentic-web/runtime/ui.js";

const refusal = (status, message, more = {}) => ProviderHttpError.fromReply(status, JSON.stringify({ error: { message, ...more } }), "https://models.example/v1");

test("the page waits as long as a provider asks for, and not longer than a message can wait", () => {
  const now = Date.UTC(2027, 0, 12);
  const reset = (seconds) => ({ metadata: { headers: { "X-RateLimit-Reset": String(now + seconds * 1000) } } });
  for (const [seconds, message, more] of [
    [22.5, "Rate limit reached for model `a` on tokens per minute (TPM): Limit 8000, Used 7000. Please try again in 22.5s. Visit our site."],
    [34.25, "You exceeded your current quota, please check your plan and billing details. Please retry in 34.25s."],
    [0.55, "Please try again in 550ms."], [20, "Try again in 20 seconds."], [60, "Please try again in 1m0s."], [5, "Please retry after 5 seconds"],
    [12, "Rate limit exceeded: free-models-per-min. ", reset(12)], [0, "Rate limit exceeded", reset(-3)],
  ]) assert.equal(pauseBefore(refusal(429, message, more), 0, now), seconds * 1000 + 500, message);
  assert.equal(pauseBefore(refusal(429, "Please try again in 6m0s."), 0), null);
  assert.equal(pauseBefore(refusal(429, "Rate limit exceeded: free-models-per-day. ", reset(7200)), 0, now), null);
  assert.equal(pauseBefore(refusal(429, "Please try again in 2s."), 3), null, "not for ever");
});

test("a provider that is busy for a moment gets two more tries, and a refusal for good gets none", () => {
  for (const status of [429, 503, 529]) assert.deepEqual([0, 1, 2].map((tries) => pauseBefore(refusal(status, "Overloaded"), tries)), [2000, 5000, null]);
  assert.deepEqual([0, 1].map((tries) => pauseBefore(refusal(500, "failed to parse the tool call"), tries)), [0, null]);
  const pool = { metadata: { raw: "a:free is temporarily rate-limited upstream. Please retry shortly.", limit_source: "upstream_provider_shared_pool" } };
  for (const error of [refusal(401, "Incorrect API key"), refusal(402, "Insufficient credits"), refusal(404, "No such model"), refusal(429, "You exceeded your current quota, please check your plan and billing details."), refusal(429, "Provider returned error", pool), new TypeError("Failed to fetch")]) {
    assert.equal(pauseBefore(error, 0), null, error.message);
  }
});

/** A model client that gives these answers one after the other. */
function client(...answers) {
  const llm = { asked: 0, heard: [], async chat() { llm.asked += 1; const next = answers.shift(); if (next instanceof Error) throw next; return next; } };
  new Patience((error, seconds) => llm.heard.push([error.status, seconds])).teach(llm);
  return llm;
}

test("all agents share one pause, and then go on", async () => {
  const llm = client(refusal(429, "Please try again in 100ms."), "one", "two");
  const first = llm.chat({});
  await new Promise((resolve) => { setTimeout(resolve, 50); });
  const second = llm.chat({});
  assert.equal(llm.asked, 1, "the other agent does not even ask");
  assert.deepEqual([...await Promise.all([first, second])].sort(), ["one", "two"]);
  assert.deepEqual(llm.heard, [[429, 1], [429, 1], [429, 0], [429, 0]]);
});

test("a server error is tried once more at once, and what stays refused comes through", async () => {
  assert.equal(await client(refusal(500, "no"), "hello").chat({}), "hello");
  await assert.rejects(client(refusal(500, "no"), refusal(500, "no")).chat({}), /HTTP 500/);
  const key = client(refusal(401, "no"), "hello");
  await assert.rejects(key.chat({}), /HTTP 401/);
  assert.equal(key.asked, 1);
});

test("a pause ends when the message does", async () => {
  const llm = client(refusal(429, "Please try again in 50s."), "too late");
  const message = new AbortController();
  const answer = llm.chat({ signal: message.signal });
  setTimeout(() => message.abort(new DOMException("90 seconds are over", "TimeoutError")), 20);
  await assert.rejects(answer, /90 seconds are over/);
  await assert.rejects(llm.chat({ signal: message.signal }), /90 seconds are over/);
  assert.equal(llm.asked, 1);
});

test("the paid model is named only where a free one was chosen, and with its price", () => {
  const openRouter = API_KEY_PROVIDERS.find((one) => one.name === "OpenRouter");
  assert.equal(`${paidOne(openRouter).name}:free`, openRouter.model);
  assert.match(paidOne(openRouter).why, /often refuses\. The paid google\/\S+ costs your account about 2 cents for a whole visit\.$/);
  assert.match(paidOne({ ...openRouter, model: "z-ai/glm-5.3:free" }).why, /The paid z-ai\/glm-5\.3 is charged to your account\.$/);
  for (const setup of [{}, { ...openRouter, model: "google/gemma-4-31b-it" }, { router: "https://models.example/v1", model: "a:free" }]) assert.equal(paidOne(setup), null);
});
