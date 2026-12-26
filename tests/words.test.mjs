// The words for a home, its pets, the time of a move and how many there are of something, in 69 languages. A model may read a language
// that code knows nothing about, and then code cannot tell its good readings from its bad ones.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { saysAlso } from "../src/lib/also.js";
import * as home from "../src/lib/home-words.js";
import { householdOf } from "../src/lib/household.js";
import { dayBefore, fromOrUntil, monthDay } from "../src/lib/months.js";
import { saysNot } from "../src/lib/not.js";
import { nowOrNext } from "../src/lib/now-or-next.js";
import { petsIn } from "../src/lib/pets.js";
import { remember } from "../src/lib/remember.js";
import { isLimit, rentAMonth } from "../src/lib/rents.js";
import { bedroomsIn, namesStudio } from "../src/lib/rooms.js";
import { flightsTo, holdsNumber, isAbout, theirWords } from "../src/lib/their-words.js";
import { END, oneOf } from "../src/lib/word-list.js";

const WORDS = JSON.parse(readFileSync(new URL("./support/words.json", import.meta.url), "utf8"));

/**
 * What code leaves to the model. Most of these are other words as well: Czech "lodžie" without its
 * accents is Polish for "boats", Hindi "ना" is also "isn't it", and "it" is a dog in Baku.
 */
const LEFT_OUT = {
  en: ["terrace"], es: ["bajo sin ascensor", "cuartos"], sv: ["etta", "i vår"], da: ["have med", "stuen"], fi: ["en"], et: ["õu"], lt: ["kate", "po dviejų savaičių"], cs: ["lodžie"], hr: ["lođa", "pas"], sr: ["пас"], "sr-Latn": ["bašta", "baštom", "bašte", "pas"], hu: ["eb"], sq: ["jo"],
  he: ["בשום"], ar: ["قط"], fa: ["بی"], ur: ["لان", "بنا"], hi: ["ना"], bn: ["তোতা"], pa: ["ਨਾ"], gu: ["ના"], ml: ["ആമ"], si: ["හාවා"], ko: ["지상층", "개", "못"], ja: ["スタジオ", "カメ"], zh: ["一层", "一居室", "别"], yue: ["地下", "龜"], vi: ["sân"],
  fil: ["loro ko", "alaga", "wala", "hindi"], id: ["taman"], ms: ["taman"], sw: ["ua", "kobe", "bila"], so: ["ma", "maya", "aan wiish lahayn"], am: ["አትክልት", "ያለ"], ku: ["seg", "kîsel", "na"], ckb: ["نا"], ps: ["سوی", "بې"], az: ["bağ", "it", "iti"],
  ca: ["pati", "gat", "cap", "mai", "sense"], ga: ["turtar", "ní", "gan"], is: ["lyfta", "stigar", "stiga", "kött", "hamstur", "skjaldbaka", "án"], eu: ["katua", "katu", "loroa", "animaliak", "ez", "ezin", "gabe", "igogailurik gabe"], gl: ["baixo", "cuarto", "cuartos", "can", "sen"],
};

const has = (words, ...patterns) => patterns.some((one) => home.bare(words).search(one) >= 0);
const whole = (names, signs) => new RegExp(`${home.OPEN}(?:${names})${home.CLOSED}|${signs}`, "iu");
const [BEDROOM, FLIGHT] = [whole(home.BEDROOM, home.BEDROOM_SIGNS), whole(home.FLIGHT, home.FLIGHT_SIGNS)];
const outdoor = (words) => has(words, home.GARDEN, home.BALCONY, home.OUTSIDE);
const animal = (words) => petsIn(words) !== undefined;
const when = (words) => isAbout("move_from", words, words);
const KNOWS = {
  garden: outdoor, balcony: outdoor, yard: outdoor, lift: (words) => has(words, home.LIFT), stairs: (words) => has(words, home.STAIRS_AT_ALL),
  storey: (words) => has(words, FLIGHT, home.STOREYS, home.OTHER_STOREYS, ...home.FLOORS_FROM_THE_GROUND), ground: (words) => has(words, home.GROUND, home.FLOORS_FROM_THE_GROUND[0]) || flightsTo(words) === 0,
  bedroom: (words) => has(words, BEDROOM), studio: (words) => namesStudio(words) || bedroomsIn(words)[0] === 0, dog: animal, cat: animal, other: animal, pets: animal, no: saysNot, without: saysNot, month: when, time: when,
};

