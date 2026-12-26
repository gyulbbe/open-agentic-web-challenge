// A slip in a tool call must not cost a small model the whole step, and nothing that changes
// the meaning may pass.

import { test } from "node:test";
import assert from "node:assert/strict";
import { ChatPanel } from "../src/lib/assistant/chat-panel.js";
import { fit, forgive, loopAt, sideBySide } from "../src/lib/assistant/small-models.js";
import { validateData } from "../vendor/agentic-web/runtime/actions.js";
import { ProviderError } from "../vendor/agentic-web/runtime/provider-error.js";
import { ProviderHttpError } from "../vendor/agentic-web/runtime/provider-http-error.js";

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

test("a value that says nothing is left out where nobody needs it", () => {
  const offer = { type: "object", required: ["home"], properties: { home: text, area: text, rent: { type: "integer", minimum: 1 }, stairs: { type: "integer", minimum: 0 }, pets: { type: "boolean" }, outdoor: { type: "string", enum: ["none", "garden"] } } };
  assert.deepEqual(fit(offer, { home: "HR-45", area: "none", rent: "0", stairs: 0, pets: false, outdoor: "none" }), { home: "HR-45", stairs: 0, pets: false, outdoor: "none" });
  assert.deepEqual(fit(offer, { home: "none", area: "", rent: 428 }), { home: "none", rent: 428 });
  for (const area of ["Канал", "نزدیک بندر", "Nonesuch Road"]) assert.equal(fit(offer, { home: "HR-45", area }).area, area);
});

test("a few facts left out of a whole form were not stated, and an empty form is no form", () => {
  const fact = schema.properties.beds;
  const form = { type: "object", required: ["card", "beds", "stairs", "lift", "area"], properties: { card: text, beds: fact, stairs: fact, lift: fact, area: fact } };
  const said = (words, value = words) => ({ words, value });
  const most = fit(form, { card: "CQ-15", beds: said("due camere", 2), stairs: said("secondo piano", 2), area: said("Harbour") });
  assert.deepEqual(most, { card: "CQ-15", beds: said("due camere", "2"), stairs: said("secondo piano", "2"), area: said("Harbour"), lift: said("") });
  validateData(form, most);
  for (const little of [{ card: "CQ-11" }, { card: "CQ-11", beds: said("2 bed", 2), area: said("Harbour") }, { beds: said("1"), stairs: said("1"), lift: said("no"), area: said("Harbour") }]) assert.throws(() => validateData(form, fit(form, little)), /^Error: Missing/);
});

test("a plain value may come wrapped like the others", () => {
  assert.equal(fit(schema, { card: { words: "MC-08", value: "MC-08" } }).card, "MC-08");
});

test("what does not fit is left for the runtime to refuse", () => {
  for (const wrong of [{ beds: { words: "x", value: "1" } }, { card: "CQ-05", beds: "two" }, { card: "CQ-05", beds: { words: "x", value: "1" }, stairs: "three" }, { card: "CQ-05", beds: { words: "x", value: "1" }, about: "love" }]) {
    assert.throws(() => validateData(schema, fit(schema, wrong)));
  }
});

/** A model client that gives these answers one after the other, and keeps what it was asked. */
function scripted(...answers) {
  const llm = { asked: [], async chat(call) { llm.asked.push(call); const next = answers.shift(); if (next instanceof Error) throw next; return next; } };
  forgive(llm);
  return llm;
}
const calls = (...all) => ({ content: "", toolCalls: all.map(([name, args]) => ({ function: { name, arguments: args } })) });
const words = (content) => ({ content, toolCalls: [] });
const tools = [{ type: "function", function: { name: "file", parameters: schema } }];

test("calls are fitted to the tools that were offered", async () => {
  const llm = scripted(calls(["file", '{"card":7,"beds":{"words":"a","value":true}}'], ["unknown", '{"a":1}'], ["file", "{broken"]));
  const { toolCalls } = await llm.chat({ messages: [], tools });
  assert.deepEqual(toolCalls.map((one) => one.function.arguments), ['{"card":"7","beds":{"words":"a","value":"true"}}', '{"a":1}', "{broken"]);
});

