// The questions that a desk's page suggests. Each has to get a good answer from the demo
// voice too, on every desk of the town and on the one that the kit starts from: they are
// the first thing that anybody presses there.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cardsFromCsv } from "../src/lib/csv.js";
import { boardCard } from "../src/lib/town-story.js";
import { DemoVoice } from "../src/lib/assistant/demo-voice.js";
import { deskLine, deskRole } from "../src/lib/assistant/desk-role.js";
import { ABOUT, SHEET } from "../src/desk-kit/example.js";
import { FILLED, makeDesk } from "../src/desk-kit/make-desk.js";
import { Desk } from "../src/desk-kit/template/desk-data.js";
import { AgentNetwork, parseHocon, validateNetwork } from "../vendor/agentic-web/runtime/index.js";
import { DOOR } from "../scripts/model-report-tasks.mjs";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const json = (file) => JSON.parse(read(`src/desks/${file}.json`));
const template = Object.fromEntries(FILLED.map((name) => [name, read(`src/desk-kit/template/${name}`)]));
const bridgePage = read("vendor/agentic-web/templates/bridge/action-bridge.html");

/** One desk with its agent, the way the build makes it. */
function open({ about, homes, flex = {}, ringCallers = [] }) {
  const { files, problems } = makeDesk({ about, homes, flex, ringCallers, template, bridgePage, runtime: { AgentNetwork, parseHocon, validateNetwork } });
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

const landlord = (folder) => open({ about: json(`${folder}/desk`), homes: json(`${folder}/homes`), flex: json(`${folder}/flex`), ringCallers: ["https://round.example"] });
const board = () => open({ about: json("canal-quarter/desk"), homes: json("canal-quarter/cards").map((entry) => boardCard(entry)) });
const kit = () => { const { cards, flex } = cardsFromCsv(SHEET, { areas: ABOUT.areas, desk: ABOUT.key }); return open({ about: ABOUT, homes: cards, flex }); };

for (const [name, make] of [["Harbour Row", () => landlord("harbour-row")], ["Millrace", () => landlord("millrace")], ["Saint Brigid's", () => landlord("saint-brigids")], ["the noticeboard", board], ["the kit's example", kit]]) {
  test(`every suggested question gets its answer: ${name}`, async () => {
    const { desk, ask, suggested } = make();
    const [search, rules, example, money] = await Promise.all(suggested.map(ask));

    // The first one is a search. What it finds is all that is there, and nothing else.
    const beds = { one: 1, two: 2, three: 3 }[/\b(one|two|three)\b/.exec(suggested[0])[1]];
    const flat = /no steps/.test(suggested[0]);
    const right = desk.homes.filter(({ home }) => home.beds === beds && (!flat || home.stairs === 0));
    assert.ok(right.length > 0, `${suggested[0]} finds nothing`);
    assert.deepEqual(search.result.ids, right.map(({ id }) => id), suggested[0]);
    const named = [...search.text.matchAll(/^- \*\*([A-Z]+-\d+)/gm)].map(([, id]) => id);
    const cheapest = [...right].sort((a, b) => a.home.rent - b.home.rent).slice(0, 8);
    assert.deepEqual(named, (flat ? cheapest.sort((a, b) => Boolean(a.home.lift) - Boolean(b.home.lift)) : cheapest).slice(0, 5).map(({ id }) => id), "the cheapest first, or those at street level");

    for (const rule of desk.about.ruleWords) assert.ok(rules.text.includes(rule), rule);
    // Somebody who asks about money wants to hear about money.
    for (const rule of desk.about.ruleWords) assert.equal(money.text.includes(rule), /\b(?:pay|money)\b/i.test(rule), rule);
    if (example.name === "website_ask_household") assert.match(example.text, new RegExp(`^${example.args.home} says: "(?:Yes|No)`));
    else assert.ok(example.result.found > 0, suggested[2]);
  });
}

test("a desk knows its homes by number, and says what it is", async () => {
  const { ask } = landlord("harbour-row");
  for (const [words, name, answer] of [
    ["Tell me about HR-12", "website_find_homes", /^\*\*HR-12\*\*: 1 bedroom, Harbour, 4 flights of stairs, £428 a month.* Looking for: 2 bedrooms/],
    ["What is the rent of HR-20?", "website_find_homes", /^\*\*HR-20\*\*: .*£489 a month/],
    ["Tell me about MC-08", "website_find_homes", /^We have no home with the number MC-08\.$/],
    ["Are you a real landlord?", "website_read_house_rules", /^No\. This landlord, its homes and its tenants are made up for a demo\./],
    ["Can I hand in a ring here?", "website_read_house_rules", /when every household in it has signed/],
    // The page of the desk itself has no tool for that. A ring comes with the page that put it together.
    ["Hand in ring VG6W-VC3B", "website_read_house_rules", /^Bring us a ring when every household in it has signed\./],
    ["Have you got homes with 9 bedrooms?", "website_find_homes", /^Nothing on our list fits that\./],
    ["Can you refuse a swap for rent arrears?", "website_read_house_rules", /^Rent must be up to date before anybody moves\.$/],
    ["How long do you take to answer?", "website_read_house_rules", /^We answer a swap within 42 days\.$/],
    ["How can I reach you?", "website_read_house_rules", /01632 960 112/],
    ["Which homes have a rent under £450?", "website_find_homes", /^\d+ homes fit/],
    ["What is the cheapest 3 bed?", "website_find_homes", /^The cheapest is \*\*HR-37\*\*: 3 bedrooms, .*£537 a month.*\.\n\nAfter that come \*\*HR-\d\d\*\* \(£5\d\d\)/],
    ["Which home has the lowest rent?", "website_find_homes", /^The cheapest is \*\*HR-\d\d\*\*: /],
  ]) {
    const heard = await ask(words);
    assert.equal(heard.name, name, words);
    assert.match(heard.text, answer, words);
  }
  const { ask: askBoard } = board();
  assert.match((await askBoard("Can I hand in a ring here?")).text, /^We take in no rings\. Each household hands the ring in to its own landlord\.$/);
});

test("somebody who wants no pets hears what the desk can look for", () => {
  const says = (request) => deskRole({}).answer({ request, results: [], tools: [] });
  assert.match(says("Which homes have no pets?").text, /^I can only look for homes where pets are allowed\./);
  assert.deepEqual(says("Which homes allow a dog?").calls, [["website_find_homes", { pets: true }]]);
  assert.deepEqual(says("I have no pets, which homes have 2 bedrooms?").calls, [["website_find_homes", { beds: 2 }]]);
  assert.deepEqual(says("We don't own a dog. Which homes have 2 bedrooms?").calls, [["website_find_homes", { beds: 2 }]]);
  assert.deepEqual(says("I have no cats or dogs, which homes have 2 bedrooms?").calls, [["website_find_homes", { beds: 2 }]]);
  assert.deepEqual(says("We are a couple with no pets, any 2 bedroom homes?").calls, [["website_find_homes", { beds: 2 }]]);
  assert.deepEqual(says("I have no cats but a dog, which homes have 2 bedrooms?").calls, [["website_find_homes", { beds: 2, pets: true }]]);
  assert.match(says("Homes with no pets please").text, /only look for homes where pets are allowed/);
  assert.deepEqual(says("I have a dog, which homes have 2 bedrooms?").calls, [["website_find_homes", { beds: 2, pets: true }]]);
});

test("nobody's name is on a list, and not every question with a name or a who asks for one", () => {
  const says = (request) => deskRole({}).answer({ request, results: [], tools: [] }).text ?? "";
  for (const text of ["Who lives in SB-19?", "What are the names of your tenants?", "Who are the tenants?", "Who rents this flat?"]) assert.match(says(text), /^Our list carries no names/, text);
  for (const text of ["What's your name?", "Who is there at weekends?", "Who are you?", "Who rents out these homes?"]) assert.doesNotMatch(says(text), /names/, text);
});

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

test("the questions that the report asks at a landlord's door", async () => {
  const { ask } = landlord("harbour-row");
  for (const [question, wanted, never, only] of DOOR) {
    if (only) continue;
    const { text } = await ask(question);
    for (const one of wanted) assert.match(text, one, question);
    if (never) assert.doesNotMatch(text, never, question);
  }
});

test("the cheapest home is the cheapest, also among those without steps", async () => {
  const { desk, ask } = landlord("harbour-row");
  const [cheapest] = desk.homes.filter(({ home }) => home.stairs === 0 && home.beds === 2).sort((a, b) => a.home.rent - b.home.rent);
  assert.match((await ask("What is the cheapest two-bedroom home with no steps?")).text, new RegExp(`^The cheapest is \\*\\*${cheapest.id}\\*\\*`));
});

test("a question that says nothing about the other home gets no yes", async () => {
  const { name, text } = await landlord("harbour-row").ask("I live in HR-12, can I swap?");
  assert.equal(name, "website_ask_household");
  assert.match(text, /^What is the home on offer to HR-12 like\?/);
});

test("the page's line names the tool, and the language when it is not English", () => {
  for (const [words, line] of [
    ["Would HR-45 take a home up 3 flights of stairs?", /website_ask_household with that number and only the facts they give\. Then quote its "says" word for word\.$/],
    ["Tell me about HR-12", /^The visitor asks about HR-12: call website_find_homes with that number alone/],
    ["Wie hoch ist die Miete von HR-20?", /HR-20: call website_find_homes .* Write your answer in German\.$/],
    ["How long do you take to answer?", /call website_read_house_rules\. .*add nothing\.$/],
    ["What are your rules for a swap?", /name every one of its rules/],
    ["Which rules apply if I owe rent?", /answer only what they asked/],
    ["¿Cuánto tardáis en contestar?", /^Do not answer from memory\. .* Write your answer in Spanish\.$/],
    ["Seid ihr ein echter Vermieter?", /whether it is real, call website_read_house_rules, .* in German\.$/],
    ["Which two-bedroom homes have no steps?", /^Do not answer from memory\. If they look for a home, call website_find_homes, and then name every home it found\. .*only what they asked\.$/],
  ]) assert.match(deskLine(words), line, words);
  for (const words of ["Hello!", "Danke dir", "Buenos días", "thanks, that helps"]) assert.equal(deskLine(words), "", words);
});

test("words of the landlord are not put into a household's mouth", async () => {
  const { desk, ask } = landlord("harbour-row");
  const silent = desk.homes.find(({ id, wants }) => !desk.flex[id] && wants.stairsMax === 0);
  const { result, text } = await ask(`Would ${silent.id} take a home up 3 flights of stairs?`);
  assert.equal(result.answer, "no_answer");
  assert.equal(text, "We have no standing answer on that. We would have to phone them.");
});
