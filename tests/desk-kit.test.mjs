// The desk kit: a sheet becomes a desk, mistakes are named, and the ZIP file opens.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { gapWords, lengthWords } from "../src/lib/count-swaps.js";
import { ALSO, cardsFromCsv, leftWords, sheetSays, sheetText } from "../src/lib/csv.js";
import { FIELDS, readField } from "../src/lib/swap-card.js";
import { zip } from "../src/lib/zip.js";
import { ABOUT, SHEET } from "../src/desk-kit/example.js";
import { aboutProblems, FILLED, makeDesk } from "../src/desk-kit/make-desk.js";
import { checkLink, letter, wayOf } from "../src/desk-kit/template/bridge/delivery.js";
import { Desk } from "../src/desk-kit/template/desk-data.js";
import { makeSigner, moveTerms, signYes, unpackLink } from "../src/lib/ring-terms.js";
import { deskFiles, neededBy } from "../scripts/shared-files.mjs";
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
  assert.deepEqual(cardsFromCsv("flat;size\n1;2").problems.map(({ why }) => why), ["No column says the number of each home. Call it \"ref\".", "No column says how many bedrooms each home has. Call it \"bedrooms\".", "No column says how many bedrooms each household needs next. Call it \"bedrooms needed\"."]);
});

test("a sheet that a landlord has already is read with the names it uses, and the rest stays out", () => {
  const own = `Property Ref;Tenant;Address;Bedrooms;Area;Floor;Lift;Monthly rent;Pets;Household size;Beds wanted;Areas wanted;Max stairs;Max rent;Comments
QH001;A. Smith;12 Quay Street;Studio;Harbour;3rd floor;No;£1,250.00;yes;1;1;Canalside;1;1,400;in arrears
QH 2;B. Jones;13 Quay Street;2;Canalside;Second;yes;498,50;;3;3;any;;600;
3;C. Brown;14 Quay Street;1;Harbour;Ground;no;400;no;1;2;Harbour or Canalside;0;500;`;
  assert.deepEqual(sheetSays(own), { areas: ["Harbour", "Canalside"], prefix: "" }, "one of the three numbers has no letters");
  const { cards, problems, left } = cardsFromCsv(own, { areas: { harbour: "Harbour", canalside: "Canalside" }, desk: "quay", prefix: "QH" });
  assert.deepEqual(problems, []);
  assert.deepEqual(left, ["Tenant", "Address", "Comments"]);
  assert.doesNotMatch(JSON.stringify(cards), /Smith|Street|arrears/);
  assert.deepEqual(cards.map(({ id, home, household, wants }) => [id, home.beds, home.stairs, home.lift, home.rent, household.people, wants.bedsMin, wants.areas, wants.stairsMax, wants.rentMax]), [
    ["QH-001", 0, 3, false, 1250, 1, 1, ["canalside"], 1, 1400],
    ["QH-2", 2, 0, true, 499, 3, 3, [], null, 600],
    ["QH-3", 1, 0, false, 400, 1, 2, ["harbour", "canalside"], 0, 500],
  ]);
  assert.equal(gapWords(cards), "1 home can join no ring yet, because its card does not say: most flights of stairs (want_stairs_max). 1 household can take no stairs, and its card does not say whether a lift would do (want_lift_ok). Until then, homes with a lift are left out for it.");
  assert.equal(gapWords(homes), "");
  assert.equal(lengthWords({ length: 2000 }), "");
  assert.equal(lengthWords({ length: 5000 }), "A page that asks for this list looks through its first 2,000 homes only. Make one desk for each area, so that the other 3,000 homes can be found too.");
});

test("a damaged sheet is refused with the place of the damage, and never half read", () => {
  const head = "ref,bedrooms,bedrooms needed,note";
  assert.deepEqual(cardsFromCsv(`${head}\nA-1,1,2,\nA-2,1,2,"Near the park\nA-3,1,2,\nA-4,1,2,`), { cards: [], flex: {}, left: [], notes: [], rows: 0, problems: [{ row: 3, why: "A quotation mark opens here and never closes, so the rest of the sheet runs into one cell. Close it, or take it out." }] });
  assert.deepEqual(cardsFromCsv(`${head}\nA-1,1,2,"Near the ""old"" park"`).problems, []);
  assert.deepEqual(cardsFromCsv(`${head}\n`).problems, [{ row: 2, why: "There are headings, but no homes below them." }]);
});