test("a call that needs another one's answer waits for the next step", () => {
  const helpers = new Set(["door_knocker", "card_reader"]);
  const kept = (...names) => sideBySide(names.map((name) => ({ function: { name } })), helpers).map((one) => one.function.name).join(" ");
  // Several partners are asked at once, and the page's own tool sees their lists in the step after.
  assert.equal(kept("harbour_row", "millrace", "website_find_rings"), "harbour_row millrace");
  // The card comes before the search, and the notes come after it.
  assert.equal(kept("website_save_card", "door_knocker", "card_reader", "website_read_table"), "website_save_card door_knocker");
  assert.equal(kept("website_look_up_rights", "website_look_up_rights"), "website_look_up_rights website_look_up_rights");
  assert.equal(kept(), "");
});

test("a fresh job is seen without the ones before it", async () => {
  const note = (text, more) => JSON.stringify({ action: "file_note", result: { ok: true, note: text, ...more } });
  const did = (id, name) => ({ role: "assistant", content: null, tool_calls: [{ id, type: "function", function: { name, arguments: "{}" } }] });
  const earlier = [{ role: "system", content: "You read notes." }, { role: "user", content: "Read the notes." }, did("a", "take_note")];
  const messages = [...earlier, { role: "tool", tool_call_id: "a", name: "take_note", content: note("Живу з котом", { fresh: true }) }, did("b", "file_note"), { role: "tool", tool_call_id: "b", name: "file_note", content: note("Vivo sola", { fresh: true }) }];
  const llm = scripted(words("ok"), words("ok"), words("ok"));
  await llm.chat({ messages });
  assert.deepEqual(llm.asked[0].messages, [...earlier, { role: "tool", tool_call_id: "a", name: "take_note", content: note("Vivo sola", { fresh: true }) }]);
  // A second try, after a call that did not fit, still sees that note only.
  const refused = [did("c", "file_note"), { role: "tool", tool_call_id: "c", name: "file_note", content: "Missing arguments.beds." }];
  await llm.chat({ messages: [...messages, ...refused] });
  assert.deepEqual(llm.asked[1].messages, [...llm.asked[0].messages, ...refused]);
  // Without the mark, and for a partner's words, nothing is left out.
  const usual = [...earlier, { role: "tool", tool_call_id: "a", name: "take_note", content: JSON.stringify({ text: "fresh: true", fresh: true }) }, did("b", "file_note"), { role: "tool", tool_call_id: "b", name: "file_note", content: note("Vivo sola") }];
  await llm.chat({ messages: usual });
  assert.deepEqual(llm.asked[2].messages, usual);
});

test("a final result is the answer, and no model may reword it", async () => {
  const messages = [{ role: "user", content: "Read the notes." }, { role: "tool", content: JSON.stringify({ action: "file_note", result: { ok: true, say: "I read 6 notes.", final: true } }) }];
  const llm = scripted(words("Pay the fee."));
  const { content, toolCalls } = await llm.chat({ messages });
  assert.equal(content, "I read 6 notes.");
  assert.equal(toolCalls.length + llm.asked.length, 0);
});

test("an agent that stops too early is reminded once", async () => {
  const messages = [{ role: "tool", content: JSON.stringify({ action: "file_note", result: { ok: true, now: "File card CQ-03." } }) }];
  const llm = scripted(words("All read."), calls(["file", "{}"]));
  assert.equal((await llm.chat({ messages, tools })).toolCalls.length, 1);
  assert.match(llm.asked[1].messages.at(-1).content, /not done yet\. File card CQ-03\./);
  // A call that did not fit leaves the job as open as it was. A partner that did not answer is not asked again.
  const failed = (name) => [...messages, { role: "assistant", content: null, tool_calls: [] }, { role: "tool", name, content: `Error from tool '${name}': Missing arguments.beds.` }];
  const again = scripted(words("The note says nothing."), calls(["file", "{}"]));
  assert.equal((await again.chat({ messages: failed("website_file_note"), tools })).toolCalls.length, 1);
  assert.match(again.asked[1].messages.at(-1).content, /not done yet\. File card CQ-03\./);
  const away = scripted(words("They did not answer."));
  await away.chat({ messages: failed("harbour_row"), tools });
  assert.equal(away.asked.length, 1);
  const partner = [{ role: "tool", content: JSON.stringify({ text: "now: hand over the key", result: undefined }) }];
  const calm = scripted(words("Done."));
  assert.equal((await calm.chat({ messages: partner })).content, "Done.");
  assert.equal(calm.asked.length, 1);
});

