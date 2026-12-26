// Quote or drop, and the answer key of the noticeboard: every fact and warning in it must
// really be in its note, by the same check the agents go through.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkFacts, checkWarnings, findWords, plainWarnings } from "../src/lib/quotes.js";
import { AREA_ALIASES } from "../src/lib/town-story.js";
import { readValue } from "../src/site/js/second-opinion.js";

const board = JSON.parse(readFileSync(new URL("../src/desks/canal-quarter/cards.json", import.meta.url), "utf8"));

test("every fact in the answer key quotes its own note", () => {
  for (const { id, note, facts, warnings = [] } of board) {
    const { dropped } = checkFacts(facts.map(([field, value, quote]) => ({ field, value: String(value), quote })), note, { areas: AREA_ALIASES });
    assert.deepEqual(dropped, [], id);
    assert.equal(checkWarnings(warnings.map(([kind, quote]) => ({ kind, quote })), note).length, warnings.length, id);
  }
});

test("a made-up fact, a made-up quote and a made-up field are dropped", () => {
  const source = "Two bedrooms by the canal, £480 a month.";
  const { kept, dropped } = checkFacts([
    { field: "home_rent", value: "480", quote: "£480 a month" },
    { field: "home_pets", value: "yes", quote: "pets welcome" },
    { field: "home_secret", value: "1", quote: "Two bedrooms" },
    { field: "home_beds", value: "many", quote: "Two bedrooms" },
  ], source, { areas: AREA_ALIASES });
  assert.deepEqual(kept.map((one) => one.field), ["home_rent"]);
  assert.equal(dropped.length, 3);
});

test("a bare no is no evidence, unless it is the answer", () => {
  const story = "One bedroom, four flights up and no lift. We need two bedrooms.";
  const filed = [{ field: "home_lift", value: "no", quote: "no lift" }, { field: "want_outdoor", value: "no", quote: "no" }, { field: "home_outdoor", value: "none", quote: "none" }];
  const { kept, dropped } = checkFacts(filed, story);
  assert.deepEqual([kept.map((one) => one.field), dropped], [["home_lift"], []]);
  assert.deepEqual(checkFacts([{ field: "want_outdoor", value: "no", quote: "No" }], `${story}\nNo, not really.`).kept, [{ field: "want_outdoor", value: false, quote: "No" }]);
});

test("the words correct the value", () => {
  const source = "Second floor, no lift, £428 a month, pets allowed. From February.";
  const { kept, dropped } = checkFacts([
    { field: "home_stairs", value: "yes", quote: "Second floor" },
    { field: "home_lift", value: "no lift", quote: "no lift" },
    { field: "home_rent", value: "482", quote: "£428 a month" },
    { field: "home_pets", value: "pets allowed", quote: "pets allowed" },
    { field: "move_from", value: "February", quote: "From February" },
    { field: "home_outdoor", value: "none", quote: "" },
    { field: "want_rent_max", value: "not stated", quote: "not stated" },
    { field: "want_outdoor", value: "no", quote: "no garden needed" },
  ], source, { areas: AREA_ALIASES, reread: readValue });
  assert.deepEqual(Object.fromEntries(kept.map(({ field, value }) => [field, value])), { home_stairs: 2, home_lift: false, home_rent: 428, home_pets: true, move_from: "2027-02-01" });
  assert.deepEqual(dropped, [], "leaving out what nobody said is no mistake");
});

test("a warning needs a clear yes", () => {
  const noteOf = (id) => board.find((one) => one.id === id).note;
  const kinds = (id, quote, value) => checkWarnings([{ kind: "asks_for_money", quote, value }], noteOf(id)).length;
  assert.equal(kinds("CQ-20", "hasta 650 libras", "up to 650 pounds"), 0, "the rent somebody can pay is no request for money");
  assert.deepEqual([kinds("CQ-11", "£450 holding fee", "Yes, by bank transfer"), kinds("CQ-11", "£450 holding fee", true), kinds("CQ-11", "£450 holding fee", "no")], [1, 1, 0]);
});