test("a sheet in the old letters of Excel is read like any other", () => {
  const sheet = "ref;rent;note\nA-1;£428;Café";
  const old = Uint8Array.from(sheet, (letter) => letter.codePointAt(0));
  const wide = Uint8Array.from([0xff, 0xfe, ...[...sheet].flatMap((letter) => [letter.codePointAt(0), 0])]);
  for (const bytes of [old, wide, new TextEncoder().encode(sheet)]) assert.equal(sheetText(bytes), sheet);
});

test("a site that may bring rings is named as a site", () => {
  const wrong = (...sites) => aboutProblems(ABOUT, sites).filter((one) => /ringCallers/.test(one)).length;
  assert.deepEqual([wrong("https://example.org", "http://localhost:4100"), wrong("https://example.org/page"), wrong("localhost:4400"), wrong("foo")], [0, 1, 1, 1]);
});

test("an address in the place of a home number never gets onto a public list, and a rent by the week becomes one by the month", () => {
  const { cards, problems } = cardsFromCsv("Property,Weekly rent,Bedrooms,Bedrooms needed\n12 Quay Street,100,1,2\nHR-7,\"£99.50\",1,2", { prefix: "HR" });
  assert.deepEqual([cards.map(({ id, home }) => [id, home.rent]), problems.length], [[["HR-7", 431]], 1]);
  assert.deepEqual(cardsFromCsv("Ref;Rent;Bedrooms;Bedrooms needed\nHR-7;£98 pw;1;2\nHR-8;£428 pcm;1;2").cards.map(({ home }) => home.rent), [425, 428]);
  assert.match(problems[0].why, /^The ref "12 Quay Street" is no home number\. Write one such as HR-12, or only 12\. An address has no place on a public list\.$/);
  assert.deepEqual(sheetSays("Ref,Area\nqh1,12 Quay Street\nQH2,Harbour"), { areas: [], prefix: "QH" });
});

test("a rent column that does not say so is by the week when its amounts are", () => {
  const read = (head, ...rows) => { const { cards, notes, problems } = cardsFromCsv(`Ref,Bedrooms,Bedrooms needed,${head}\n${rows.map((cells, i) => `QH${i + 1},1,2,${cells}`).join("\n")}`, { prefix: "QH" }); assert.deepEqual(problems, []); return { rents: cards.map(({ home, wants }) => [home.rent, wants.rentMax]), notes }; };
  const too = read("Weekly rent,Max rent", "98,120", "£104.20,£130", ",£520 pcm");
  assert.deepEqual(too.rents, [[425, 520], [452, 563], [null, 520]], "what a cell says of itself counts");
  assert.deepEqual(too.notes, ["The amounts under \"Max rent\" count as rents by the week, like those under \"Weekly rent\"."]);
  assert.deepEqual(read("Rent,Max rent p/w", "98,120", "104,130").rents, [[425, 520], [451, 563]]);
  assert.deepEqual(read("Weekly rent,Max rent", "98,520", "104,560"), { rents: [[425, 520], [451, 560]], notes: [] }, "£520 is no rent by the week here");
  assert.deepEqual(read("Rent £ pcm,Max rent (£ per month)", "428,560"), { rents: [[428, 560]], notes: [] });
  const none = read("Rent,Max rent", "98,120", "104,130");
  assert.deepEqual(none.rents, [[98, 120], [104, 130]]);
  assert.deepEqual(none.notes, ["Rent", "Max rent"].map((title) => `The amounts under "${title}" count as rents by the month. If they are by the week, call the column "${title} per week".`));
  assert.deepEqual(read("Rent per week,Max rent per week", "98,120").rents, [[425, 520]], "the name that the note gives is one that the kit reads");
});

