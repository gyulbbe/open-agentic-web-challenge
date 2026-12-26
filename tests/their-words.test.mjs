// A small model often reads a fact rightly and then quotes it in words of its own, or in English.
// So code looks for the words that say it, in the languages that people write here.

import { test } from "node:test";
import assert from "node:assert/strict";
import { answersIt, flightsTo, holdsNumber, isAbout, isAboutAnother, namesStairs, onlyNoLift, theirWords } from "../src/lib/their-words.js";
import { countPattern } from "../src/lib/counts.js";

test("a value finds the words that say it", () => {
  for (const [field, value, text, words] of [
    ["home_beds", 3, "Mieszkamy w Harbour, mamy trzy osobne sypialnie i balkon.", "trzy osobne sypialnie"], ["home_beds", 2, "Живу в Millrace, дві спальні, третій поверх без ліфта.", "дві спальні"],
    ["want_beds_min", 2, "Vivo en un piso de un dormitorio y busco uno de dos dormitorios.", "dos dormitorios"], ["home_beds", 1, "Vivo en un piso de un dormitorio y busco uno de dos dormitorios.", "un dormitorio"],
    ["home_beds", 2, "شقتنا فيها غرفتين نوم", "غرفتين نوم"], ["home_beds", 4, "আমার বাসায় চারটা শোবার ঘর", "চারটা শোবার ঘর"], ["home_beds", 3, "침실은 세 개예요", "침실은 세"], ["home_beds", 2, "我家有两间卧室", "两间卧室"],
    ["people", 4, "Mi smo četiri osobe i jedan pas.", "četiri osobe"], ["people", 5, "আমরা পাঁচজন থাকি", "পাঁচজন"], ["people", 3, "Kolme henkeä ja koira", "Kolme henkeä"], ["people", 2, "Waxaan nahay laba qof", "laba qof"],
    ["home_stairs", 2, "Asumme kolmannessa kerroksessa ilman hissiä", "kolmannessa kerroksessa"], ["home_stairs", 1, "Живём на втором этаже", "втором этаже"], ["home_stairs", 0, "Wohnung im Erdgeschoss, mit Garten", "Erdgeschoss"],
    ["want_stairs_max", 0, "Nie dam rady chodzić po schodach", "Nie dam rady chodzić po schodach"], ["want_stairs_max", 9, "Le numéro d'étage m'est égal", "Le numéro d'étage m'est égal"], ["want_stairs_max", 1, "Maximal eine Treppe", "eine Treppe"],
    ["home_lift", false, "Trzecie piętro, bez windy", "bez windy"], ["home_lift", true, "Kapıya kadar asansör var", "Kapıya kadar asansör var"], ["want_lift_ok", true, "Ascensore va bene", "Ascensore va bene"],
    ["home_outdoor", "balcony", "Avem un balcon mic", "Avem un balcon mic"], ["home_outdoor", "none", "Nincs se erkély, se kert", "Nincs se erkély"], ["want_outdoor", true, "Precisamos de um jardim", "Precisamos de um jardim"], ["want_outdoor", false, "Einen Garten brauchen wir nicht", "Einen Garten brauchen wir nicht"],
    ["home_rent", 494, "Haftada 114 sterlin", "114"], ["want_rent_max", 620, "Pago 540 y puedo pagar hasta 620", "620"],
    ["home_pets", false, "Şimdiki evimde evcil hayvana izin yok", "Şimdiki evimde evcil hayvana izin yok"], ["want_pets", true, "Mamy starego kota", "Mamy starego kota"], ["want_pets", false, "Nous n'avons pas d'animaux", "Nous n'avons pas d'animaux"],
    ["want_areas", "any", "Barrio me da igual", "Barrio me da igual"], ["move_from", "2027-03-01", "Dopiero od marca", "Dopiero od marca"], ["move_to", "2027-05-31", "bis Ende Mai", "bis Ende Mai"], ["move_to", "2027-08-31", "avant septembre", "avant septembre"],
    ["home_beds", 2, "یک خانهٔ دوخوابه", "یک خانهٔ دوخوابه"], ["home_beds", 2, "Avem trei camere", "Avem trei camere"], ["home_beds", 3, "Avem trei camere de dormit", "trei camere"], ["want_lift_ok", false, "Лифт? Чтобы ни от какого лифта не зависеть", "Чтобы ни от какого лифта не зависеть"],
  ]) assert.equal(theirWords(field, value, text), words, `${field} ${value}: ${text}`);
});

test("a value that the words do not say finds none", () => {
  for (const [field, value, text] of [["home_beds", 2, "Drei Schlafzimmer"], ["home_lift", true, "ohne Aufzug"], ["people", 2, "zwei Schlafzimmer"], ["home_rent", 500, "Wir zahlen 480 Pfund"], ["want_pets", true, "Zwei Schlafzimmer, bitte"], ["move_to", "2027-05-01", "ab 1. Mai"], ["move_from", "2027-06-01", "avant juin"], ["want_stairs_max", 0, "Hay que subir dos pisos por la escalera y no hay ascensor"], ["want_pets", true, "ہم 600 پاؤنڈ دے سکتے ہیں"]]) {
    assert.equal(theirWords(field, value, text), "", `${field} ${value}: ${text}`);
  }
});

