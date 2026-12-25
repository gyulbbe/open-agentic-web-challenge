// The desk kit: a sheet becomes a desk, mistakes are named, and the ZIP file opens.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { cardsFromCsv } from "../src/lib/csv.js";
import { FIELDS, readField } from "../src/lib/swap-card.js";
import { zip } from "../src/lib/zip.js";
import { ABOUT, SHEET } from "../src/desk-kit/example.js";
import { FILLED, makeDesk } from "../src/desk-kit/make-desk.js";
import { checkLink, letter, wayOf } from "../src/desk-kit/template/bridge/delivery.js";
import { Desk } from "../src/desk-kit/template/desk-data.js";
import { makeSigner, moveTerms, signYes, unpackLink } from "../src/lib/ring-terms.js";
import { AgentNetwork, parseHocon, validateNetwork } from "../vendor/agentic-web/runtime/index.js";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const template = Object.fromEntries(FILLED.map((name) => [name, read(`src/desk-kit/template/${name}`)]));
const bridgePage = read("vendor/agentic-web/templates/bridge/action-bridge.html");
const runtime = { AgentNetwork, parseHocon, validateNetwork };
const about = JSON.parse(read("src/desks/harbour-row/desk.json"));
const homes = JSON.parse(read("src/desks/harbour-row/homes.json"));
const flex = JSON.parse(read("src/desks/harbour-row/flex.json"));

