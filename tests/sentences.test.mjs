// Which home a part of a sentence speaks of, in languages whose verb comes first or last.

import { test } from "node:test";
import assert from "node:assert/strict";
import { around, beforeTheWish, halfAround, halvesOf, partsOf, sentencesOf } from "../src/lib/sentences.js";
import { evenly } from "../src/lib/spelling.js";

const parts = (text) => partsOf(text).map(({ part, sentence }) => [part.trim(), sentence]);
const halves = (text) => halvesOf(text).map(({ half }) => half);

test("a text falls into its sentences and their parts", () => {
  assert.deepEqual(parts("Mamy dwa pokoje, balkon i windę. Szukamy trzech!"), [["Mamy dwa pokoje", 0], ["balkon i windę", 0], ["Szukamy trzech", 1]]);
  // A number keeps its point and its comma, and a German floor its full stop.
  assert.deepEqual(parts("Miete 1.050 £, im 3. Stock"), [["Miete 1.050 £", 0], ["im 3. Stock", 0]]);
  assert.deepEqual(parts("我们住在Harbour，两间卧室。想要花园"), [["我们住在Harbour", 0], ["两间卧室", 0], ["想要花园", 1]]);
  assert.deepEqual(parts("हम दो हैं। किराया £450"), [["हम दो हैं", 0], ["किराया £450", 1]]);
  assert.deepEqual(parts(""), []);
});

test("an amount can end a sentence, and words are found whatever their capitals", () => {
  assert.deepEqual(parts("A renda é 480. Temos um gato"), [["A renda é 480", 0], ["Temos um gato", 1]]);
  assert.deepEqual(parts("Asumme 3. kerroksessa"), [["Asumme 3. kerroksessa", 0]]);
  assert.deepEqual(around("no stairs", "GROUND FLOOR, NO STAIRS PLEASE. Thanks").flat().map(({ part }) => part.trim()), ["NO STAIRS PLEASE"]);
});

test("the sentences of a text, as they stand there", () => {
  assert.deepEqual(sentencesOf("Hej! Vi betalar 4.500 kr, kallt. Hissen? Trasig…"), ["Hej", "Vi betalar 4.500 kr, kallt", "Hissen", "Trasig…"]);
  assert.deepEqual(sentencesOf("저희 3명이에요. 강아지도 같이 가요 :)\n고마워요"), ["저희 3명이에요", "강아지도 같이 가요", "고마워요"]);
  assert.deepEqual(sentencesOf(" ?! "), []);
});

test("a part without a verb goes on with the one before it, or waits for the one behind it", () => {
  assert.deepEqual(halves("Quero um quarto só, no térreo"), ["want", "want"]);
  assert.deepEqual(halves("Wir wohnen in Harbour, zwei Zimmer. Wir suchen drei, mit Garten."), ["home", "home", "want", "want"]);
  assert.deepEqual(halves("İki oda, üçüncü kat, Harbour'da oturuyoruz. Üç oda, bahçeli bir ev arıyoruz."), ["home", "home", "home", "want", "want"]);
  // A new sentence without a verb says nothing about its home.
  assert.deepEqual(halves("Mieszkamy w Harbour. Dwa pokoje."), ["home", ""]);
});

test("a face or two brackets end a sentence like a full stop", () => {
  for (const text of ["Zwei Zimmer 😩 wir brauchen drei", "тварин тут не дозволяють(( треба дві кімнати", "Hill에서 살아요 ㅠㅠ 침실 2개 필요"]) assert.deepEqual(halvesOf(text).filter(({ part }) => /\p{L}/u.test(part)).map(({ sentence }) => sentence > 0), [false, true], text);
});

test("what stands before the first wish is about the home now", () => {
  const text = "kawalerka na parterze w Harbour, 95 funtow. potrzebuje 1 sypialni, bez schodow";
  assert.equal(beforeTheWish("Harbour", text), true);
  for (const words of ["1 sypialni", "bez schodow", "nowhere"]) assert.equal(beforeTheWish(words, text), false, words);
  assert.equal(beforeTheWish("Harbour", "Potrzebuje 1 sypialni w Harbour. Mieszkam na Hill."), false);
});

test("words that stand in both halves tell of neither", () => {
  const text = "Vivimos en Harbour, dos dormitorios. Buscamos dos dormitorios en Millrace.";
  assert.equal(halfAround("en Harbour", text), "home");
  assert.equal(halfAround("en Millrace", text), "want");
  assert.equal(halfAround("dos dormitorios", text), "");
  assert.equal(halfAround("tres dormitorios", text), "");
  assert.equal(halfAround("", text), "");
});

test("one spelling for apostrophes and capitals, and every sign keeps its place", () => {
  assert.equal(evenly("İki oda, l’étage"), "Iki oda, l'étage");
  assert.equal(evenly("e\u0301tage"), "étage");
  for (const text of ["İstanbul’da İKİ kat", "l’ascenseur"]) assert.equal(evenly(text).length, text.length, text);
  for (const none of [undefined, null, ""]) assert.equal(evenly(none), "");
});
