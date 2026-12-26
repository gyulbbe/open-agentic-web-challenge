// How people say how many they are.

import { test } from "node:test";
import assert from "node:assert/strict";
import { householdOf } from "../src/lib/household.js";
import { checkFacts } from "../src/lib/quotes.js";
import { wordsFor } from "../src/site/js/second-opinion.js";

const SAYS = [
  [4, "Wir sind zu viert in einer Wohnung mit zwei Schlafzimmern", "zu viert"], [3, "Wir wohnen zu dritt in Harbour", "zu dritt"], [5, "Wir sind fünf und suchen", "Wir sind fünf"], [4, "We wonen hier met z'n vieren", "met z'n vieren"],
  [4, "Nous sommes quatre dans un trois-pièces", "Nous sommes quatre"], [4, "On est 4 à la maison", "On est 4"], [3, "Somos tres en casa", "Somos tres"], [4, "Somos quatro e precisamos de espaço", "Somos quatro"], [5, "Siamo in cinque a Ropewalks", "Siamo in cinque"],
  [3, "Suntem trei în două camere", "Suntem trei"], [3, "Jest nas troje w dwóch pokojach", "Jest nas troje"], [4, "Mieszkamy tu we czworo", "we czworo"], [3, "Jsme tři a hledáme", "Jsme tři"],
  [3, "Живём втроём в однокомнатной квартире", "втроём"], [4, "Нас четверо, и нам тесно", "Нас четверо"], [3, "Живемо втрьох на третьому поверсі", "втрьох"], [5, "Нас п’ятеро", "Нас п’ятеро"], [3, "Asumme kolmestaan yhden makuuhuoneen asunnossa", "kolmestaan"],
  [4, "Vi är fyra i en trea", "Vi är fyra"], [2, "Vi er to og har en hund", "Vi er to"], [4, "Négyen lakunk itt", "Négyen"], [4, "Dört kişiyiz", "Dört kişiyiz"], [3, "Είμαστε τρεις", "Είμαστε τρεις"],
  [4, "نحن أربعة في شقة بغرفتي نوم", "نحن أربعة"], [4, "ما چهار نفریم", "چهار نفریم"], [5, "हम पाँच लोग हैं", "हम पाँच लोग"], [4, "আমরা চারজন", "আমরা চারজন"], [4, "আমরা ৪ জন থাকি", "আমরা ৪ জন"], [4, "ہم چار لوگ ہیں", "ہم چار لوگ"],
  [4, "我们一家四口住在这里", "一家四口"], [3, "3人家族です", "3人家族"], [4, "저희는 네 식구입니다", "네 식구입니다"], [4, "Chúng tôi có bốn người", "Chúng tôi có bốn người"], [1, "Asun yksin kaksiossa", "Asun yksin"], [1, "Je vis seule", "Je vis seule"],
];

test("a household says how many it is, in its own language", () => {
  for (const [people, text, words] of SAYS) assert.equal(householdOf(people, text), words, text);
});

test("so do whole families that say how many of them move", () => {
  for (const [people, text, words] of [
    [4, "ہم چاروں کو نیا گھر چاہیے", "ہم چاروں"], [3, "हम तीनों को घर चाहिए", "हम तीनों"], [2, "Kızımla ikimiz oturuyoruz", "ikimiz"], [3, "Üçümüze iki oda şart", "Üçümüze"], [5, "нас пятеро в двух комнатах", "нас пятеро"], [4, "somos 4 num apê, e os 2 gatos", "somos 4"],
    [2, "Kelsimės dviese", "dviese"], [3, "kolmekesi ühes toas", "kolmekesi"], [3, "મારા માટે નહીં, અમે ત્રણેય માટે", "અમે ત્રણેય"], [4, "அறையில் நால்வர் இருக்கிறோம்", "நால்வர்"], [3, "Un piso para nosotros tres", "para nosotros tres"],
  ]) assert.equal(householdOf(people, text), words, text);
  for (const [people, text] of [[2, "os 2 gatos vão junto"], [3, "nous cherchons pour nous trois chambres"], [2, "pro nás dva pokoje"], [2, "for oss to rom"]]) assert.equal(householdOf(people, text), "", text);
});

test("other numbers are not people", () => {
  for (const [people, text] of [
    [4, "Wir suchen eine Wohnung mit vier Zimmern"], [3, "Nous cherchons un trois-pièces"], [2, "Portaita on kaksi kerrosta"], [3, "Szukamy trzech sypialni"], [3, "Ищем трёхкомнатную квартиру"], [4, "Wir sind vier-, fünfmal umgezogen"],
    [3, "Wir sind zu viert"], [5, "Нас четверо"], [2, "We are two flights up"], [3, "Мы втроём, а раньше жили вдвоём"],
  ]) assert.equal(householdOf(people, text), "", text);
});

test("a number that the model read rightly stands on the card with the words that say it", () => {
  const read = (value, quote, source) => checkFacts([{ field: "want_stairs_max", value: "1", quote: "enintään yksi kerros" }, { field: "people", value, quote }], source, { witness: wordsFor }).kept.find(({ field }) => field === "people");
  assert.deepEqual(read("1", "yksi", "Asun yksin kaksiossa. Portaita enintään yksi kerros."), { field: "people", value: 1, quote: "Asun yksin" });
  assert.deepEqual(read("4", "vier Personen", "Wir sind zu viert, höchstens eine Treppe"), { field: "people", value: 4, quote: "zu viert" });
  assert.equal(read("3", "drei Personen", "Wir sind zu viert"), undefined);
});
