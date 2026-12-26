// Months in many languages, for the dates that a small model quotes and cannot write down.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dayBefore, fromOrUntil, monthDay, namesOneMonth } from "../src/lib/months.js";

test("the month from which somebody can move", () => {
  for (const [text, day] of [
    ["możemy się przeprowadzić dopiero od marca", "2027-03-01"], ["ab März", "2027-03-01"], ["à partir de mars", "2027-03-01"], ["desde marzo", "2027-03-01"], ["a partir de março", "2027-03-01"], ["da aprile", "2027-04-01"], ["vanaf februari", "2027-02-01"],
    ["mart ayından itibaren", "2027-03-01"], ["maaliskuusta alkaen", "2027-03-01"], ["з березня", "2027-03-01"], ["с марта", "2027-03-01"], ["від 15 березня", "2027-03-15"], ["ab dem 15. März", "2027-03-15"], ["a partir del 10 de abril", "2027-04-10"],
    ["3월부터", "2027-03-01"], ["3月から", "2027-03-01"], ["三月以后", "2027-03-01"], ["3月15日から", "2027-03-15"], ["از مارس", "2027-03-01"], ["मार्च से", "2027-03-01"], ["من مارس", "2027-03-01"], ["από τον Μάρτιο", "2027-03-01"], ["from March", "2027-03-01"], ["từ tháng 3", "2027-03-01"], ["从三月开始", "2027-03-01"], ["从十一月起", "2027-11-01"], ["μέχρι τον Απρίλιο", "2027-04-01"],
  ]) assert.equal(monthDay(text), day, text);
});

test("the last day on which they can", () => {
  for (const [text, day] of [["bis Ende Mai", "2027-05-31"], ["do końca kwietnia", "2027-04-30"], ["od marca do maja", "2027-05-31"], ["hasta febrero", "2027-02-28"], ["until 12 June", "2027-06-12"], ["до кінця травня", "2027-05-31"], ["5월까지", "2027-05-31"]]) assert.equal(monthDay(text, true), day, text);
});

test("a text without a month has no day", () => {
  for (const text of ["", "ab sofort", "Maisonette", "640 Pfund", "listopad", "wir können jederzeit", "13月", "aucune marche", "sans une seule marche", "mai sus dacă e lift", "ceva mai mare", "non ho mai avuto un gatto"]) assert.equal(monthDay(text), undefined, text);
  // Before May is not until May. Code leaves that to the model.
  for (const text of ["vor Mai", "przed majem", "avant mai", "mayıstan önce", "5월 전에"]) assert.equal(monthDay(text, true), undefined, text);
});

test("before a month ends with the one before it", () => {
  for (const [text, day] of [["vor Mai", "2027-04-30"], ["avant septembre", "2027-08-31"], ["przed majem", "2027-04-30"], ["antes de marzo", "2027-02-28"], ["5월 전에", "2027-04-30"], ["avant le 15 juin", "2027-06-14"]]) assert.equal(dayBefore(text), day, text);
  for (const text of ["bis Mai", "ab März", "vor allem ruhig", ""]) assert.equal(dayBefore(text), undefined, text);
});

test("a day is the first or the last one when the words say one of them", () => {
  for (const text of ["ab März", "dopiero od marca", "à partir de mars", "from April", "nicht vor April", "not before April", "frühestens im April", "най-рано на 1 април", "au plus tôt en mai"]) assert.equal(fromOrUntil(text), "from", text);
  for (const text of ["bis Ende Mai", "do końca maja", "hasta mayo", "until May", "avant septembre", "deri në fund të majit", "spätestens Ende Mai", "nejpozději v květnu"]) assert.equal(fromOrUntil(text), "until", text);
  for (const text of ["März", "from April until May", "od marca do maja", ""]) assert.equal(fromOrUntil(text), "", text);
});

test("whether a text names one month only", () => {
  for (const text of ["Deri në fund të shkurtit", "ab März", "from 1 April", "в марте"]) assert.equal(namesOneMonth(text), true, text);
  for (const text of ["from April until May", "od marca do maja", "some day", ""]) assert.equal(namesOneMonth(text), false, text);
});

test("months whose names Chrome has not got are on our own list", () => {
  // Node knows them all, so a list that leaves them to the browser would pass every other test.
  const source = readFileSync(new URL("../src/lib/month-names.js", import.meta.url), "utf8");
  const asked = /const LANGUAGES = "([^"]+)"/.exec(source)[1].split(" ");
  assert.deepEqual(["gl", "is", "mk", "sq", "cy", "ga", "eu", "ps", "ne", "si", "hy", "ka", "so", "ku"].filter((one) => asked.includes(one)), []);
  for (const [text, day] of [["o fis Mawrth ymlaen", "2027-03-01"], ["nga shtatori", "2027-09-01"], ["डिसेम्बर देखि", "2027-12-01"], ["ජූනි මාසයේ", "2027-06-01"], ["frá og með ágúst", "2027-08-01"], ["laga bilaabo luulyo", "2027-07-01"], ["սեպտեմբերից", "2027-09-01"]]) assert.equal(monthDay(text), day, text);
});