test("two numbers in a cell are a range, a sum, or something that the kit does not guess", () => {
  const wants = (head, ...cells) => cardsFromCsv(`Ref,Bedrooms,${head}\n${cells.map((cell, i) => `QH${i + 1},1,${cell}`).join("\n")}`, { prefix: "QH" });
  const ends = (...given) => wants(...given).cards.map((card) => [card.wants.bedsMin, card.wants.bedsMax]);
  assert.deepEqual(ends("Bedrooms needed", "2", "2-3", "2 or 3 bed", "3/2", "2+", "at least 2", "Studio or 1", "any", "2 bedrooms"), [[2, null], [2, 3], [2, 3], [2, 3], [2, 8], [2, 8], [0, 1], [0, 8], [2, null]]);
  const min = wants("Min bedrooms", "2", "2-3");
  assert.deepEqual([min.cards.map((card) => [card.wants.bedsMin, card.wants.bedsMax]), min.notes], [[[2, 8], [2, 3]], ["A number under \"Min bedrooms\" counts as \"or more\", because no column says the most."]]);
  assert.deepEqual(ends("Min bedrooms,Max bedrooms", "2,3", "2,", ",3"), [[2, 3], [2, null], [null, 3]]);
  // Excel makes a day of "2-3".
  for (const cell of ["02-Mar", "2 (3 if possible)", "up to 3", "1 double and 1 single"]) assert.deepEqual(wants("Bedrooms needed", cell).problems, [{ row: 2, why: `QH-1: "${cell}" does not fit the column "Bedrooms needed". Write it like 2, "2 or 3" or 2+.` }], cell);

  const { cards, problems } = cardsFromCsv("Ref,Bedrooms,Bedrooms needed,Household size\nQH1,2B4P,2,2 adults 1 child\nQH2,2 bed flat,2,2+1\nQH3,3 (1 double),2,\"4 (2 adults, 2 children)\"\nQH4,2-3,2,1\nQH5,2,2,\"2 adults, child 5\"", { prefix: "QH" });
  assert.deepEqual(cards.map(({ id, home, household }) => [id, home.beds, household.people]), [["QH-1", 2, 3], ["QH-2", 2, 3], ["QH-3", 3, 4], ["QH-5", 2, null]]);
  assert.deepEqual(problems.map(({ row, why }) => `${row} ${why}`), ["5 QH-4: \"2-3\" does not fit the column \"Bedrooms\".", "6 QH-5: \"2 adults, child 5\" does not fit the column \"Household size\"."]);
});

test("a phone number, an address or an email in somebody's own words stays off the list", () => {
  const sheet = (...notes) => cardsFromCsv(`Ref,Bedrooms,Bedrooms needed,Own words,would_rent_max,would_say\n${notes.map((note, i) => `QH${i + 1},1,2,${note}`).join("\n")}`, { prefix: "QH" });
  const { cards, flex, problems } = sheet("Call Anna on 07700 900123,,", "\"Write to anna@example.org, please\",,", "We are at 12 Rose Lane,,", "Our flat in NE1 4XF is warm,,", "\"Third floor, 2 cats, £1,050 until 01/06/2027\",600,Ring 01632 960 112 first");
  assert.deepEqual(cards.map(({ note }) => note), ["", "", "", "", "Third floor, 2 cats, £1,050 until 01/06/2027"]);
  assert.deepEqual(problems.map(({ row, why }) => `${row} ${why}`), [["Own words", "a phone number"], ["Own words", "an email address"], ["Own words", "an address"], ["Own words", "a postcode"], ["would_say", "a phone number"]].map(([title, what], i) => `${i + 2} QH-${i + 1}: the words under "${title}" hold ${what}, and anybody can read the list. Take it out.`));
  assert.equal(flex["QH-5"][0].says, "Yes, up to £600 a month.");
});

test("a long reference is no home number, and the kit says what to do", () => {
  const read = (head, ...refs) => cardsFromCsv(`${head},Bedrooms,Bedrooms needed\n${refs.map((ref) => `${ref},1,2`).join("\n")}`, { prefix: "QH" });
  for (const ref of ["100012345678", "RV/0012/A", "QH-123456"]) assert.match(read("Ref", ref).problems[0].why, /is no home number\. Write one such as QH-12, or only 12\. If your own references are longer, give each home a short number in a column called "ref"\.$/, ref);
  assert.deepEqual(read("Property Ref,Ref", "RV/0012/A,1", "RV/0013/A,2").cards.map(({ id }) => id), ["QH-1", "QH-2"], "the column with the kit's own name counts");
  assert.match(read("UPRN", "100012345678").problems[0].why, /^No column says the number of each home/, "such a number leads to an address");
});

