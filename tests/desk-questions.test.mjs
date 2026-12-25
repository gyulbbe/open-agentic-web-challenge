// The questions that a desk's page suggests. Each has to get a good answer from the demo
// voice too, on every desk of the town and on the one that the kit starts from: they are
// the first thing that anybody presses there.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cardsFromCsv } from "../src/lib/csv.js";
import { boardCard } from "../src/lib/town-story.js";
import { DemoVoice } from "../src/lib/assistant/demo-voice.js";
import { deskRole } from "../src/lib/assistant/desk-role.js";
import { ABOUT, SHEET } from "../src/desk-kit/example.js";
import { FILLED, makeDesk } from "../src/desk-kit/make-desk.js";
import { Desk } from "../src/desk-kit/template/desk-data.js";
import { AgentNetwork, parseHocon, validateNetwork } from "../vendor/agentic-web/runtime/index.js";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const json = (file) => JSON.parse(read(`src/desks/${file}.json`));
const template = Object.fromEntries(FILLED.map((name) => [name, read(`src/desk-kit/template/${name}`)]));
const bridgePage = read("vendor/agentic-web/templates/bridge/action-bridge.html");

/** One desk with its agent, the way the build makes it. */
function open({ about, homes, flex = {} }) {
  const { files, problems } = makeDesk({ about, homes, flex, template, bridgePage, runtime: { AgentNetwork, parseHocon, validateNetwork } });
  assert.deepEqual(problems, []);
  const desk = new Desk(JSON.parse(files.get("desk.json")), homes, flex);
  const { metadata, tools: [{ instructions }] } = JSON.parse(files.get(`${about.key}.network.json`));
  const roles = [deskRole(about.areas)];
  const actions = {
    website_find_homes: (args) => desk.findHomes(args),
    website_ask_household: (args) => desk.askHousehold(args),
    website_read_house_rules: () => desk.houseRules(),
  };
  const ask = async (content) => {
    const messages = [{ role: "system", content: instructions }, { role: "user", content }];
    const { calls: [[name, args]] } = DemoVoice.reply(roles, { messages, tools: [] });
    const result = await actions[name](args);
    messages.push({ role: "assistant", tool_calls: [{ id: "1", function: { name, arguments: JSON.stringify(args) } }] }, { role: "tool", tool_call_id: "1", content: JSON.stringify(result) });
    return { name, args, result, text: DemoVoice.reply(roles, { messages, tools: [] }).text };
  };
  return { desk, ask, suggested: metadata.sample_queries };
}

const landlord = (folder) => open({ about: json(`${folder}/desk`), homes: json(`${folder}/homes`), flex: json(`${folder}/flex`) });
const board = () => open({ about: json("canal-quarter/desk"), homes: json("canal-quarter/cards").map((entry) => boardCard(entry)) });
const kit = () => { const { cards, flex } = cardsFromCsv(SHEET, { areas: ABOUT.areas, desk: ABOUT.key }); return open({ about: ABOUT, homes: cards, flex }); };

for (const [name, make] of [["Harbour Row", () => landlord("harbour-row")], ["Millrace", () => landlord("millrace")], ["Saint Brigid's", () => landlord("saint-brigids")], ["the noticeboard", board], ["the kit's example", kit]]) {
  test(`every suggested question gets its answer: ${name}`, async () => {
    const { desk, ask, suggested } = make();
    const [search, rules, example, money] = await Promise.all(suggested.map(ask));

    // The first one is a search. What it finds is all that is there, and nothing else.
    const beds = { one: 1, two: 2, three: 3 }[/\b(one|two|three)\b/.exec(suggested[0])[1]];
    const flat = /no steps/.test(suggested[0]);
    const right = desk.homes.filter(({ home }) => home.beds === beds && (!flat || home.stairs === 0)).map(({ id }) => id);
    assert.ok(right.length > 0, `${suggested[0]} finds nothing`);
    assert.deepEqual(search.result.ids, right, suggested[0]);
    for (const id of right.slice(0, 5)) assert.match(search.text, new RegExp(id));

    for (const { text } of [rules, money]) for (const rule of desk.about.ruleWords) assert.ok(text.includes(rule));
    if (example.name === "website_ask_household") assert.match(example.text, new RegExp(`^${example.args.home} says: "(?:Yes|No)`));
    else assert.ok(example.result.found > 0, suggested[2]);
  });
}

test("a garden is a garden, and any outside space is either", async () => {
  const { desk, ask } = landlord("harbour-row");
  const with_ = (...kinds) => desk.homes.filter(({ home }) => kinds.includes(home.outdoor)).map(({ id }) => id);
  assert.deepEqual((await ask("Have you got a home with a garden?")).result.ids, with_("garden"));
  assert.deepEqual((await ask("Which homes have a balcony?")).result.ids, with_("balcony"));
  assert.deepEqual((await ask("Which homes have outside space?")).result.ids, with_("garden", "balcony"));
  assert.deepEqual(desk.findHomes({ garden: true, balcony: true }).ids, with_("garden", "balcony"));
});

test("what a card does not say is no no, and no yes either", async () => {
  const { desk, ask } = board();
  const flat = await ask("Which two-bedroom homes have no steps?");
  assert.equal(flat.result.found, 0);
  assert.match(flat.text, /^\d+ cards may fit, but do not say how you get in: CQ-\d\d, /);
  assert.deepEqual(flat.result.ids, desk.homes.filter(({ home }) => home.beds === 2).map(({ id }) => id), "the page shows the cards that may fit");
  assert.match((await ask("Is there a two-bedroom home for £500 where pets are allowed?")).text, /do not say what the rent is and whether pets are allowed/);

  const asked = await ask("Would CQ-01 take a home up 2 flights of stairs?");
  assert.equal(asked.result.answer, "no_answer");
  assert.doesNotMatch(asked.text, /CQ-01 says/, "nobody in CQ-01 has said anything");
});

test("a question that says nothing about the other home gets no yes", async () => {
  const { name, text } = await landlord("harbour-row").ask("I live in HR-12, can I swap?");
  assert.equal(name, "website_ask_household");
  assert.match(text, /^What is the home on offer to HR-12 like\?/);
});

test("words of the landlord are not put into a household's mouth", async () => {
  const { desk, ask } = landlord("harbour-row");
  const silent = desk.homes.find(({ id, wants }) => !desk.flex[id] && wants.stairsMax === 0);
  const { result, text } = await ask(`Would ${silent.id} take a home up 3 flights of stairs?`);
  assert.equal(result.answer, "no_answer");
  assert.equal(text, "We have no standing answer on that. We would have to phone them.");
});