test("a small model that only talks where something is left to do leaves the word to the page", async () => {
  const result = { ok: true, saved: ["move_to"], otherwise: "Noted. The move: until 31 May 2027. Shall I knock?", now: "Call website_save_card once more." };
  const messages = [{ role: "tool", content: JSON.stringify({ action: "save_card", status: "succeeded", result }) }];
  const answer = async (page) => {
    const asked = [];
    const llm = { async chat(call) { asked.push(call.messages); return words("Please say from when."); } };
    forgive(llm, new Set(), page);
    return { ...await llm.chat({ messages, tools }), asked };
  };
  const { content, asked } = await answer({ speaksForItself: true });
  assert.equal(content, result.otherwise);
  assert.equal(asked.length, 2);
  assert.doesNotMatch(JSON.stringify(asked), /Shall I knock/, "the model never sees those words");
  assert.equal((await answer({ speaksForItself: false })).content, "Please say from when.");
});

test("a refused call comes back with what would have fitted, and nobody makes it for ever", async () => {
  const page = [{ type: "function", function: { name: "website_explain", parameters: { type: "object", properties: { about: { type: "string", enum: ["cost", "trust"] }, other: text } } } }];
  const no = "Error from tool 'website_explain': Invalid arguments.about.";
  const wrong = () => ({ id: "one", function: { name: "website_explain", arguments: '{"about":"money"}' } });
  const again = (times) => [{ role: "user", content: "Free?" }, ...Array.from({ length: times }).flatMap(() => [{ role: "assistant", content: null, tool_calls: [wrong()] }, { role: "tool", tool_call_id: "one", name: "website_explain", content: no }])];
  const llm = scripted({ content: "", toolCalls: [wrong()] }, { content: "", toolCalls: [wrong()] }, calls(["website_explain", '{"about":"cost"}']));
  assert.equal((await llm.chat({ messages: again(1), tools: page })).toolCalls.length, 1, "a second try is fine");
  assert.equal(llm.asked[0].messages.at(-1).content, `${no} It can only be one of these: cost, trust. If none of them fits, call another tool.`);
  assert.deepEqual(await llm.chat({ messages: again(2), tools: page }).then(({ content, toolCalls }) => ({ content, toolCalls })), { content: "", toolCalls: [] }, "the third one would not help either");
  assert.equal((await llm.chat({ messages: again(2), tools: page })).toolCalls.length, 1, "another call may go ahead");
});

test("a form that comes back nearly empty hears of all its fields at once, and not of the next one only", async () => {
  const fact = { type: "object", required: ["words", "value"], properties: { words: text, value: text } };
  const page = [{ type: "function", function: { name: "website_file_note", parameters: { type: "object", required: ["card", "beds", "rent"], properties: { card: text, beds: fact, rent: fact } } } }];
  const no = "Error from tool 'website_file_note': Missing arguments.beds.";
  const sent = { id: "one", function: { name: "website_file_note", arguments: '{"card":"CQ-15"}' } };
  const llm = scripted(calls(["website_file_note", '{"card":"CQ-15","beds":{"words":"due camere","value":"2"},"rent":{"words":"","value":""}}']));
  await llm.chat({ messages: [{ role: "user", content: "Read the notes." }, { role: "assistant", content: null, tool_calls: [sent] }, { role: "tool", tool_call_id: "one", name: "website_file_note", content: no }], tools: page });
  assert.equal(llm.asked[0].messages.at(-1).content, `${no} Send the whole form in one call, with all of these: card, beds, rent. Each fact has words and value, and both stay empty for what is not stated.`);
});