test("the kit reads names with their unit, and says which columns it does not know", () => {
  const { cards, left } = cardsFromCsv("Ref,Bedrooms,Bedrooms needed,Pets allowed Y/N,Lift (yes/no),Tenant,Needs\nQH1,1,2,Y,N,A. Smith,wet room", { prefix: "QH" });
  assert.deepEqual([cards[0].home.pets, cards[0].home.lift, left], [true, false, ["Tenant", "Needs"]]);
  assert.equal(leftWords(left), "Columns that stay out of the desk: Tenant, Needs. The kit does not know what \"Needs\" means. If a swap needs it, take a name from its list.");
  assert.equal(leftWords(["Tenant"]), "Columns that stay out of the desk: Tenant.");
  assert.equal(leftWords([]), "");
});

test("a cell with the rent by the month and by the week has both", () => {
  const rents = (head, ...cells) => cardsFromCsv(`Ref,Bedrooms,Bedrooms needed,${head}\n${cells.map((cell, i) => `QH${i + 1},1,2,${cell}`).join("\n")}`, { prefix: "QH" }).cards.map((card) => card.home.rent);
  assert.deepEqual(rents("Rent", "£428 pcm (£98 pw)", "£98 pw", "428"), [428, 425, 428]);
  assert.deepEqual(rents("Weekly rent", "£428 pcm", "98.50", ""), [428, 427, null]);
});

test("dates and floors in a sheet may stand there as people write them", () => {
  const head = "Ref,Bedrooms,Bedrooms needed,Floor,Max floor,Available from,Move by";
  const { cards, problems } = cardsFromCsv(`${head}\nQH1,1,2,Ground,first,01/02/2027,30 April 2027\nQH2,1,2,2nd floor,Ground,1-Feb-27,\nQH3,1,2,3,any,,30.04.2027`, { prefix: "QH" });
  assert.deepEqual(problems, []);
  assert.deepEqual(cards.map(({ home, wants, from, to }) => [home.stairs, wants.stairsMax, from, to]), [[0, 1, "2027-02-01", "2027-04-30"], [2, 0, "2027-02-01", null], [3, 9, null, "2027-04-30"]]);
  assert.match(cardsFromCsv(`${head}\nQH1,1,2,1,1,4/30/2027,`).problems[0].why, /"4\/30\/2027" does not fit the column "Available from"/, "the words of the sheet, not ours");
});

test("letters that are none do not stop the check", () => {
  for (const prefix of ["Q(", "[", "Q\\"]) {
    assert.equal(cardsFromCsv("Ref,Bedrooms,Bedrooms needed\nQH1,1,2", { prefix }).cards.length, 1, prefix);
    assert.ok(aboutProblems({ ...ABOUT, prefix }, []).includes("The prefix needs one to four capital letters."), prefix);
  }
});

test("no name means two things", () => {
  const names = Object.entries(ALSO).flatMap(([name, words]) => [name, ...words.split(" ")]);
  assert.equal(new Set(names).size, names.length);
  for (const name of Object.keys(ALSO)) assert.ok(name === "ref" || name === "note" || FIELDS[name], name);
  assert.deepEqual(Object.keys(FIELDS).filter((name) => !ALSO[name]), []);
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

test("a desk asks at once for every file that it needs, and for no other", async () => {
  const { files } = makeDesk({ about, homes, flex, template, bridgePage, runtime });
  const copied = new Map((await deskFiles()).map(([from, to]) => [to, from]));
  const names = JSON.parse(files.get("start.json"))["desk-page.js"];
  const data = names.filter((name) => name.endsWith(".json"));
  assert.deepEqual(names, await neededBy("desk-page.js", ["site-actions.js", ...data], (name) => copied.get(name)));
  assert.deepEqual(names.filter((name) => !copied.has(name) && !files.has(name)), []);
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

test("before any script runs, a desk says whose it is, and whether it is made up", () => {
  for (const layout of ["table", "cards", "board"]) {
    for (const madeUp of [true, false]) {
      const page = makeDesk({ about: { ...about, layout, madeUp }, homes, flex, template, bridgePage, runtime }).files.get("index.html");
      assert.deepEqual(page.match(/<h1[^>]*>[^<]*/g).map((title) => title.split(">")[1]), [about.name], layout);
      for (const words of [about.kind, about.tagline, about.about]) assert.ok(page.includes(`>${words}</p>`), `${layout}: ${words}`);
      assert.equal(page.includes(`This ${layout === "board" ? "noticeboard" : "landlord"}, its homes and its tenants are made up`), madeUp);
    }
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