for (const [language, topics] of Object.entries(WORDS)) {
  test(`the words for a home: ${language}`, () => {
    const unknown = Object.entries(topics).filter(([topic]) => KNOWS[topic]).flatMap(([topic, words]) => words.filter((one) => !KNOWS[topic](one)));
    assert.deepEqual(unknown, Object.entries(topics).flatMap(([topic, words]) => words.filter((one) => unknown.includes(one) && LEFT_OUT[language]?.includes(one))));
  });
}

test("how many flights lead to the floors that people name, in the languages where that is clear", () => {
  // In Finnish, Korean or Georgian the third floor is two flights up, and in Marathi, Greek or Welsh it is three. In Nepali, Malay or Kurdish both are said.
  for (const [language, { up = [] }] of Object.entries(WORDS)) assert.deepEqual(up.map(flightsTo), up.map((_, i) => i + 1), language);
  for (const words of ["друг етаж", "the third floor", "third floor flat", "Necessito un pis", "en trappa", "mən birinci dəfə yazıram"]) assert.equal(flightsTo(words), undefined, words);
});

test("one to five, two bedrooms, four people and two flights of stairs, in 68 languages beside English", () => {
  const ONE_TO_FIVE = [1, 2, 3, 4, 5];
  for (const [language, { numbers, beds, people, flights }] of Object.entries(WORDS)) {
    if (language === "en") continue;
    for (const [i, word] of numbers.entries()) assert.deepEqual(ONE_TO_FIVE.filter((n) => holdsNumber(word, n)), [i + 1], `${language}: ${word}`);
    for (const words of beds) assert.ok(theirWords("want_beds_min", words.includes("ثلاث") ? 3 : 2, words), `${language}: ${words}`);
    for (const words of people) assert.ok(theirWords("people", 4, words) || householdOf(4, words), `${language}: ${words}`);
    for (const words of flights) assert.ok(theirWords("want_stairs_max", 2, words), `${language}: ${words}`);
  }
});

test("whether somebody speaks of the home that they have or of the next one, in 69 languages", () => {
  for (const [language, { now, next }] of Object.entries(WORDS)) {
    assert.deepEqual([now, next].map((some) => some.filter((words, _, { half = some === now ? "home" : "want" }) => nowOrNext(words) !== half)), [[], []], language);
  }
});

test("a home with a lift would do too, in 69 languages", () => {
  // Nobody says so of the home that they have, and "no problem" is no "no".
  for (const [language, { fine }] of Object.entries(WORDS)) for (const words of fine) {
    assert.equal(nowOrNext(words), "want", `${language}: ${words}`);
    if (language !== "en") assert.deepEqual([true, false].map((is) => theirWords("want_lift_ok", is, words) !== ""), [true, false], `${language}: ${words}`);
  }
});

test("£132 a week is £572 a month, £530 a month is what it is, and up to £650 is a limit, in 69 languages", () => {
  for (const [language, { weekly, monthly, limit }] of Object.entries(WORDS)) {
    for (const words of weekly) assert.equal(rentAMonth(132, words, words).value, 572, `${language}: ${words}`);
    for (const words of monthly) assert.equal(rentAMonth(530, words, words).value, 530, `${language}: ${words}`);
    assert.deepEqual([...limit, ...weekly, ...monthly].map(isLimit), [...limit.map(() => true), ...weekly.map(() => false), ...monthly.map(() => false)], language);
  }
});

test("one more area, or another one instead, in 69 languages", () => {
  for (const [language, { also, only }] of Object.entries(WORDS)) assert.deepEqual([...also, ...only].map((words) => saysAlso(words, language === "sr-Latn" ? "hr" : language)), [...also.map(() => true), ...only.map(() => false)], language);
  for (const words of ["Harbour is noisy", "too far for us", "and only Harbour", "Harbour ka badan", "I want Harbour", "A flat in Harbour", "At most two flights", "En fait, Harbour", "Ja, Harbour", "My sister Lisa lives in Harbour", "din martie în Harbour", "Er din lejlighed i Harbour?", "Un pati a Harbour"]) assert.ok(!saysAlso(words), words);
  // "And Harbour" goes on, and "I" is an "and" in Prague and in Zagreb only.
  for (const [words, language, is] of [["And the Harbour", "en", true], ["Ok, und Harbour", "de", true], ["i Harbour", "cs", true], ["i Harbour", "hr", true], ["i Harbour", "en", false], ["и Harbour", "ru", true], ["I need Harbour", "pl", false]]) assert.equal(saysAlso(words, language), is, words);
});