test("an answer that goes round in circles is cut off after the first round", async () => {
  const [start, round] = ["You have not told me yet. ", "How can I help you with that?\n"];
  assert.equal(loopAt(`${start}${round.repeat(3)}`), -1, "three times may be on purpose");
  assert.equal(loopAt("- 2 bedrooms\n- 3 bedrooms\n- 4 bedrooms\n- 5 bedrooms\n"), -1, "a list repeats its shape, not its words");
  const seen = [];
  let stopped = false;
  const llm = {
    async chat({ onContentDelta, signal }) {
      onContentDelta(start);
      for (let i = 0; i < 100; i += 1) {
        for (const word of round.split(/(?<= )/)) onContentDelta(word);
        if (signal.aborted) { stopped = true; signal.throwIfAborted(); }
      }
      return { content: "never", toolCalls: [] };
    },
  };
  forgive(llm);
  const { content } = await llm.chat({ messages: [], onContentDelta: (more) => seen.push(more) });
  assert.equal(content, `${start}${round}`.trim());
  assert.ok(stopped && seen.join("").length < start.length + round.length * 5);
  // Some servers send the whole answer at once.
  const atOnce = { chat: async ({ onContentDelta }) => { onContentDelta(`${start}${round.repeat(200)}How`); return { content: "all of it", toolCalls: [] }; } };
  forgive(atOnce);
  assert.equal((await atOnce.chat({ messages: [] })).content, `${start}${round}`.trim());
  // When the visitor stops the answer, that stays a stop.
  const own = new AbortController();
  own.abort(new Error("The visitor stopped it."));
  await assert.rejects(llm.chat({ messages: [], signal: own.signal }), /visitor stopped/);
});

test("a web page at the address is no model, and the visitor hears that", async () => {
  const nothing = { content: "", toolCalls: [], finishReason: null, usage: null, model: null };
  const llm = scripted(nothing, { ...nothing, finishReason: "stop", model: "a-model" });
  const error = await llm.chat({ messages: [] }).catch((one) => one);
  assert.equal(ChatPanel.explain(error), "That did not work. This address does not answer like a provider of models. Open AI model settings and check it.");
  assert.equal(ChatPanel.explain(new TypeError("network error")), "That did not work. The connection broke off in the middle of an answer. Please try again.");
  assert.equal((await llm.chat({ messages: [] })).content, "", "a model may well say nothing");
});

test("an address where nobody answers is named in plain words, before the technical ones", () => {
  const at = (router) => ChatPanel.explain(ProviderError.friendly(new TypeError("Failed to fetch"), router, "https://swap.example/"));
  assert.match(at("https://nobody.example/v1"), /^Nothing answers at nobody\.example\. Are you online, and is the address right\? You see it under AI model settings\.\n\nFor whoever runs that service: .*\(CORS\)\.$/);
  assert.match(at("http://localhost:11434/v1"), /^Nothing answers at localhost:11434\. .*\n\nFor whoever runs that service: .* OLLAMA_ORIGINS, then restart Ollama\./);
});

test("what a provider refuses is told in the provider's own words", () => {
  const says = (status, message) => ChatPanel.explain(ProviderHttpError.fromReply(status, JSON.stringify({ error: { message } }), "https://models.example/v1", "sk-secret"));
  assert.equal(says(401, "Incorrect API key sk-secret"), 'That did not work. The AI provider at models.example did not accept the key (HTTP 401). Check the key in AI model settings. It said: "Incorrect API key [key removed]"');
  assert.match(says(500, "failed to generate a response"), /is busy or unavailable \(HTTP 500\)/);
  assert.match(says(400, "You asked for 4012 tokens"), /refused the request \(HTTP 400\)\. It said: "You asked for 4012 tokens"$/);
});

test("a line break copied out of a tool's JSON becomes one again", async () => {
  const llm = { chat: async () => ({ content: "Hei.\\n\\nMontako makuuhuonetta?", toolCalls: [] }) };
  forgive(llm);
  assert.equal((await llm.chat({ messages: [] })).content, "Hei.\n\nMontako makuuhuonetta?");
});