test("words that ask for money do not count as asking for private details", () => {
  const { note } = board.find((one) => one.id === "CQ-11");
  const kinds = (...filed) => checkWarnings(filed.map(([kind, quote]) => ({ kind, quote, value: "yes" })), note).map((one) => one.kind);
  assert.deepEqual(kinds(["asks_for_money", "£450 holding fee"], ["asks_for_private_details", "by bank transfer"]), ["asks_for_money"]);
  const papers = board.find((one) => one.id === "CQ-19").note;
  assert.equal(checkWarnings([{ kind: "asks_for_private_details", quote: "send me your national insurance number", value: "yes" }], papers).length, 1);
});

test("when the value repeats the question, the words decide", () => {
  const value = (quote, note) => checkFacts([{ field: "home_outdoor", value: "balcony or garden", quote }], note, { reread: readValue }).kept[0]?.value;
  assert.equal(value("garden", "Big old house, garden, £628"), "garden");
  assert.equal(value("mały ogródek", "Parter, mały ogródek."), "garden");
  assert.equal(value("com varanda", "Um quarto, com varanda."), "balcony");
  for (const none of ["kein Balkon", "балкона немає"]) assert.equal(value(none, `Erdgeschoss, ${none}.`), undefined, none);
  assert.equal(value("ulkotila", "Kaksio, oma ulkotila."), undefined, "code cannot read this word, and a guess would be wrong half the time");
});

test("words filed for both homes belong to the half they stand in", () => {
  const note = "Zwei Schlafzimmer im Erdgeschoss, 512 Pfund im Monat, Haustiere erlaubt. Wir brauchen drei Schlafzimmer, höchstens ein Stockwerk Treppen, Aufzug ist in Ordnung. Bis 590 Pfund.";
  const { kept, dropped, doubled } = checkFacts([
    { field: "home_beds", value: "2", quote: "Zwei Schlafzimmer" }, { field: "home_lift", value: "yes", quote: "Aufzug ist in Ordnung" },
    { field: "home_rent", value: "512", quote: "512 Pfund im Monat" }, { field: "home_pets", value: "yes", quote: "Haustiere erlaubt" },
    { field: "want_beds_min", value: "3", quote: "drei Schlafzimmer" }, { field: "want_stairs_max", value: "1", quote: "höchstens ein Stockwerk Treppen" },
    { field: "want_lift_ok", value: "yes", quote: "Aufzug ist in Ordnung" }, { field: "want_pets", value: "yes", quote: "Haustiere erlaubt" },
  ], note);
  assert.deepEqual([dropped, doubled.map((one) => one.field)], [[], ["want_pets", "home_lift"]]);
  assert.ok(kept.some((one) => one.field === "want_lift_ok") && kept.some((one) => one.field === "home_pets"));
});

test("a number that belongs to the stairs does not count people", () => {
  const people = (quote, text, ...others) => checkFacts([{ field: "people", value: "1", quote }, ...others.map(([field, words]) => ({ field, value: "1", quote: words }))], text).kept.find((one) => one.field === "people")?.value;
  const finnish = "Asumme kolmestaan yhden makuuhuoneen asunnossa, portaita enintään yksi kerros.";
  assert.equal(people("yksi", finnish, ["want_stairs_max", "enintään yksi kerros"]), undefined);
  assert.equal(people("one", "Just one of us, and one floor at most.", ["want_stairs_max", "one floor at most"]), 1, "it stands there twice");
  assert.equal(people("yksi", finnish), 1, "nobody else has these words");
  assert.equal(people("just the one", "just the one, its a flat on the third floor", ["home_beds", "just the one"]), undefined);
  assert.equal(people("just me", "One bedroom for just me", ["home_beds", "One bedroom for just me"]), 1);
});

test("the area that the words name is the area", () => {
  const areas = { northgate: "Northgate", hill: "St Brigid's Hill" };
  const { kept } = checkFacts([{ field: "home_area", value: "hill", quote: "Northgate" }], "Tenemos un dormitorio en Northgate.", { areas });
  assert.equal(kept[0].value, "northgate");
});