test("from March, until the end of May, in June, before September and by December, in 69 languages", () => {
  for (const [language, { month }] of Object.entries(WORDS)) {
    for (const [i, number] of ["03", "05", "06", "09", "12", ...(language === "ar" ? ["03", "06", "09", "12"] : [])].entries()) assert.equal(monthDay(month[i])?.slice(5, 7), number, `${language}: ${month[i]}`);
  }
});

test("whether these make a day the first one or the last one, in 69 languages", () => {
  for (const [language, { month: [from, end, , before, by] }] of Object.entries(WORDS)) {
    assert.deepEqual([from, end, before, by].map(fromOrUntil), ["from", "until", "until", "until"], `${language}: ${from}, ${end}, ${before}, ${by}`);
    assert.equal(monthDay(end, true), "2027-05-31", end);
    // "До" is "until" in Kyiv and Moscow, and so are "iki" in Vilnius and "მდე" in Tbilisi. There "before" has no word of its own.
    if (!["ru", "uk", "lt", "ka"].includes(language)) assert.equal(dayBefore(before), "2027-08-31", `${language}: ${before}`);
  }
});

test("the words around a month count, and the same words elsewhere do not", () => {
  // Movers "do Harbour" in Prague and "till Millrace" in Malmö go to a place, and "da" is a "when" in Copenhagen.
  for (const text of ["chceme se přestěhovat do Harbouru v květnu", "vi vill flytta till Millrace i maj", "chcemy się przeprowadzić do Northgate w maju", "мы хотим переехать до школы, в мае", "da vi flyttede i maj", "मई में माँ के घर से", "5月に引っ越したいから", "五月搬到Harbour", "우리 집에서 5월에", "muốn chuyển đến Harbour vào tháng 5", "บ้านหลังใหม่ในเดือนพฤษภาคม", "nos mudaríamos para mi madre, en mayo", "vom 1. bis 20. Mai", "5月1日から20日まで"]) assert.equal(fromOrUntil(text), "", text);
  for (const text of ["até o fim de maio", "bis spätestens zum 31. Mai", "till och med den 31 maj", "до 15-го мая", "15 Mayıs'a kadar", "noch vor Ende Mai", "avant la fin mai", "జూలై నెలాఖరులోపు", "मई के आखिर से पहले", "5月末まで", "ถึงวันที่ 31 พฤษภาคม"]) assert.equal(fromOrUntil(text), "until", text);
  for (const text of ["a partir do mês de maio", "ab dem 15. Mai", "ממאי", "1 Mayıs'tan itibaren", "nicht vor Mai", "pas avant mai", "не раньше мая", "मई से पहले नहीं", "από τις 10 Μαΐου", "no 1. maija", "kuukauden päästä, toukokuusta"]) assert.equal(fromOrUntil(text), "from", text);
  // Before the end of May is until its last day.
  for (const text of ["noch vor Ende Mai", "avant la fin mai", "antes de finales de mayo", "мы переедем до конца мая", "ย้ายก่อนสิ้นเดือนพฤษภาคม", "మే నెలాఖరు ముందు", "五月底之前"]) assert.deepEqual([dayBefore(text), monthDay(text, true)], [undefined, "2027-05-31"], text);
});

test("words that only look like a month", () => {
  // "Mac" is also a neighbour, "मे" is how many write "in", and "জুনিয়র" is a junior.
  for (const text of ["Mac lives upstairs", "Harbour मे रहते हैं", "জুনিয়র স্কুল", "ಜೂನಿಯರ್ ಕಾಲೇಜು", "મકાન જૂનું છે", "घर जुने आहे", "ئازاری پشت", "etter jula", "Maya"]) assert.equal(monthDay(text), undefined, text);
});

test("words with the same ending share it, and a pattern stays small", () => {
  assert.equal(oneOf("haus, garten~, balkon~, tier\\p{L}*"), `haus|(?:garten|balkon)${END}|(?:tier)\\p{L}*`);
  const any = new RegExp(`^(?:${oneOf("haus, garten~, balkon~")})$`, "iu");
  for (const [word, is] of [["Haus", true], ["Häuser", false], ["Hausboot", false], ["Gartens", true], ["Balkone", true]]) assert.equal(any.test(word), is, word);
  for (const pattern of [home.TIME, home.GARDEN, home.LIFT]) assert.ok(pattern.source.split(END).length < 12, "a class with all letters is slow, so it stands there a few times only");
});

test("an answer is worked out once for each text", () => {
  let asked = 0;
  const length = remember((text) => { asked += 1; return text.length; }, 2);
  assert.deepEqual([length("a"), length("a"), length("bb"), length("ccc"), length("a")], [1, 1, 2, 3, 1]);
  assert.equal(asked, 4, "it keeps the last two");
});
