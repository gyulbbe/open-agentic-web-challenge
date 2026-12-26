// The page tells the assistant which language to answer in, so it has to know it.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { languageName, languageOf } from "../src/lib/language.js";
import { PEOPLE } from "../scripts/model-report-tasks.mjs";

const board = JSON.parse(await readFile(new URL("../src/desks/canal-quarter/cards.json", import.meta.url), "utf8"));

test("every note on the board shows its language", () => {
  for (const { id, lang, note } of board) assert.equal(languageOf(note), lang, id);
});

test("so does what visitors write", () => {
  assert.deepEqual(PEOPLE.map(([says]) => languageOf(says)), ["en", "en", "en", "en", "es", "pl"]);
  for (const [says, lang] of [
    ["Kannst du bitte bei den Vermietern nachfragen, ob es einen Ring gibt?", "de"], ["Sí, por favor.", "es"], ["Oui, vas-y, s'il vous plaît.", "fr"], ["Tak, poproszę. Nie mam nic przeciwko.", "pl"],
    ["네, 해 주세요.", "ko"], ["Дуже дякую, так.", "uk"], ["Да, пожалуйста.", "ru"], ["Да, моля.", "bg"], ["Yes, go ahead and ask them.", "en"], ["What's the flat MC-08 like?", "en"], ["2 bed Harbour, 4th floor, £430", "en"], ["Asun yksiössä neljännessä kerroksessa eikä hissiä ole, ja haluan pois.", "fi"], ["Actually my rent is £431.", "en"],
  ]) assert.equal(languageOf(says), lang, says);
});

test("two or three words are enough, in any language that the site knows", () => {
  for (const [lang, ...questions] of [
    ["en", "Go on then.", "Do it", "Knock on them", "On the hill", "At most two", "So?", "Who is Maya?", "Maya", "Show me", "Me too", "Is a deposit due?", "Is it legal in Sweden?", "My son is six", "Van?", "Ta"],
    ["de", "Was ist das?", "Kostet das was?", "Und jetzt?", "Mach das", "Super, danke"], ["fr", "C'est quoi ?", "Ca coute combien", "Et après ?"], ["es", "¿Esto cuesta algo?", "Que es esto", "Cuanto cuesta", "Si claro", "Es legal?"],
    ["pt", "O que é isto?", "Quanto custa?", "Nao quero"], ["it", "Che cos'è?", "Quanto costa?", "È gratis?"], ["nl", "Wat is dit?", "Hoe werkt dit?", "En nu?"], ["pl", "Co to jest?", "Ile to kosztuje?", "jak to dziala", "Kim jesteś?"],
    ["ro", "Ce este asta?", "Cat costa?", "Este gratis?"], ["tr", "Bu nedir?", "nasil calisiyor", "Şimdi ne olacak?"], ["fi", "Mikä tämä on?", "Miten tämä toimii?", "Maksaako tämä jotain?", "Hei!", "En halua"], ["da", "Hvad er det her?", "Hvad koster det?", "Er det gratis?", "Ja tak"],
    ["sv", "Vad är det här?", "Vad kostar det?"], ["no", "Hva er dette?", "Hva koster det?"], ["cs", "Co je to?", "Kolik to stojí?"], ["sk", "Čo je to?", "Koľko to stojí?"], ["hr", "Što je ovo?", "Koliko košta?"], ["hu", "Mi ez?", "Mennyibe kerül?"],
    ["lt", "Kas tai?", "Kiek tai kainuoja?"], ["lv", "Kas tas ir?", "Cik tas maksā?"], ["sq", "Çfarë është kjo?", "Sa kushton?"], ["cy", "Beth yw hwn?", "Faint mae'n costio?"], ["so", "Waa maxay kani?", "Sidee u shaqeeya?"], ["tl", "Ano ito?", "Magkano ito?"], ["vi", "Cái này là gì?", "Đây là gì?"],
    ["uk", "Що це?", "Як це працює?"], ["ru", "Что это?", "Сколько стоит?"], ["bg", "Какво е това?", "Колко струва?"], ["sr", "Шта је ово?"], ["el", "Τι είναι αυτό;"], ["he", "מה זה?"],
    ["ar", "ما هذا؟", "كم يكلف؟"], ["fa", "این چیست؟", "سلام", "بله، لطفا"], ["ur", "یہ کیا ہے؟"], ["hi", "यह क्या है?"], ["mr", "हे काय आहे?"], ["ko", "이게 뭐예요?"], ["ja", "これは何ですか？"], ["zh", "这是什么？"], ["te", "ఇది ఏమిటి?"],
    ["bn", "এটা কী?"], ["pa", "ਇਹ ਕੀ ਹੈ?"], ["gu", "આ શું છે?"], ["ta", "இது என்ன?"], ["kn", "ಇದು ಏನು?"], ["ml", "ഇത് എന്താണ്?"], ["si", "මේ මොකක්ද?"], ["am", "ይህ ምንድን ነው?"], ["th", "นี่คืออะไร"], ["ka", "ეს რა არის?"], ["hy", "Սա ի՞նչ է:"], ["mk", "Ќе ми помогнете ли?"],
  ]) for (const says of questions) assert.equal(languageOf(says), lang, says);
});