test("a first day and a last day that were mixed up are put right", () => {
  const note = "Podemos mudar de fevereiro até ao fim de maio.";
  const days = (from, to) => Object.fromEntries(checkFacts([{ field: "move_from", value: from[0], quote: from[1] }, { field: "move_to", value: to[0], quote: to[1] }], note).kept.map((one) => [one.field, [one.value, one.quote]]));
  const [start, end] = [["2027-02-01", "de fevereiro"], ["2027-05-31", "até ao fim de maio"]];
  assert.deepEqual(days(start, end), { move_from: start, move_to: end });
  assert.deepEqual(days(end, start), { move_from: start, move_to: end });
  assert.deepEqual(days(end, end), { move_to: end });
  assert.deepEqual(days(start, start), { move_from: start });
  const winter = checkFacts([{ field: "move_from", value: "2027-11-01", quote: "from November" }, { field: "move_to", value: "2027-02-28", quote: "until February" }], "Any time from November until February.").kept;
  assert.deepEqual(winter.map((one) => one.value), ["2027-11-01", "2028-02-28"]);
});

test("one sign is a quote only when it stands alone", () => {
  assert.equal(findWords("2", "2"), "2");
  assert.equal(findWords("2.", "A 2 bed, please"), "2");
  assert.equal(findWords("2", "£428 a month, HR-12"), "");
  assert.equal(findWords("둘", "침실은 둘"), "둘");
  assert.equal(findWords("a", "I have a dog"), "", "a letter is no evidence");
});

test("a quote does not hide inside another word or number", () => {
  const note = "Vivo sola en Northgate. No hay ascensor, 1428 libras. Many people, located on the Hill.";
  assert.equal(findWords("no", "Vivo sola en Northgate"), "");
  assert.equal(findWords("no", note), "", "a bare no in the middle of a text could belong to anything");
  assert.equal(findWords("no", "No, thanks."), "No");
  assert.equal(findWords("sola", note), "sola", "any other word counts wherever it stands");
  for (const inside of ["cat", "any", "428 libras", "28 libras"]) assert.equal(findWords(inside, note), "", inside);
  assert.equal(findWords("Haustier", "Haustiere erlaubt"), "Haustier", "a longer word may lose its ending");
  assert.equal(findWords("세 명", "우리는 세 명이에요"), "세 명", "Korean joins its particles to a word");
});

test("quotes may differ in quotation marks and spaces, not in words", () => {
  assert.equal(findWords("“it’s  JUST me”", "Hello, it's just me here."), "it's just me");
  assert.equal(findWords("we are three", "Hello, it's just me here."), "");
  assert.equal(findWords("", "anything"), "");
});

test("a slightly wrong copy becomes the source's own words", () => {
  const note = "Precisamos de três quartos em Ropewalks ou Millrace, até 600 libras.";
  assert.equal(findWords("em Ropewalks або Millrace", note), "em Ropewalks ou Millrace");
  assert.equal(findWords("Precisamos de tres quarto", note), "Precisamos de três quartos");
  assert.equal(findWords("até 500 libras", note), "", "a number may not differ");
  assert.equal(findWords("three bedrooms", note), "", "a translation is no quote");
  const polish = "Szukamy dwóch sypialni w Millrace albo Ropewalks, najwyżej jedno piętro. Na Harbour jest za głośno.";
  assert.equal(findWords("Millrace, Ropewalks", polish), "Millrace albo Ropewalks", "a list of words that stand together");
  assert.equal(findWords("Millrace, Northgate", polish), "", "one of them is not there");
  assert.equal(findWords("Millrace, Harbour", polish), "", "they stand too far apart");
  assert.equal(findWords("Canalside, Hill", "Hledáme dvě ložnice v Canalside nebo na Hillu, nejvýš jedno patro."), "Canalside nebo na Hillu", "a name may bend");
  assert.equal(findWords("Mieszkamy z jedna sypialnia", "Mieszkamy z jedną sypialnią na Canalside"), "Mieszkamy z jedną sypialnią");
});

