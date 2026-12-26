// A model on the visitor's own computer is mostly a small one. The page's checked answers go
// out as they stand there, whichever tool the model has called to find one. A large model
// still gets the facts and words its own answer.

import { test } from "node:test";
import assert from "node:assert/strict";
import { agentsIn, forgive } from "../src/lib/assistant/small-models.js";
import { use, upTo } from "./support/town.mjs";

/** A visit up to one moment, with the visitor's next words and a model of their own. */
async function visit(moment, words, { modelIsLocal = true, inEnglish } = {}) {
  const notebook = Object.assign(await upTo[moment](), { model: "a model", modelIsLocal });
  notebook.hear(words);
  await notebook.stepForAgents(words, inEnglish);
  return notebook;
}

test("the page's own answer stands, and the homes that a small model asks for do not matter", async () => {
  const notebook = await visit("ring", "who are the other people?");
  const { say, stands } = await use(notebook, "read_table", { homes: ["CQ-06", "CQ-07", "CQ-08"] });
  assert.ok(stands);
  assert.match(say, /You would get CQ-05: .* CQ-05 gets MC-08, MC-08 gets SB-07 and SB-07 gets your home/s);
  assert.match(say, /Shall I put ring FNJV-K7XJ to everyone\?$/);
});

test("where the page's line names one tool, that one answers", async () => {
  for (const [moment, words, name, args, says] of [
    ["card", "who are the four doors?", "explain_page", { about: "agents" }, /Harbour Row Homes.*Millrace Housing Co-op.*Saint Brigid's Trust.*Canal Quarter Tenants' Union/s],
    ["mended", "does Noor know its 4 floors up? I'd hate for her to be stuck", "save_card", { home_stairs: { words: "4 floors up", value: "4" } }, /^Yes\. Every household sees what is known of its next home before it answers/],
    ["signed", "how long do they have to answer?", "explain_page", { about: "how" }, /42 days/],
    ["lists", "what if I pay up to 650?", "read_table", {}, /^With up to £650 a month, no ring is possible yet either\./],
    ["card", "is this real?", "read_table", { homes: ["HR-12"] }, /made up/],
  ]) {
    const notebook = await visit(moment, words);
    const before = JSON.stringify(notebook.card);
    const { say, stands } = await use(notebook, name, args);
    assert.ok(stands, words);
    assert.match(say, says, words);
    assert.equal(JSON.stringify(notebook.card), before, `${words}: a question puts nothing on the card`);
  }
});

test("facts still go on the card, and what is left to do is still to be done", async () => {
  const notebook = await visit("card", "My rent is £430");
  const { say, stands } = await use(notebook, "save_card", { home_rent: { words: "£430", value: "430" } });
  assert.ok(stands);
  assert.match(say, /^Noted\. Your home: £430 a month\./);
  assert.equal(notebook.card.home.rent, 430);

  const other = await visit("card", "My rent is £430, and we need three bedrooms");
  const result = await use(other, "save_card", { home_rent: { words: "£430", value: "430" } });
  assert.match(result.now, /Call website_save_card once more with want_beds_min/);
  assert.equal(result.stands, undefined);
});

test("one of two questions that has no answer is not passed over", async () => {
  const notebook = await visit("ring", "Is this real, and what is your favourite colour?");
  const { say } = await use(notebook, "read_table");
  assert.match(say, /^The town and everybody in it are made up.*\n\nYou also asked: “what is your favourite colour\?” Please ask me that once more, because I do one thing at a time\.\n\nShall I put/s);
  const other = await visit("start", "One bedroom. What colour should I paint the hall?");
  assert.match((await use(other, "save_card", { home_beds: { words: "One bedroom", value: "1" } })).say, /^You also asked: “What colour should I paint the hall\?” Please ask me that once more.*\n\nNoted\. Your home: 1 bedroom\./s);
});