test("a floor is counted the way people count where they come from", () => {
  for (const [words, flights] of [["kolmas kerros", 2], ["на пятом этаже", 4], ["на третьому поверсі", 2], ["1階", 0], ["2층", 1], ["második emelet", 2], ["en el segundo piso", 2], ["तीसरी मंज़िल", 3]]) assert.equal(flightsTo(words), flights, words);
  for (const words of ["third floor", "bodenlos", "im ersten oder zweiten Stock"]) assert.equal(flightsTo(words), undefined, words);
});

test("a number stands in some words or not, in any language", () => {
  for (const [words, n] of [["somos cuatro", 4], ["4 osoby", 4], ["wir drei", 3], ["12 Leute", 12], ["ਅਸੀਂ ਪੰਜ ਜਣੇ", 5]]) assert.equal(holdsNumber(words, n), true, words);
  for (const [words, n] of [["me gruan dhe katër fëmijët", 5], ["14 osób", 4], ["", 1]]) assert.equal(holdsNumber(words, n), false, words);
});

test("code knows what a few words are about, and what they are not about", () => {
  for (const [field, words, text, right] of [
    ["want_lift_ok", "da igual la zona", "Da igual la zona, pero sin escaleras.", false], ["home_stairs", "es muy pequeño para nosotros", "Es muy pequeño para nosotros, vivimos en Harbour.", false], ["want_lift_ok", "la zona me da lo mismo", "Da igual la zona, pero sin escaleras.", true],
    ["people", "one", "It's a one-bedroom on the Hill. One bedroom would suit me fine again.", false], ["people", "1", "Puc mudar-me entre l'1 de març i el 31 de maig.", false], ["people", "4", "Somos 4 en casa, con dos dormitorios", true],
    ["want_pets", "sin escaleras", "Tenemos dos hijos, sin escaleras por favor.", false], ["home_beds", "två sovrum", "Vi har två sovrum och balkong.", true], ["home_outdoor", "balkong", "Vi har två sovrum och balkong.", true],
    ["home_lift", "üçüncü kat", "Üçüncü kat, asansör yok.", false], ["home_lift", "yok", "Üçüncü kat, asansör yok.", true], ["want_pets", "keine", "Haustiere sind erlaubt, wir haben aber keine.", true], ["home_beds", "2", "2, dritter Stock", true], ["people", "4", "Mieszkamy w Harbour, 4 osoby", true],
    ["people", "one", "I have one with two bedrooms", false], ["want_outdoor", "600 Pfund", "Höchstens 600 Pfund im Monat", false], ["move_from", "seit August", "Wir wohnen hier seit August", false], ["home_pets", "Hallo", "Hallo, wir suchen eine Wohnung", false],
  ]) assert.equal(isAbout(field, words, text), right, `${field}: “${words}” in “${text}”`);
});

test("words may name another topic than that of a field", () => {
  for (const [field, words] of [["home_beds", "one flight up"], ["want_rent_max", "legfeljebb egy emelet"], ["want_areas", "un jardín"], ["home_beds", "двама с кучето"]]) assert.equal(isAboutAnother(field, words), true, `${field}: ${words}`);
  // Its own topic, or none that code knows.
  for (const [field, words] of [["home_beds", "a bedsit"], ["home_beds", "um T2"], ["home_beds", "vyumba viwili"], ["want_areas", "near my mum"], ["want_areas", "n'importe quel quartier"], ["home_rent", "480"], ["home_stairs", "one flight up"]]) assert.equal(isAboutAnother(field, words), false, `${field}: ${words}`);
  for (const words of ["bez windy", "kein Aufzug", "sin ascensor"]) assert.equal(onlyNoLift(words), true, words);
  assert.deepEqual(["The kids climb over each other", "We climb four flights", "ich kann keine Treppen steigen"].map(namesStairs), [false, true, true]);
  for (const words of ["bez windy i bez schodów", "mit Aufzug", "im Erdgeschoss, kein Aufzug", "ohne Garten"]) assert.equal(onlyNoLift(words), false, words);
});

test("a number, a floor or a sum alone answers the question for it", () => {
  for (const [field, words] of [["home_beds", "Bir"], ["home_beds", "zwei"], ["home_stairs", "parter"], ["home_rent", "£96 la semana"]]) assert.equal(answersIt(field, words), true, words);
  for (const [field, words] of [["home_beds", "Hallo"], ["home_rent", "nicht viel"]]) assert.equal(answersIt(field, words), false, words);
});

test("people count in many languages, and a number ends where the word ends", () => {
  const counts = (n, text) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${countPattern(n)})(?![\\p{L}\\p{M}])`, "iu").test(text);
  for (const [n, text] of [[1, "ein Zimmer"], [2, "dwie sypialnie"], [2, "iki"], [3, "trois chambres"], [4, "četiri osobe"], [5, "পাঁচ"], [6, "seis"], [7, "toddoba"]]) assert.equal(counts(n, text), true, text);
  for (const [n, text] of [[1, "Einkommen"], [2, "drei"], [3, "dreizehn"]]) assert.equal(counts(n, text), false, text);
});