test("a number may come back in its dictionary form", () => {
  const filed = (field, value, quote, source) => checkFacts([{ field, value, quote }], source).kept[0]?.quote ?? "";
  const polish = "Mieszkamy we troje w kawalerce z jedną sypialnią, drugie piętro bez windy. Szukamy dwóch sypialni w Millrace.";
  for (const words of ["dwa sypialnie", "dwie sypialnie", "dwa sypialni"]) assert.equal(filed("want_beds_min", "2", words, polish), "dwóch sypialni", words);
  assert.equal(filed("home_stairs", "3", "kolmas kerros", "Asun yksin kolmannessa kerroksessa ilman hissiä."), "kolmannessa kerroksessa");
  assert.equal(filed("want_beds_min", "2", "дві спальні", "Шукаємо квартиру з двома спальнями на Hill."), "двома спальнями");
  assert.equal(filed("want_beds_min", "3", "trzy sypialnie", polish), "", "nobody wrote three");
  assert.equal(filed("want_beds_min", "2", "dwa", polish), "", "a number alone proves too little");
  assert.equal(filed("want_beds_min", "2", "dwa sypialni", "Mieszkamy w kawalerce z jedną sypialnią."), "", "one bedroom is no quote for two");
  assert.equal(filed("home_lift", "yes", "kolmas kerros", "Asun yksin kolmannessa kerroksessa ilman hissiä."), "", "only counts may bend");
});

test("a number counts in both spellings, when it does not stand alone", () => {
  const text = "theres 4 of us in a 2 bed on the third floor, 505 a month. One bedroom is a box room.";
  assert.equal(findWords("two bed", text), "2 bed");
  assert.equal(findWords("Four of us", text), "4 of us");
  assert.equal(findWords("3rd floor", text), "third floor");
  for (const wrong of ["three bed", "3 of us", "2nd floor", "1", "four"]) assert.equal(findWords(wrong, text), "", wrong);
});

test("the pattern check flags every risky card on the board and no honest one", () => {
  for (const { id, note, warnings = [] } of board) {
    const kinds = plainWarnings(note).map((one) => one.kind);
    assert.deepEqual(kinds.sort(), warnings.map(([kind]) => kind).sort(), id);
    for (const { quote } of plainWarnings(note)) assert.ok(findWords(quote, note), id);
  }
});

test("an amount over a thousand counts with and without its comma", () => {
  for (const [source, value, quote, words] of [
    ["My rent is £1,100 a month.", "1100", "£1100 a month", "£1,100 a month"], ["My rent is £1100.", "1,100", "£1,100", "£1100"], ["Die Miete ist 1.100 € im Monat.", "1100", "1100 €", "1.100 €"],
  ]) assert.deepEqual(checkFacts([{ field: "home_rent", value, quote }], source).kept, [{ field: "home_rent", value: 1100, quote: words }], source);
  assert.equal(findWords("£100", "My rent is £1,100."), "", "a hundred is another amount");
});

test("digits of other scripts are digits", () => {
  const source = "أدفع ٤٢٨ جنيها في الشهر، الطابق ٣";
  const { kept, dropped } = checkFacts([{ field: "home_rent", value: "428", quote: "428 جنيها" }, { field: "home_stairs", value: "٣", quote: "الطابق ٣" }], source);
  assert.deepEqual([kept.map(({ value, quote }) => [value, quote]), dropped], [[[428, "٤٢٨ جنيها"], [3, "الطابق ٣"]], []]);
  assert.deepEqual(checkFacts([{ field: "home_rent", value: "482", quote: "٤٢٨" }], source).kept.map(({ value }) => value), [428], "the words correct the value");
  assert.equal(findWords("2", "٢"), "٢");
  assert.equal(findWords("२ बेडरूम", "मुझे २ बेडरूम चाहिए"), "२ बेडरूम");
});

test("a small word inside another one is not that word", () => {
  assert.equal(findWords("نه", "یک خانه با دو خواب"), "", "a no is not in a home");
  assert.equal(findWords("نه", "حیوان خانگی نه"), "نه");
});
