// What becomes of a message that a small model has filed: code moves a fact to the home that its
// words speak of, and it reads again after a reader that was careless.

import { test } from "node:test";
import assert from "node:assert/strict";
import { NO_NUMBER } from "../src/lib/swap-card.js";
import { onlyPlaces, placesIn } from "../src/site/js/second-opinion.js";
import { open, upTo, use } from "./support/town.mjs";

/** The facts that stay when a reader files these for a message: {field: value}. */
async function filed(message, facts, notebook = open()) {
  notebook.hear(message);
  const { kept } = notebook.saveCard(facts.map(([field, value, quote]) => ({ field, value, quote })));
  return Object.fromEntries(kept.map(({ field, value }) => [field, value]));
}

test("a fact goes to the home that its words speak of", async () => {
  // The reader took the rent now for the limit too, and the garden that they want for one that they have.
  assert.deepEqual(await filed("Wir wohnen in Millrace, zwei Zimmer, 480 Pfund. Wir suchen etwas mit Garten, bis 600 Pfund.", [["home_area", "millrace", "Millrace"], ["home_rent", "480", "480 Pfund"], ["want_rent_max", "480", "480 Pfund"]]), { home_area: "millrace", home_rent: 480 });
  assert.deepEqual(await filed("Paguem no màxim? Pago 480 al mes y puedo pagar hasta 620.", [["home_rent", "480", "480"], ["want_rent_max", "620", "620"]]), { home_rent: 480, want_rent_max: 620 });
});

test("what a landlord allows is told of the home now, also beside a wish", async () => {
  const rule = "evcil hayvana izin yok";
  assert.deepEqual(await filed("Merhaba, kedimle birlikte taşınmak istiyorum. Şimdiki evimde evcil hayvana izin yok.", [["home_pets", "no", rule], ["want_pets", "no", rule]]), { home_pets: false });
});

test("a changed mind is about the next home, when the card knows this one", async () => {
  const notebook = open();
  await filed("Oturduğum ev zemin katta.", [["home_stairs", "0", "zemin katta"]], notebook);
  assert.deepEqual(await filed("Fikrimi değiştirdim, bir kat merdiven çıkabilirim.", [["home_stairs", "1", "bir kat merdiven çıkabilirim"]], notebook), { want_stairs_max: 1 });
});

test("a reader that makes things up gets a second pair of eyes", async () => {
  const says = "Two bedrooms in Northgate, first floor, £470. We need three bedrooms, up to £600.";
  const careless = [["home_beds", "2", "Two bedrooms"], ["people", "4", "a family of four"], ["home_lift", "no", "no lift in the building"], ["want_beds_min", "2", "Two bedrooms"]];
  const read = await filed(says, careless);
  assert.deepEqual([read.home_beds, read.want_beds_min, read.people, read.home_rent, read.want_rent_max, read.home_area], [2, 3, undefined, 470, 600, "northgate"], "code adds what it hears itself, and nothing that nobody wrote");
  const careful = await filed(says, [["home_beds", "2", "Two bedrooms"], ["home_area", "northgate", "Northgate"]]);
  assert.deepEqual(careful, { home_beds: 2, home_area: "northgate" }, "what a careful reader leaves out it leaves out for a reason");
});

test("where they live now is no wish, unless they say so", async () => {
  const now = (words) => ["want_areas", words, "Ropewalks"];
  const card = async () => { const notebook = open(); await filed("I live in Harbour.", [["home_area", "harbour", "Harbour"]], notebook); return notebook; };
  assert.deepEqual((await filed("Near the gurdwara, Ropewalks, please.", [now("harbour, ropewalks")], await card())).want_areas, ["ropewalks"]);
  assert.deepEqual((await filed("The same area, or Ropewalks.", [["want_areas", "harbour, ropewalks", "The same area, or Ropewalks"]], await card())).want_areas, ["harbour", "ropewalks"]);
});

test("a name of an area in the place of a number still tells where they live", async () => {
  const notebook = open();
  notebook.hear("Vivo en Northgate, dos dormitorios.");
  await use(notebook, "save_card", { home_number: "Northgate", home_beds: { words: "dos dormitorios", value: "2" } });
  assert.deepEqual([notebook.card.home.beds, notebook.card.home.area, notebook.card.id], [2, "northgate", NO_NUMBER]);
});

test("code hears a message that names areas and nothing else", async () => {
  for (const text of ["Hill ou Harbour", "Canalside", "Northgate, Millrace", "Harbour und Hill", "the Hill or Canalside"]) assert.equal(onlyPlaces(text), true, text);
  for (const text of ["Harbour ist uns zu laut", "in Harbour bitte gern", "zwei Zimmer"]) assert.equal(onlyPlaces(text), false, text);
  assert.deepEqual(placesIn("Voisimme muuttaa myös Hillille."), ["Hill"]);
  for (const text of ["Wir wohnen in Harbour.", "Ist Harbour schön?", "Είναι καλό το Harbour;"]) assert.deepEqual(placesIn(text), [], text);
  const notebook = await upTo.card();
  notebook.hear("Hill ou Harbour");
  assert.match(await notebook.stepForAgents("Hill ou Harbour"), /want_areas/);
});
