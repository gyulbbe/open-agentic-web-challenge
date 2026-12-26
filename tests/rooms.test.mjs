// "2-Zimmer-Wohnung" is a home with one bedroom. Whoever counts two offers a family a home that is too small.

import { test } from "node:test";
import assert from "node:assert/strict";
import { bedroomsIn } from "../src/lib/rooms.js";

const HOMES = {
  German: [["eine 2-Zimmer-Wohnung", 1], ["Zweizimmerwohnung", 1], ["Zwei-Zimmer-Wohnung", 1], ["2 Zimmer Wohnung", 1], ["2-Zimmer", 1], ["3,5-Zimmer-Wohnung", 2], ["3-Zi.-Whg", 2], ["2-Raum-Wohnung", 1], ["Einzimmerwohnung", 0], ["2- bis 3-Zimmer-Wohnung", 1, 2], ["zwei Zimmer"], ["zwei Schlafzimmer"], ["2 Schlafzimmer"], ["ein Zimmer"]],
  French: [["un deux-pièces", 1], ["un 3 pièces", 2], ["2-3 pièces", 1, 2], ["un T2", 1], ["appartement F3", 2], ["un studio", 0], ["deux chambres"]],
  Dutch: [["driekamerwoning", 2], ["3-kamerappartement", 2], ["twee slaapkamers"], ["twee kamers"]],
  Italian: [["bilocale", 1], ["un trilocale", 2], ["monolocale", 0], ["due camere"], ["due camere da letto"]],
  // "T2" in Portugal has two bedrooms, and "2+1" in Turkey too, so nobody touches those.
  "Spanish, Portuguese and Turkish": [["un estudio", 0], ["dos habitaciones"], ["um T2"], ["dois quartos"], ["2+1 daire"], ["iki yatak odalı"]],
  "Polish, Czech and Slovak": [["mieszkanie dwupokojowe", 1], ["2-pokojowe", 1], ["kawalerka", 0], ["w kawalerce z jedną sypialnią"], ["dwie sypialnie"], ["byt 2+kk", 1], ["dvoupokojový byt", 1], ["dvojizbový byt", 1], ["2-izbový byt", 1], ["garsoniéra", 0]],
  "Russian, Ukrainian and Bulgarian": [["двухкомнатная квартира", 1], ["2-х комнатная", 1], ["однокомнатная", 0], ["двушка", 1], ["две спальни"], ["у двокімнатній квартирі", 1], ["2-кімнатна", 1], ["двустаен апартамент", 1]],
  "Finnish and Hungarian": [["kaksiossa", 1], ["kolmio", 2], ["yksiössä", 0], ["2h+k", 1], ["kaksi makuuhuonetta"], ["60 neliötä"], ["kétszobás lakás", 1], ["két hálószoba"], ["garzon", 0]],
  "Swedish, Danish and Norwegian": [["en tvåa", 1], ["2 rum och kök", 1], ["tvårumslägenhet", 1], ["två sovrum"], ["fyra"], ["2-værelses lejlighed", 1], ["to soveværelser"], ["2-roms leilighet", 1], ["to"]],
  "Greek and Korean": [["δυάρι", 1], ["δύο υπνοδωμάτια"], ["원룸", 0], ["침실 1개"]],
  // Romanians count the living room too, unless they say that people sleep in all of them.
  Romanian: [["două camere", 1], ["apartament cu 3 camere", 2], ["patru camere", 3], ["trei camere de dormit"], ["două dormitoare"], ["garsonieră", 0], ["o cameră"]],
  Persian: [["یک‌خوابه", 1], ["دوخوابه", 2], ["دو خوابه"], ["سه‌خوابه", 3], ["استودیو", 0]],
  Arabic: [["شقة بغرفتي نوم", 2], ["غرفتا نوم", 2], ["ثلاث غرف نوم"], ["استوديو", 0]],
  English: [["studio flat", 0], ["a bedsit", 0], ["2 bedrooms"], ["one bed"], ["two-room flat"], ["a studio... sorry, a one bed"]],
};
for (const [language, homes] of Object.entries(HOMES)) {
  test(`the bedrooms in what people call a home: ${language}`, () => {
    for (const [words, ...bedrooms] of homes) assert.deepEqual(bedroomsIn(words), bedrooms, words);
  });
}
