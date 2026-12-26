// What becomes of a message that a small model has filed: code moves a fact to the home that its
// words speak of, and it reads again after a reader that was careless.

import { test } from "node:test";
import assert from "node:assert/strict";
import { NO_NUMBER } from "../src/lib/swap-card.js";
import { onlyPlaces, placesIn } from "../src/site/js/second-opinion.js";
import { open, upTo, use } from "./support/town.mjs";

/** The facts that stay when a reader files these for a message: {field: value}. */
async function filed(message, facts, notebook = open(), english = "") {
  notebook.hear(message);
  if (english) await notebook.stepForAgents(message, async () => english);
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

test("a reader that has looked in the wrong place gets the visitor's own words", async () => {
  // A flat is no studio, and the words of the wish are not about the home now.
  assert.deepEqual(await filed("Fflat 1 stafell wely sy gen i yn Canalside. Dw i eisiau 2 stafell wely.", [["home_beds", "studio", "fflat"], ["want_beds_min", "2", "2 stafell wely"]]), { home_beds: 1, want_beds_min: 2 });
  assert.deepEqual(await filed("Mam kawalerke na parterze w Harbour. Potrzebuje 1 sypialni, bez schodow.", [["home_stairs", "0", "bez schodow"], ["want_stairs_max", "0", "bez schodow"]]), { home_stairs: 0, want_stairs_max: 0 });
  // A "no" by itself, and words that tell of the lift they have now.
  assert.equal((await filed("گراؤنڈ فلور کا گھر چاہیے۔ لفٹ کے بھروسے ہم نہیں رہنا چاہتے۔", [["want_lift_ok", "no", "نہیں"]])).want_lift_ok, false);
  assert.deepEqual(await filed("Живу на пятом этаже, лифт довозит до квартиры. Нужна квартира на первом этаже, чтобы ни от какого лифта не зависеть.", [["home_lift", "yes", "лифт довозит до квартиры"], ["want_lift_ok", "no", "лифт довозит до квартиры"]]), { home_lift: true, want_lift_ok: false });
});

test("code counts a household that a small model has counted wrongly", async () => {
  assert.deepEqual(await filed("هەرسێکمان دەگوازینەوە.", [["people", "2", "هەرسێکمان دەگوازینەوە"]]), { people: 3 });
  const six = ["Jetoj me gruan dhe katër fëmijët në Canalside.", [["people", "5", "me gruan dhe katër fëmijët"]]];
  assert.deepEqual(await filed(...six, open(), "I live with my wife and our four children in Canalside."), { people: 6 });
  assert.deepEqual(await filed("Somos cinco en casa.", [["people", "5", "Somos cinco"]], open(), "There are four of us at home."), { people: 5 }, "a number that stands there is right");
});

test("a card that says how many stairs says no lift too, when they want none", async () => {
  assert.deepEqual(await filed("Asansöre bağlı kalmak istemiyorum, en fazla iki kat merdiven çıkabiliriz.", [["want_stairs_max", "2", "en fazla iki kat merdiven"]]), { want_stairs_max: 2, want_lift_ok: false });
  assert.deepEqual(await filed("I need the ground floor, and no lift please, I don't trust them.", [["want_stairs_max", "0", "the ground floor"]]), { want_stairs_max: 0, want_lift_ok: false });
  // "Or else there has to be a lift" has the word for "not" in it.
  assert.deepEqual(await filed("শাশুড়ি সিঁড়ি ভাঙতে পারেন না, তাই নিচতলা, না হয় লিফট থাকতে হবে।", [["want_stairs_max", "0", "নিচতলা"], ["want_lift_ok", "yes", "yes"]]), { want_stairs_max: 0, want_lift_ok: true });
});

test("no lift now, and later the floor: then there are stairs", async () => {
  const notebook = open();
  await filed("Μένω στο Hill, χωρίς ασανσέρ.", [["home_lift", "no", "χωρίς ασανσέρ"]], notebook);
  assert.deepEqual(await filed("Πρώτος όροφος.", [["home_stairs", "0", "Πρώτος όροφος"]], notebook), { home_stairs: 1 });
});

test("what a small model guesses or puts in the wrong place", async () => {
  assert.deepEqual(await filed("The stairs here are doing my back in. I'm in a one bed in Harbour.", [["home_stairs", "2", "The stairs here"], ["home_beds", "1", "one bed"]]), { home_beds: 1 });
  assert.deepEqual(await filed("I have no pets, and I'm looking for one bedroom.", [["home_pets", "no", "I have no pets"], ["want_beds_min", "1", "one bedroom"]]), { want_pets: false, want_beds_min: 1 });
  assert.deepEqual((await filed("Живу в Harbour, шукаю дві спальні. Район не має значення.", [["home_area", "harbour", "Harbour"], ["want_areas", "harbour", "Harbour"]])).want_areas, []);
  // "Can't take it any longer" is no day.
  assert.equal((await filed("On vit dans une seule chambre et on n'en peut plus.", [["home_beds", "1", "une seule chambre"], ["move_from", "2027-03-01", "on n'en peut plus"]])).move_from, undefined);
});

test("two areas in one short answer are both a wish", async () => {
  const notebook = open();
  for (const [field, value] of Object.entries({ home_beds: "2", home_stairs: "1", home_area: "hill", home_rent: "500", want_beds_min: "2", want_stairs_max: "2" })) notebook.setField(field, value);
  assert.deepEqual((await filed("Northgate या Millrace", [["want_areas", "northgate", "Northgate"]], notebook)).want_areas, ["northgate", "millrace"]);
});

test("what a reader files in two calls is sorted as one", async () => {
  const notebook = open();
  const says = "Mieszkam w Harbour, mam balkon. Szukam mieszkania z dwiema sypialniami.";
  assert.deepEqual(await filed(says, [["home_area", "harbour", "w Harbour"], ["want_outdoor", "yes", "mam balkon"]], notebook), { home_area: "harbour", want_outdoor: true });
  // The second call has the same words for the home now, and they speak of it.
  notebook.saveCard([{ field: "home_outdoor", value: "balcony", quote: "mam balkon" }]);
  assert.deepEqual([notebook.card.home.outdoor, notebook.card.wants.outdoor, notebook.card.home.area], ["balcony", null, "harbour"]);
  // A new message starts afresh: what an older one has told stays.
  await filed("Balkon jest dla mnie ważny, szukam czegoś z balkonem.", [["want_outdoor", "yes", "szukam czegoś z balkonem"]], notebook);
  assert.deepEqual([notebook.card.home.outdoor, notebook.card.wants.outdoor], ["balcony", true]);
});

test("words about one thing are no fact about another", async () => {
  const flat = "I'm in Millrace, one flight up. I want the Harbour or Canalside.";
  const everything = ["home_beds", "home_rent", "people", "want_beds_min", "want_rent_max", "home_stairs"].map((field) => [field, "1", "one flight up"]);
  assert.deepEqual(await filed(flat, everything), { home_stairs: 1 });
  assert.deepEqual(await filed("Vivo sola en Canalside, dos plantas por encima de la planta baja.", [["home_beds", "2", "dos plantas por encima de la planta baja"], ["home_stairs", "2", "dos plantas por encima de la planta baja"]]), { home_stairs: 2 });
  // "No lift" says nothing of how many stairs there are, or may be.
  assert.deepEqual(await filed("Wohne in Hill, zweiter Stock, kein Aufzug. Suche zwei Schlafzimmer.", [["home_stairs", "2", "zweiter Stock"], ["want_stairs_max", "0", "kein Aufzug"]]), { home_stairs: 2 });
  // One word for who moves is enough.
  assert.deepEqual(await filed("Търсим две спални за двама.", [["want_beds_min", "2", "две спални"], ["people", "2", "двама"]]), { want_beds_min: 2, people: 2 });
});

test("a day goes to the end that its words name", async () => {
  assert.deepEqual(await filed("Je peux déménager à partir du 15 février.", [["move_from", "2027-02-15", "15 février"], ["move_to", "2027-02-15", "15 février"]]), { move_from: "2027-02-15" });
  assert.deepEqual(await filed("Musimy się wyprowadzić do końca maja.", [["move_from", "2027-05-01", "do końca maja"]]), { move_to: "2027-05-31" });
  assert.deepEqual(await filed("Eylülden önce taşınmamız gerekiyor.", [["move_from", "2027-09-01", "Eylülden önce"]]), { move_to: "2027-08-31" });
  assert.deepEqual(await filed("Переехать можем с 10 января по конец марта.", [["move_from", "2027-01-10", "с 10 января"], ["move_to", "2027-03-31", "до конца марта"]]), { move_from: "2027-01-10", move_to: "2027-03-31" });
  // What happened in a month is no day for a move.
  assert.deepEqual(await filed("My knee gave up in October. We can go from 1 May.", [["move_from", "2027-10-01", "in October"]]), {});
  assert.deepEqual(await filed("I started using a wheelchair in October.", [["move_from", "2027-10-01", "October"]]), {});
});

test("an animal that comes along is no rule of the landlord", async () => {
  const both = (words) => [["home_pets", "yes", words], ["want_pets", "yes", words]];
  assert.deepEqual(await filed("Mieszkam w Hill, mam psa. Szukam dwóch sypialni.", both("mam psa")), { want_pets: true });
  assert.deepEqual(await filed("Millrace me rehta hoon, kutta saath aayega.", [["home_pets", "yes", "kutta saath aayega"]]), { want_pets: true });
  assert.deepEqual(await filed("Vivo en Harbour y aquí se permiten animales. Tenemos un gato.", [["home_pets", "yes", "animales"], ["want_pets", "yes", "Tenemos un gato"]]), { home_pets: true, want_pets: true });
});

test("an area needs words that name it, or words for anywhere", async () => {
  const all = "harbour, ropewalks, canalside, millrace, hill, northgate";
  assert.equal((await filed("Somewhere quiet is all I ask. Two bedrooms.", [["want_areas", all, "Somewhere quiet"]])).want_areas, undefined);
  assert.equal((await filed("Two bedrooms, anywhere in town.", [["want_areas", all, "anywhere in town"]])).want_areas?.length === 0 || (await filed("Two bedrooms, anywhere in town.", [["want_areas", all, "anywhere in town"]])).want_areas?.length === 6, true);
  // Where they live is not turned down when nobody says so.
  const notebook = open();
  notebook.hear("我住在 Harbour 的单间，一楼，每周90镑。想要一间独立卧室，必须带阳台。");
  const { kept } = notebook.saveCard([{ field: "home_area", value: "harbour", quote: "Harbour" }, { field: "want_beds_min", value: "1", quote: "一间独立卧室" }], "", { words: "Harbour", value: "harbour" });
  assert.deepEqual(kept.map(({ field }) => field), ["home_area", "want_beds_min"]);
  notebook.hear("不要 Harbour");
  assert.equal(notebook.saveCard([], "", { words: "Harbour", value: "harbour" }).kept.find(({ field }) => field === "want_areas")?.value.includes("harbour"), false);
});

test("a rent is what they pay now, unless the words make it a limit", async () => {
  const both = (sum, words) => [["home_rent", sum, words], ["want_rent_max", sum, words]];
  assert.deepEqual(await filed("Mam jedną sypialnię, 480 funtów miesięcznie. Szukam dwóch.", both("480", "480 funtów miesięcznie")), { home_rent: 480 });
  assert.deepEqual(await filed("Szukam dwóch sypialni, najwyżej 600 funtów miesięcznie.", both("600", "600 funtów miesięcznie")), { want_rent_max: 600 });
});

test("one number of bedrooms with one place in the text belongs to one home", async () => {
  // The home now is a studio, and the reader has given it the bedroom that they look for.
  assert.deepEqual(await filed("Mam kawalerkę w Harbour. Potrzebuję 1 sypialni.", [["home_beds", "1", "1 sypialni"], ["want_beds_min", "1", "1 sypialni"]]), { want_beds_min: 1, home_beds: 0 });
  assert.deepEqual(await filed("I live in Harbour and pay £725. I'd go down from 2 bedrooms to 1.", [["home_beds", "2", "from 2 bedrooms"], ["want_beds_min", "1", "down from 2 bedrooms to 1"]]), { home_beds: 2, want_beds_min: 1 });
});

test("a reader that makes no slips may know more than code does", async () => {
  // The last words name no animal, and what stands before them is a brother. Whoever has read it all knows who "he" is.
  const parrot = "Does anyone here like parrots? Biscuit is one, and he's lodging at my brother's. Wherever I land next, he lands too. £500 a month tops.";
  const told = [["want_rent_max", "500", "£500 a month tops"], ["want_pets", "yes", "Wherever I land next, he lands too"]];
  assert.deepEqual(await filed(parrot, told), { want_rent_max: 500, want_pets: true });
  assert.equal((await filed(parrot, [...told, ["home_stairs", "2", "up two flights of stairs"], ["home_beds", "3", "a three bedroom house"]])).want_pets, undefined, "one that makes things up is not believed");
  // A "no" needs a word that says so, and a day needs a word of time, whoever has read it.
  assert.equal((await filed("My son is mad about the sea. He likes the water. I pay £480.", [["home_rent", "480", "£480"], ["want_outdoor", "no", "He likes the water"]])).want_outdoor, undefined);
  assert.equal((await filed("I pay £480 and could be gone like a shot.", [["home_rent", "480", "£480"], ["move_from", "2027-01-01", "gone like a shot"]])).move_from, undefined);
});

test("the month in which somebody can move, in the forms that a sentence gives it", async () => {
  for (const [text, words] of [["Платим 480 фунтов, можем переехать в июне.", "в июне"], ["Płacimy 480 funtów, przeprowadzka w czerwcu.", "w czerwcu"], ["Platíme 480 liber, stěhovat se můžeme v červnu.", "v červnu"], ["אנחנו משלמים 480 פאונד ויכולים לעבור ביוני.", "ביוני"], ["ندفع 480 جنيه ونقدر ننتقل في حزيران.", "في حزيران"], ["आम्ही 480 पाउंड भरतो, जूनमध्ये घर बदलू शकतो.", "जूनमध्ये"]]) {
    assert.deepEqual(await filed(text, [["home_rent", "480", "480"], ["move_from", "2027-06-01", words]]), { home_rent: 480, move_from: "2027-06-01" }, text);
  }
});

test("a no that the words do not hold becomes what they say", async () => {
  assert.deepEqual(await filed("Two bedrooms in Millrace, and the garden's a jungle I can't keep up with.", [["home_outdoor", "none", "the garden's a jungle"]]), { home_outdoor: "garden" });
  // "Shan't" is a no, though the word itself stands outside of the quote.
  const read = await filed("I have a garden here, but I shan't need one in the next place.", [["home_outdoor", "garden", "garden"], ["want_outdoor", "no", "need one"]]);
  assert.deepEqual(read, { home_outdoor: "garden", want_outdoor: false });
});

test("no stairs unless there is a lift, and no home that relies on one", async () => {
  assert.deepEqual(await filed("NO STAIRS UNLESS THERE'S A LIFT.", [["want_stairs_max", "0", "no stairs"], ["want_lift_ok", "no", "unless there's a lift"]]), { want_stairs_max: 0, want_lift_ok: true });
  // "I don't want to rely on a lift", and "I can't climb stairs, I rely on the lift".
  assert.deepEqual(await filed("Nie chcę polegać na windzie.", [["want_lift_ok", "yes", "nie chcę polegać na windzie"]]), { want_lift_ok: false });
  assert.deepEqual(await filed("Ich kann keine Treppen steigen und bin auf den Aufzug angewiesen.", [["want_lift_ok", "yes", "auf den Aufzug angewiesen"]]), { want_lift_ok: true });
});

test("a lift that would do is a wish, and tells nothing of the stairs now", async () => {
  // "A home with a lift would do too."
  for (const [says, lift] of [["लिफ्ट असलेलं घर पण चालेल", "लिफ्ट असलेलं घर"], ["Дом с лифтом тоже подойдёт.", "с лифтом"], ["Me ashensor na bën, s'ka problem.", "Me ashensor"]]) {
    assert.deepEqual(await filed(says, [["home_lift", "yes", lift], ["want_lift_ok", "yes", lift]]), { want_lift_ok: true }, says);
  }
});

test("whoever cannot climb stairs says so of the next home, wherever it stands", async () => {
  // "We live on the Hill now, in two bedrooms. I can't climb stairs, but a lift is fine. My friends are in Northgate, and we want to go there."
  const says = "अहिले Hill मा दुई बेडरुमको घरमा बस्छौं। सिँढी चढ्न सक्दिनँ, तर लिफ्ट भए हुन्छ। साथीहरू Northgate मा छन्, त्यहीँ जान चाहन्छौं।";
  const read = await filed(says, [["home_beds", "2", "दुई बेडरुम"], ["home_stairs", "1", "सिँढी चढ्न सक्दिनँ"], ["want_stairs_max", "1", "सिँढी चढ्न सक्दिनँ"], ["home_area", "hill", "Hill"], ["want_areas", "northgate", "Northgate"]]);
  assert.deepEqual(read, { home_beds: 2, home_area: "hill", want_stairs_max: 0, want_areas: ["northgate"] });
});

test("a floor with a lift is filed as both, also when all of it stands under the stairs", async () => {
  for (const [says, floor, value] of [["Wir wohnen im dritten Stock mit Aufzug.", "im dritten Stock mit Aufzug", "3"], ["Vivo en un segundo con ascensor.", "un segundo con ascensor", "2"], ["Third floor, lift.", "Third floor, lift", "3"]]) {
    assert.deepEqual(await filed(says, [["home_stairs", value, floor]]), { home_stairs: 0, home_lift: true }, says);
  }
  assert.deepEqual(await filed("Wir wohnen im dritten Stock, kein Aufzug.", [["home_stairs", "3", "im dritten Stock, kein Aufzug"]]), { home_stairs: 3 });
});

test("the number beside the words that were filed counts", async () => {
  // "Two floors with stairs, no lift", after a first message that spoke of stairs too.
  const notebook = open();
  await filed("Mirëdita, nëna ime nuk i ngjit dot më shkallët.", [["want_stairs_max", "0", "nuk i ngjit dot më shkallët"]], notebook);
  assert.deepEqual(await filed("dy kate me shkallë, pa ashensor", [["home_stairs", "1", "shkallë"], ["home_lift", "no", "pa ashensor"]], notebook), { home_stairs: 2, home_lift: false });
});

test("the most that somebody could pay is no rent now, whatever word it begins with", async () => {
  // "We could pay a rent of up to 650."
  assert.deepEqual(await filed("भाडा ६५० सम्म तिर्न सक्छौं", [["home_rent", "650", "भाडा ६५०"]]), { want_rent_max: 650 });
  assert.deepEqual(await filed("Pago 480 al mes y puedo pagar hasta 620.", [["home_rent", "480", "480"]]), { home_rent: 480 });
});

test("one more area joins the others in any language, and another one takes their place", async () => {
  for (const [says, areas] of [["Harbour ka sobib", ["millrace", "harbour"]], ["Dodajte Harbour, molim", ["millrace", "harbour"]], ["Harbour을 추가해 주세요", ["millrace", "harbour"]], ["Samo Harbour", ["harbour"]], ["ainult Harbour", ["harbour"]]]) {
    const notebook = open();
    await filed("We live in Northgate and would move to Millrace.", [["home_area", "northgate", "Northgate"], ["want_areas", "millrace", "Millrace"]], notebook);
    await filed(says, [["want_areas", "harbour", "Harbour"]], notebook);
    assert.deepEqual(notebook.card.wants.areas, areas, says);
  }
});
