// The desk kit: a sheet becomes a desk, mistakes are named, and the ZIP file opens.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { COLUMNS, cardsFromCsv, csvFromCards } from "../src/lib/csv.js";
import { zip } from "../src/lib/zip.js";
import { FILLED, makeDesk } from "../src/desk-kit/make-desk.js";
import { AgentNetwork, parseHocon, validateNetwork } from "../vendor/agentic-web/runtime/index.js";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const template = Object.fromEntries(FILLED.map((name) => [name, read(`src/desk-kit/template/${name}`)]));
const bridgePage = read("vendor/agentic-web/templates/bridge/action-bridge.html");
const runtime = { AgentNetwork, parseHocon, validateNetwork };
const about = JSON.parse(read("src/desks/harbour-row/desk.json"));
const homes = JSON.parse(read("src/desks/harbour-row/homes.json"));
const flex = JSON.parse(read("src/desks/harbour-row/flex.json"));

test("a list survives the way into a sheet and back", () => {
  const { cards, problems } = cardsFromCsv(csvFromCards(homes), { areas: about.areas, desk: about.key });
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
  assert.ok(COLUMNS.includes("want_rent_max"));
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
  for (const [name, text] of files) assert.doesNotMatch(text, /<<\w+>>/, `${name} has an empty place`);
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