test("a model has to word the answer itself in another language, and so does one at a provider", async () => {
  const german = await visit("ring", "Wer sind die anderen Leute in diesem Ring, bitte?", { inEnglish: async () => "Who are the other people in this ring, please?" });
  assert.equal((await use(german, "read_table")).stands, undefined);
  const large = await use(await visit("ring", "who are the other people?", { modelIsLocal: false }), "read_table");
  assert.equal(large.stands, undefined);
  assert.match(large.known, /You would get CQ-05/);
  assert.match(large.answer, /^If "known" answers what the visitor asked, say just that\./);
});

test("the page speaks for a model that has used no tool or has no words left", async () => {
  const notebook = await visit("handed", "thanks!");
  assert.match(await notebook.ownWords(false), /^You're welcome\.$/);
  assert.match(await (await visit("ring", "who are the other people?", { modelIsLocal: false })).ownWords(true), /You would get CQ-05.*\n\nShall I put ring FNJV-K7XJ to everyone\?$/s);
});

test("a question starts nothing, although a small model wants to send a helper off", async () => {
  const notebook = await visit("card", "who are the four doors?");
  assert.deepEqual(notebook.lookUp, { tool: "read_table", args: {} });
  assert.equal((await visit("card", "yes please")).lookUp, null);
  assert.equal((await visit("card", "My rent is £430")).lookUp, null);
  assert.equal((await visit("card", "who are the four doors?", { modelIsLocal: false })).lookUp, null);
  assert.deepEqual((await visit("lists", "May I pay somebody to swap with me?")).lookUp, { tool: "look_up_rights", args: { country: "England", about: "money" } });

  const knock = { id: "c1", type: "function", function: { name: "door_knocker", arguments: `{"request":"Fetch the lists."}` } };
  const asks = async (page) => {
    const llm = { chat: async () => ({ content: "", toolCalls: [structuredClone(knock)], finishReason: "tool_calls", usage: {}, model: "m" }) };
    forgive(llm, new Set(["door_knocker"]), page);
    const [{ function: { name, arguments: args } }] = (await llm.chat({ messages: [{ role: "user", content: "Who are the four doors?" }] })).toolCalls;
    return [name, JSON.parse(args)];
  };
  assert.deepEqual(await asks(notebook), ["website_read_table", {}]);
  assert.deepEqual(await asks(await visit("card", "yes please")), ["door_knocker", { request: "Fetch the lists." }]);
  assert.deepEqual(await asks(undefined), ["door_knocker", { request: "Fetch the lists." }]);
});

/** This page's network the way the runtime keeps it: the agents, and behind them the page's own actions. */
const NETWORK = { config: { tools: [...["front_door", "door_knocker", "card_reader", "go_between"].map((name) => ({ name, instructions: "You help." })), ...["read_table", "take_note", "propose_ring"].map((name) => ({ name: `website_${name}`, toolbox: `website_${name}` }))] } };
/** What a helper has said, as the runtime hands it to the agent that sent for it. */
const said = (text) => JSON.stringify({ cruse: 1, text, presentation: null, source: { origin: "site.example", network: "round_the_houses", agent: "go_between", invocation: "cruse-2" } });

/** What an agent says that has called these tools and got these answers. */
async function after(page, results) {
  const llm = { chat: async () => ({ content: "In my own words.", toolCalls: [], finishReason: "stop", usage: {}, model: "m" }) };
  forgive(llm, agentsIn(NETWORK), page);
  const calls = results.map(([name], i) => ({ id: `c${i}`, type: "function", function: { name, arguments: "{}" } }));
  const answers = results.map(([name, content], i) => ({ role: "tool", tool_call_id: `c${i}`, name, content }));
  return (await llm.chat({ messages: [{ role: "user", content: "yes" }, { role: "assistant", content: null, tool_calls: calls }, ...answers] })).content;
}

test("what a helper brings goes out as it stands", async () => {
  const [small, large] = [await visit("lists", "yes please"), await visit("lists", "yes please", { modelIsLocal: false })];
  const german = await visit("lists", "Ja, bitte mach das für mich", { inEnglish: async () => "Yes, please do that for me" });
  const brought = [["go_between", said("Everybody has said yes.")]];
  assert.equal(await after(small, brought), "Everybody has said yes.");
  assert.equal(await after(large, brought), "In my own words.");
  assert.equal(await after(german, brought), "In my own words.");
  assert.equal(await after(small, [["go_between", "Error from tool 'go_between': It used all of its steps."]]), "In my own words.");
  assert.equal(await after(small, [["go_between", said("One.")], ["door_knocker", said("Two.")]]), "In my own words.");
});

test("the page's own actions are no helpers: what they bring is there to work with", async () => {
  assert.deepEqual([...agentsIn(NETWORK)], ["front_door", "door_knocker", "card_reader", "go_between"]);
  const note = JSON.stringify({ action: "take_note", status: "succeeded", result: { ok: true, note: { card: "CQ-07", text: "…" }, now: "File card CQ-07 with website_file_note before you answer." } });
  assert.equal(await after(await visit("lists", "yes please"), [["website_take_note", note]]), "In my own words.");
});

test("when the visitor takes a sheet away, the page says what has not happened, and what they can still do", async () => {
  const [no, cancelled] = ["The visitor declined to contact Harbour Row Homes. Continue without it.", JSON.stringify({ action: "propose_ring", status: "cancelled", message: "Customer declined; nothing was submitted." })];
  for (const model of ["", "a model"]) {
    const doors = Object.assign(await visit("card", "yes please"), { model });
    assert.equal(await after(doors, [["harbour_row", no], ["millrace", no]]), "All right, nothing was sent. The button “Knock on the four doors” is there when you want it.");
    assert.equal(await after(doors, [["harbour_row", no], ["millrace", "{}"]]), "In my own words.", "one of them has answered");
    const ring = Object.assign(await visit("ring", "yes please"), { model });
    const { ring: offered, code } = await ring.next();
    ring.setAside(offered, code);
    assert.match(await after(ring, [["website_propose_ring", cancelled]]), /^All right, I set ring FNJV-K7XJ aside\. If you change your mind, say “I want that one back”\. .*\?$/s);
  }
  assert.equal(await after(await visit("card", "yes please", { modelIsLocal: false }), [["harbour_row", no]]), "In my own words.");
});

test("a result that stands ends the turn, unless there are two of them", async () => {
  const llm = { asked: 0, async chat() { this.asked += 1; return { content: "In my own words.", toolCalls: [], finishReason: "stop", usage: {}, model: "m" }; } };
  forgive(llm);
  const result = (say) => ({ role: "tool", content: JSON.stringify({ action: "read_table", result: { ok: true, say, stands: true } }) });
  const calls = (n) => ({ role: "assistant", content: "", tool_calls: Array.from({ length: n }, (_, i) => ({ id: `c${i}`, type: "function", function: { name: "website_read_table", arguments: "{}" } })) });
  const user = { role: "user", content: "Who are the others?" };
  assert.equal((await llm.chat({ messages: [user, calls(1), result("They are Walter and Tomasz.")] })).content, "They are Walter and Tomasz.");
  assert.equal(llm.asked, 0);
  assert.equal((await llm.chat({ messages: [user, calls(2), result("One."), result("Two.")] })).content, "In my own words.");
  assert.equal(llm.asked, 1);
});

test("whoever tells a fact and says to go on gets both", async () => {
  for (const words of ["looks good but we can move from march, not february. then go", "We can only move from March, go ahead"]) {
    const notebook = await visit("card", words, { modelIsLocal: false });
    const result = await use(notebook, "save_card", { move_from: { words: /from march|from March/.exec(words)[0], value: "2027-03-01" } });
    assert.equal(notebook.card.from, "2027-03-01", words);
    assert.equal(result.now, "The visitor also said to go on: call door_knocker with this request: Fetch the lists and look for rings.", words);
    assert.match(notebook.beside, /^Noted\. The move: from 1 March 2027/, "the sheet and the next answer tell what was noted");
  }
  // A plain yes beside a fact may be about the fact.
  const notebook = await visit("card", "Yes, we have a dog and a rent of £431");
  assert.equal((await use(notebook, "save_card", { home_rent: { words: "a rent of £431", value: "431" } })).now, undefined);
});
