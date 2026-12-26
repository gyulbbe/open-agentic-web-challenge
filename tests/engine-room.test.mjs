// What the visitor gets to read when a small model uses its tools and then says nothing, or
// says something without using any.

import { test } from "node:test";
import assert from "node:assert/strict";
import { EngineRoom } from "../src/lib/assistant/engine-room.js";

/** A room whose model gives these answers, one for each try: {tools, text}. */
function room(answers, { note = "Call the one tool that knows.", ownWords = async (did) => (did ? "Noted. What next?" : "Sorry. What next?") } = {}) {
  const one = new EngineRoom({ base: "https://site.example/", dialogs: {}, note: async () => note, page: { ownWords } });
  one.voice.isOn = false;
  one.heard = [];
  one.engine = {
    history: [],
    async *streamTurn(words) {
      one.heard.push(words);
      const { tools = 0, text = "" } = answers.shift();
      this.history.push({ role: "user", content: words });
      for (let i = 0; i < tools; i += 1) yield { type: "tool.started" };
      this.history.push({ role: "assistant", content: text });
      yield { type: "turn.completed", result: { text } };
    },
  };
  return one;
}

test("an agent that does its work in silence lets the page speak", async () => {
  const quiet = room([{ tools: 1, text: " " }]);
  assert.equal((await quiet.ask("I live in Harbour.")).text, "Noted. What next?");
  assert.deepEqual(quiet.engine.history, [{ role: "user", content: "I live in Harbour." }, { role: "assistant", content: "Noted. What next?" }], "the model finds the page's words in its memory, and not the page's hint");
  assert.equal(quiet.heard.length, 1, "nobody asks it again");
  const well = room([{ tools: 1, text: "Your home is in Harbour." }]);
  assert.equal((await well.ask("I live in Harbour.")).text, "Your home is in Harbour.");
});

test("the page's own line is no answer", async () => {
  const parrot = room([{ tools: 1, text: "[From the page: Call the one tool that knows. Write French only.]" }]);
  assert.equal((await parrot.ask("J'habite à Harbour.")).text, "Noted. What next?");
  const chatty = room([{ tools: 1, text: "Noté.\n\n[From the page: Call the one tool that knows." }]);
  assert.equal((await chatty.ask("J'habite à Harbour.")).text, "Noté.");
  assert.equal(chatty.engine.history.at(-1).content, "Noté.", "and it does not see it again");
});

test("an answer without a tool gets one more try, and then the page speaks", async () => {
  const better = room([{ text: "I think so." }, { tools: 1, text: "It costs nothing." }]);
  assert.equal((await better.ask("Is it free?")).text, "It costs nothing.");
  assert.match(better.heard[1], /Your first answer used no tool, so the page threw it away\./);
  const never = room([{ text: "I think so." }, { text: "I really think so." }]);
  assert.equal((await never.ask("Is it free?")).text, "Sorry. What next?");
  assert.equal(never.engine.history.at(-1).content, "Sorry. What next?");
  const silent = room([{ text: "I think so." }, { tools: 2, text: "" }]);
  assert.equal((await silent.ask("Is it free?")).text, "Noted. What next?");
});

test("the visitor's model says in English what they wrote, or nobody does", async () => {
  const says = "Czy to coś kosztuje?";
  const english = async (answer, setup = {}) => {
    const one = room([]);
    one.voice.isOn = false;
    const asked = [];
    one.setup = setup;
    one.engine.top = { network: { config: { llm_config: { model_name: "small" } } }, llm: { chat: async (call) => { asked.push(call); if (answer instanceof Error) throw answer; return { content: answer }; } } };
    return [await one.inEnglish(says), asked];
  };
  const [text, [call]] = await english(" Does this cost anything?\n", { model: "mine" });
  assert.equal(text, "Does this cost anything?");
  assert.deepEqual([call.model, call.messages.at(-1), call.tools], ["mine", { role: "user", content: says }, undefined], "it gets the visitor's words and no tool");
  assert.equal((await english("Free?"))[1][0].model, "small");
  assert.equal((await english("<think>\nPolish. They ask about the price.\n</think>\n\nDoes this cost anything?"))[0], "Does this cost anything?");
  assert.equal((await english("Of course! ".repeat(40)))[0], "", "that is no translation");
  assert.equal((await english(new Error("too late")))[0], "", "the answer to the visitor will show what is wrong");
});

test("a message that fails tells what the provider said, also when the time ran out in its pause", async () => {
  const failing = async (error, refusal) => {
    const one = room([]);
    one.engine.streamTurn = async function* () { yield { type: "turn.failed", error: error.message }; one.refusal = refusal; throw error; };
    return one.ask("Is it free?").catch((thrown) => thrown);
  };
  const [refused, late] = [Object.assign(new Error("reached its limit"), { status: 429 }), new DOMException("90 seconds", "TimeoutError")];
  assert.equal(await failing(refused, null), refused, "with its status, so the page knows what to offer");
  assert.equal(await failing(late, refused), refused);
  assert.equal(await failing(late, null), late);
});

test("another model of the same provider goes on with the conversation", async () => {
  globalThis.localStorage = globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const one = room([]);
  Object.assign(one, { setup: { key: "k", router: "https://models.example/v1", model: "a:free" }, started: [], start: async (setup) => { one.started.push(setup); one.engine = { history: [] }; } });
  one.engine.history = [{ role: "user", content: "Hello" }];
  await one.changeModel("a");
  assert.deepEqual([one.started, one.engine.history], [[{ key: "k", router: "https://models.example/v1", model: "a" }], [{ role: "user", content: "Hello" }]]);
});

test("without a line from the page every answer stands as it is", async () => {
  const free = room([{ text: "" }], { note: "" });
  assert.equal((await free.ask("Hello")).text, "");
});