test("one short wish is enough, too", () => {
  for (const [lang, ...wishes] of [
    ["es", "Canalside mejor no.", "No entiendo.", "Preferiríamos Millrace.", "No me interesa."], ["it", "No, preferisco aspettare ancora."], ["lt", "Nenorime gyventi Harbour."], ["fi", "Harbourissa on liikaa melua."],
    ["de", "Am liebsten Canalside."], ["pl", "Wolimy Canalside."], ["fr", "On adorerait Canalside."], ["en", "Rather not Harbour.", "Canalside, ideally.", "Oh snap", "Pure luck", "Fire away.", "AI?", "G'day"],
  ]) for (const says of wishes) assert.equal(languageOf(says), lang, says);
});

test("a language that is not on the list is not taken for another one", () => {
  for (const says of ["Saya tinggal di lantai empat tanpa lift dan mencari dua kamar tidur.", "Laugarren solairuan bizi naiz igogailurik gabe eta bi logela nahi ditut.", "Živim v četrtem nadstropju brez dvigala in iščem dve spalnici."]) assert.equal(languageOf(says), "und", says);
  assert.equal(languageOf("ဒါဘာလဲ"), "und", "nor is it English when its letters are not");
});

test("a short answer keeps the language that was spoken before", () => {
  for (const short of ["OK", "CQ-05?", "Ja", "👍"]) assert.equal(languageOf(short, "de"), "de", short);
  // Words that other languages have as well, and that make up more of another one.
  for (const [lang, ...answers] of [["es", "me da igual", "da igual", "sin ascensor"], ["pt", "a partir de março"], ["fr", "à partir de mars", "à Millrace"], ["it", "fa lo stesso"], ["sv", "spelar ingen roll"], ["lt", "nuo kovo"]]) for (const says of answers) assert.equal(languageOf(says, lang), lang, says);
  assert.equal(languageOf("OK"), "en");
  for (const says of ["Yes, please do it.", "I don't mind", "Anywhere", "From March"]) assert.equal(languageOf(says, "de"), "en", says);
  assert.equal(languageName("de"), "German");
});

test("languages of other scripts in Latin letters are no English", () => {
  for (const [lang, ...texts] of [
    ["hi-Latn", "bhai mera ghar Millrace me hai, 2 kamre chahiye", "main Harbour mein reh raha hun"], ["pa-Latn", "mere kol Hill te flat haiga, mainu 2 kamre chahide"], ["gu-Latn", "kem cho, maru ghar Canalside ma che"], ["mr-Latn", "majha ghar Harbour madhe aahe, mala don kholya pahije"],
    ["bn-Latn", "ami Ropewalks e thaki, amar duto ghor lagbe"], ["ta-Latn", "naan Hill la irukken, enakku rendu bedroom venum"], ["el-Latn", "meno sto Harbour, thelo diamerisma"], ["ru-Latn", "privet, zhivu v Harbour, ishu kvartiru"],
  ]) for (const says of texts) assert.equal(languageOf(says), lang, says);
  for (const says of ["I need a two bed near my mum", "2 bed Harbour, 4th floor, no lift, need 3", "main thing is the garden", "I came here in March"]) assert.equal(languageOf(says), "en", says);
  assert.deepEqual([languageName("hi-Latn"), languageName("ru-Latn")], ["Hindi in Latin letters", "Russian in Latin letters"]);
});
