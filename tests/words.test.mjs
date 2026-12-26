// The words for a home, its pets and the time of a move, in 68 languages. A model may read a language
// that code knows nothing about, and then code cannot tell its good readings from its bad ones.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as home from "../src/lib/home-words.js";
import { monthDay } from "../src/lib/months.js";
import { saysNot } from "../src/lib/not.js";
import { petsIn } from "../src/lib/pets.js";
import { remember } from "../src/lib/remember.js";
import { bedroomsIn, namesStudio } from "../src/lib/rooms.js";
import { flightsTo, isAbout } from "../src/lib/their-words.js";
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
    const unknown = Object.entries(topics).flatMap(([topic, words]) => words.filter((one) => !KNOWS[topic](one)));
    assert.deepEqual(unknown, Object.entries(topics).flatMap(([topic, words]) => words.filter((one) => unknown.includes(one) && LEFT_OUT[language]?.includes(one))));
  });
}

test("from March, until the end of May, in June, before September and by December, in 68 languages", () => {
  for (const [language, { month }] of Object.entries(WORDS)) {
    for (const [i, number] of ["03", "05", "06", "09", "12", ...(language === "ar" ? ["03", "06", "09", "12"] : [])].entries()) assert.equal(monthDay(month[i])?.slice(5, 7), number, `${language}: ${month[i]}`);
  }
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