/** The list as somebody's spreadsheet program would save it. */
function sheetOf(cards) {
  const words = (value) => (value === null ? "" : value === true ? "yes" : value === false ? "no" : Array.isArray(value) ? value.map((slug) => about.areas[slug]).join(", ") || "any" : String(value));
  const quote = (text) => (/[",\n]/.test(text) ? `"${text.replace(/"/g, "\"\"")}"` : text);
  const rows = cards.map((card) => [card.id, ...Object.keys(FIELDS).map((name) => words(readField(card, name))), card.note].map(quote).join(","));
  return [["ref", ...Object.keys(FIELDS), "note"].join(","), ...rows].join("\n");
}

test("a list survives the way through a sheet", () => {
  const { cards, problems } = cardsFromCsv(sheetOf(homes), { areas: about.areas, desk: about.key });
  assert.deepEqual(problems, []);
  assert.deepEqual(cards.map(({ id, home, household, wants, from, to }) => ({ id, home, household, wants, from, to })), homes.map(({ id, home, household, wants, from, to }) => ({ id, home, household, wants, from, to })));
});

test("sheets from other programs and people are read, and mistakes are named by row", () => {
  const sheet = "\uFEFFRef;Home beds;home_area;home stairs;people;want_beds_min;want_beds_max;note\r\nA-1;2;Harbour;1;2;2;2;\"Sea; and \"\"sun\"\"\"\r\nA-2;many;Harbour;1;2;2;2;\r\nA-1;2;Harbour;1;2;2;2;\r\n;2;Harbour;1;2;2;2;x\r\n";
  const { cards, problems } = cardsFromCsv(sheet, { areas: about.areas });
  assert.equal(cards[0].note, "Sea; and \"sun\"");
  assert.equal(cards[0].home.area, "harbour");
  assert.deepEqual([...new Set(problems.map((one) => one.row))], [3, 4, 5]);
  assert.match(cardsFromCsv("home;beds\n1;2").problems[0].why, /"ref" column/);
});

test("a sheet can say what a household would also take, and the desk answers with it", async () => {
  const { cards, flex, problems } = cardsFromCsv(SHEET, { areas: ABOUT.areas, desk: ABOUT.key });
  assert.deepEqual(problems, []);
  assert.deepEqual(cards.map(({ id, ask }) => [id, ask]), [["NL-01", ["stairs"]], ["NL-02", []], ["NL-03", ["rent", "area"]], ["NL-04", []]]);
  const desk = new Desk(ABOUT, cards, flex);
  const ask = async (home, offered) => { const { answer, says } = await desk.askHousehold({ home, beds: 3, stairs: 0, lift: false, area: "Canalside", rent: 640, pets: true, ...offered }); return [answer, says]; };
  assert.deepEqual(await ask("NL-03", { area: "Northgate" }), ["yes", "Yes, Northgate would do as well."]);
  assert.deepEqual(await ask("NL-03", { rent: 700 }), ["no", "No. That is further than they said they could go."]);
  assert.equal((await ask("NL-01", { beds: 2, rent: 500, stairs: 2 }))[1], "Yes, two flights would do, if there is room for the pram downstairs.");
});

test("a landlord's own system can answer for its households, and then no public file does", async (t) => {
  const mine = { ...ABOUT, answers: "https://net-loft.example/swap-answers" };
  const { cards, flex: told } = cardsFromCsv(SHEET, { areas: ABOUT.areas, desk: ABOUT.key });
  const { files, problems } = makeDesk({ about: mine, homes: cards, flex: told, template, bridgePage, runtime });
  assert.deepEqual([problems, files.get("flex.json")], [[], "{}\n"]);
  assert.match(makeDesk({ about: { ...mine, answers: "http://net-loft.example/" }, homes: cards, template, bridgePage, runtime }).problems[0], /"answers" needs an address that begins with https/);

  const desk = new Desk(JSON.parse(files.get("desk.json")), cards, JSON.parse(files.get("flex.json")));
  const offer = { home: "NL-01", beds: 2, stairs: 2, lift: false, area: "Canalside", rent: 500, pets: true };
  let reply = { answer: "yes", says: " Two flights would do. " };
  const sent = [];
  t.mock.method(globalThis, "fetch", async (url, { body }) => { sent.push([url, JSON.parse(body)]); return Response.json(reply); });
  const asked = async (more) => { const { answer, says } = await desk.askHousehold({ ...offer, ...more }); return [answer, says]; };
  assert.deepEqual(await asked(), ["yes", "Two flights would do."]);
  assert.deepEqual(sent, [["https://net-loft.example/swap-answers", { v: 1, desk: "net_loft_homes", home: "NL-01", topics: ["stairs"], offered: { beds: 2, stairs: 2, lift: false, area: "canalside", rent: 500, pets: true, outdoor: null } }]]);
  assert.deepEqual(await asked({ stairs: 1 }), ["yes", "Yes. That already fits the card."]);
  assert.equal(sent.length, 1, "nobody is asked what the card says already");
  for (reply of [{}, { answer: "yes" }, { answer: "sure", says: "x" }, { answer: "yes", says: 5 }, null]) assert.deepEqual(await asked(), ["no_answer", "Our office did not answer that. Please ask again later."], JSON.stringify(reply));
  globalThis.fetch.mock.mockImplementation(async () => { throw new TypeError("offline"); });
  assert.equal((await asked())[0], "no_answer");
});

test("a desk is a valid agent network that shares only what it says", () => {
  const { files, problems } = makeDesk({ about, homes, flex, ringCallers: ["https://round.example"], template, bridgePage, runtime });
  assert.deepEqual(problems, []);
  const network = JSON.parse(files.get("harbour_row.network.json"));
  const [desk] = network.tools;
  assert.deepEqual(desk.allow.to_upstream.sly_data, ["swap_list_harbour_row", "desk_answer", "ring_receipt"]);
  const manifest = JSON.parse(files.get("agent-manifest.json"));
  assert.equal(manifest.networks[0].front_man, desk.name);
  assert.deepEqual(manifest.networks[0].sample_queries, network.metadata.sample_queries);
  assert.deepEqual(manifest.allowed_peers, []);
  assert.ok(files.has(".well-known/harbour-row.json"));
  for (const [name, text] of files) assert.doesNotMatch(text, /<<|>>/, `${name} has an empty place`);
});

test("a desk that takes in no rings does not offer it", () => {
  const made = (ringCallers) => makeDesk({ about, homes, flex, ringCallers, template, bridgePage, runtime }).files;
  for (const [callers, takes] of [[["https://round.example"], true], [[], false]]) {
    const files = made(callers);
    const [desk] = JSON.parse(files.get("harbour_row.network.json")).tools;
    assert.equal(desk.tools.includes("website_hand_in_ring"), takes);
    assert.equal(desk.instructions.includes("website_hand_in_ring"), takes);
    assert.equal(/say that you take in none/.test(desk.instructions), !takes);
    assert.equal(/takes in signed rings/.test(desk.function.description), takes);
    assert.equal(JSON.parse(files.get("agent-manifest.json")).actions.agentTools.includes("hand_in_ring"), takes);
  }
});

test("a name with markup in it stays text", () => {
  const { files } = makeDesk({ about: { ...about, name: "<img src=x onerror=alert(1)>\"Row\"" }, homes, flex, template, bridgePage, runtime });
  assert.doesNotMatch(files.get("index.html"), /<img src=x/);
  JSON.parse(files.get("agent-manifest.json"));
});

test("mistakes stop the kit with a reason", () => {
  const bad = makeDesk({ about: { ...about, key: "Harbour Row", areas: {} }, homes: [homes[0], homes[0]], flex: { "XX-1": [] }, template, bridgePage, runtime });
  assert.equal(bad.files.size, 0);
  for (const words of [/key needs/, /at least one area/, /twice/, /no such home/]) assert.ok(bad.problems.some((one) => words.test(one)), String(words));
  for (const prefix of ["NEW", "AD"]) assert.match(makeDesk({ about: { ...about, prefix }, homes, flex, template, bridgePage, runtime }).problems[0], /means something else already/);
});

test("a desk that takes in rings says how they reach the landlord", () => {
  const details = { ...about, madeUp: false, contact: {} };
  const problems = (more, ringCallers = ["https://round.example"]) => makeDesk({ about: { ...details, ...more }, homes, flex, ringCallers, template, bridgePage, runtime }).problems;
  assert.match(problems({})[0], /Signed rings have to arrive somewhere/);
  assert.match(problems({ inbox: "http://landlord.example/rings" })[0], /begins with https/);
  for (const more of [{ contact: { email: "swaps@landlord.example" } }, { inbox: "https://landlord.example/rings" }, { madeUp: true }]) assert.deepEqual(problems(more), []);
  assert.deepEqual(problems({}, []), [], "a desk that only shows its list needs neither");
  assert.deepEqual([{ madeUp: true, inbox: "https://x.example" }, { inbox: "https://x.example", contact: { email: "a@b.example" } }, { contact: { email: "a@b.example" } }].map(wayOf), ["demo", "inbox", "email"]);
});

test("a tenant's email brings the landlord a ring of five that can be checked", async () => {
  const ids = homes.slice(0, 5).map((card) => card.id);
  const ring = { homes: ids, moves: ids.map((from, i) => ({ from, to: ids[(i + 1) % 5] })), window: { from: "2027-02-01", to: "2027-04-15" } };
  const yeses = await Promise.all(ring.moves.map(async (_, i) => signYes(await makeSigner(), moveTerms(ring, i))));
  const desk = new Desk({ ...about, madeUp: false, contact: { email: "swaps@harbour-row.example" } }, homes, flex);
  const receipt = desk.receiptFor(await desk.checkRing({ ring, yeses }));
  const link = await checkLink({ ring, yeses }, "https://harbour-row.example/desk/");
  const { href, text } = letter(desk.about, { receipt, ring, link, tenant: { name: "Ann & Bob", tenancy: "HR/1?2=3" } });
  assert.ok(href.length < 2000, `Chrome on Windows opens no email link of ${href.length} letters`);
  const { protocol, pathname, searchParams } = new URL(href);
  assert.deepEqual([protocol, pathname, searchParams.get("subject")], ["mailto:", "swaps@harbour-row.example", `Home swap, reference ${receipt.reference}`]);
  const body = searchParams.get("body");
  assert.equal(body, text);
  assert.match(body, /Name: Ann & Bob\r\nTenancy number: HR\/1\?2=3\r\n/);
  const papers = await unpackLink(/https:\/\/harbour-row\.example\/desk\/#ring=(\S+)$/.exec(body)[1]);
  assert.equal((await desk.checkRing(papers)).signed, 5);
});

test("the ZIP file holds every file, letter for letter", async () => {
  const files = new Map([["desk/a.txt", "hello ".repeat(200)], ["desk/ü.bin", new Uint8Array([1, 2, 3])]]);
  const bytes = Buffer.from(await (await zip(files)).arrayBuffer());
  const end = bytes.length - 22;
  assert.equal(bytes.readUInt32LE(end), 0x06054b50);
  let at = bytes.readUInt32LE(end + 16);
  for (const [name, content] of files) {
    assert.equal(bytes.readUInt32LE(at), 0x02014b50);
    const [method, packed, plain, long, offset] = [bytes.readUInt16LE(at + 10), bytes.readUInt32LE(at + 20), bytes.readUInt32LE(at + 24), bytes.readUInt16LE(at + 28), bytes.readUInt32LE(at + 42)];
    assert.equal(bytes.toString("utf8", at + 46, at + 46 + long), name);
    const start = offset + 30 + bytes.readUInt16LE(offset + 26) + bytes.readUInt16LE(offset + 28);
    const body = bytes.subarray(start, start + packed);
    const text = method === 8 ? inflateRawSync(body) : body;
    assert.equal(text.length, plain);
    assert.deepEqual(text, Buffer.from(content));
    at += 46 + long;
  }
});
