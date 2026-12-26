// Saltmere for the tests: the notebook with the real lists and notes, and a visitor who tells,
// knocks and reads without a page, a model or a network.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DemoVoice } from "../../src/lib/assistant/demo-voice.js";
import { withNote } from "../../src/lib/assistant/page-note.js";
import { boardCard } from "../../src/lib/town-story.js";
import { demoRoles } from "../../src/site/js/demo-roles.js";
import { KnownQuestions } from "../../src/site/js/nearby.js";
import { Notebook } from "../../src/site/js/notebook.js";
import { asArguments, asWholeNote, readPlainly } from "../../src/site/js/plain-reader.js";
import { VISITORS } from "../../src/site/js/visitors.js";
import { actionsFor } from "../../src/site/site-actions.js";
import { Desk } from "../../src/desk-kit/template/desk-data.js";
import { checkSchema, validateData } from "../../vendor/agentic-web/runtime/actions.js";

export const read = (file) => JSON.parse(readFileSync(new URL(`../../src/${file}`, import.meta.url), "utf8"));
const board = read("desks/canal-quarter/cards.json");
export const answers = Object.fromEntries(board.map((card) => [card.id, card]));
export const landlords = Object.fromEntries(["harbour-row", "millrace", "saint-brigids", "canal-quarter"].map((folder) => {
  const about = read(`desks/${folder}/desk.json`);
  const homes = folder === "canal-quarter" ? board.map(boardCard) : read(`desks/${folder}/homes.json`);
  return [about.key, new Desk(about, homes, folder === "canal-quarter" ? {} : read(`desks/${folder}/flex.json`))];
}));
export const desks = Object.fromEntries(Object.entries(landlords).map(([key, { about }]) => [key, { ...about, url: `https://${key.replaceAll("_", "-")}.example/`, tool: key, takesRings: key !== "canal_quarter" }]));
export const areas = Object.assign({}, ...Object.values(landlords).map(({ about }) => about.areas));

const known = await KnownQuestions.from(read("site/data/known-questions.json"));
export const open = () => Object.assign(new Notebook({ desks: { ...desks }, areas: { ...areas }, cast: read("site/data/cast.json"), laws: read("site/data/swap-law.json"), pause: async () => {} }), { known });

/** Use one of the page's actions the way the runtime does: check the input, then run it. */
export async function use(notebook, name, args = {}, context = {}) {
  const action = actionsFor(notebook, read("site/data/swap-law.json")).find((one) => one.name === name);
  checkSchema(action.inputSchema);
  validateData(action.inputSchema, args);
  return action.execute(args, context);
}

export const tell = (notebook, text) => { notebook.hear(text); return use(notebook, "save_card", asArguments(readPlainly(text))); };
export const knock = (notebook) => { for (const [key, desk] of Object.entries(landlords)) assert.ok(notebook.takeList(key, desk.publicList())); };

/** Read the notes that matter, with the noticeboard's answer key for eyes. */
export async function readNotes(notebook) {
  for (let i = 0; i < 6 && notebook.notesToRead().length && !notebook.rings.length; i += 1) {
    let { note } = await use(notebook, "take_note");
    while (note) {
      const { facts, warnings = [] } = answers[note.card];
      ({ note } = await use(notebook, "file_note", { card: note.card, ...asWholeNote(facts.map(([field, value, quote]) => ({ field, value, quote }))), ...Object.fromEntries(warnings.map(([kind, words]) => [kind, { words, value: "yes" }])) }));
    }
  }
}

/** Maya's story up to seven points. Each gives a notebook of its own. */
export const upTo = {
  start: async () => open(),
  async card() { const notebook = open(); notebook.begin("maya"); await tell(notebook, VISITORS.maya.says); return notebook; },
  async lists() { const notebook = await upTo.card(); knock(notebook); return notebook; },
  async ring() { const notebook = await upTo.lists(); await readNotes(notebook); return notebook; },
  async no() { const notebook = await upTo.ring(); await notebook.propose((await notebook.next()).ring); return notebook; },
  async mended() {
    const notebook = await upTo.no();
    const { sly_data: sent } = await landlords.saint_brigids.askHousehold({ home: "SB-19", beds: 1, stairs: 4, lift: false, area: "Harbour", rent: 428, pets: true });
    notebook.useAnswer(sent.desk_answer);
    return notebook;
  },
  async signed() { const notebook = await upTo.mended(); await notebook.propose((await notebook.next()).ring); return notebook; },
  async handed() {
    const notebook = await upTo.signed();
    const { harbour_row: desk } = landlords;
    notebook.takeReceipt({ ...desk.receiptFor(await desk.checkRing(notebook.signedRing(), notebook.papers.code)), desk: desk.about.key, name: desk.about.name });
    notebook.sent.push("Harbour Row Homes", "Millrace Housing Co-op", "Saint Brigid's Trust", "Canal Quarter Tenants' Union", "Saint Brigid's Trust", "Harbour Row Homes");
    return notebook;
  },
};

/** The notebook of whoever has just said something to the demo voice. */
let theirs;
const roles = demoRoles(read("desks/canal-quarter/readings.json").notes, { desks, areas, isKnown: (fact) => theirs.isOnCard(fact), near: () => theirs.near });

/**
 * Say something to the demo voice, and let it use the page's own actions.
 *
 * @param {string} [before] what it had said last, if not the page's own next line
 * @returns {Promise<{tools: string[], text: string}>} what it called, and what it said. When it
 *   sends for another agent, the text is what it asks that agent for.
 */
export async function ask(notebook, words, before) {
  theirs = notebook;
  const { say = before } = before ? {} : await notebook.next();
  notebook.hear(words);
  const messages = [{ role: "system", content: "You are the assistant of Round the Houses." }, { role: "user", content: "…" }, { role: "assistant", content: say }, { role: "user", content: withNote(words, await notebook.stepForAgents(words)) }];
  const tools = [];
  for (;;) {
    const { calls, text } = DemoVoice.reply(roles, { messages, tools: [] });
    if (!calls) return { tools, text };
    const [[tool, args]] = calls;
    tools.push(tool);
    if (!tool.startsWith("website_")) return { tools, text: args.request };
    const id = `call-${tools.length}`;
    messages.push({ role: "assistant", content: "", tool_calls: [{ id, function: { name: tool, arguments: JSON.stringify(args) } }] }, { role: "tool", tool_call_id: id, content: JSON.stringify(await use(notebook, tool.slice("website_".length), args)) });
  }
}
