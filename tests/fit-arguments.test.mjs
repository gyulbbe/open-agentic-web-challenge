// A slip in how a value is written must not cost a small model its whole tool call, and
// nothing that changes the meaning may pass.

import { test } from "node:test";
import assert from "node:assert/strict";
import { fit, fitCalls } from "../src/lib/assistant/fit-arguments.js";
import { validateData } from "../vendor/agentic-web/runtime/actions.js";

const text = { type: "string" };
const schema = {
  type: "object", additionalProperties: false, required: ["card", "beds"],
  properties: { card: text, beds: { type: "object", additionalProperties: false, required: ["words", "value"], properties: { words: text, value: text } }, stairs: { type: "integer" }, lift: { type: "boolean" }, homes: { type: "array", items: text }, about: { type: "string", enum: ["ring", "money"] } },
};

test("slips are put right, and the runtime then takes the call", () => {
  const given = { card: "CQ-05", beds: { words: "dois quartos", value: 2 }, stairs: "3", lift: "no", homes: "MC-08", about: "money", language: "Portuguese" };
  const fitted = fit(schema, given);
  assert.deepEqual(fitted, { card: "CQ-05", beds: { words: "dois quartos", value: "2" }, stairs: 3, lift: false, homes: ["MC-08"], about: "money" });
  validateData(schema, fitted);
});

test("empty values stay empty", () => {
  assert.deepEqual(fit(schema, { card: "CQ-05", beds: { words: null, value: null }, stairs: null }), { card: "CQ-05", beds: { words: "", value: "" } });
});

test("what does not fit is left for the runtime to refuse", () => {
  for (const wrong of [{ beds: { words: "x", value: "1" } }, { card: "CQ-05", beds: "two" }, { card: "CQ-05", beds: { words: "x", value: "1" }, stairs: "three" }, { card: "CQ-05", beds: { words: "x", value: "1" }, about: "love" }]) {
    assert.throws(() => validateData(schema, fit(schema, wrong)));
  }
});

test("calls are fitted to the tools that were offered", () => {
  const calls = [{ function: { name: "file", arguments: '{"card":7,"beds":{"words":"a","value":true}}' } }, { function: { name: "unknown", arguments: '{"a":1}' } }, { function: { name: "file", arguments: "{broken" } }];
  fitCalls(calls, [{ type: "function", function: { name: "file", parameters: schema } }]);
  assert.deepEqual(calls.map((one) => one.function.arguments), ['{"card":"7","beds":{"words":"a","value":"true"}}', '{"a":1}', "{broken"]);
});
