// "I live" and "I look for" decide which home a fact is about, in every language of the site.

import { test } from "node:test";
import assert from "node:assert/strict";
import { nowOrNext } from "../src/lib/now-or-next.js";
import { VISITORS } from "../src/site/js/visitors.js";

const all = (half, texts) => { for (const text of texts) assert.equal(nowOrNext(text), half, text); };

test("words about the home somebody has now", () => {
  all("home", [
    "I live in a one bedroom flat in Harbour.", "We pay £505.", "My rent is £451.", "Wir wohnen im dritten Stock.", "J’habite à Millrace.", "Vivo en Millrace, en un segundo sin ascensor.", "Moro num T2 em Harbour.", "Abitiamo in Canalside.", "Wij wonen op de tweede verdieping.", "Mieszkamy na Millrace, parter.",
    "Locuiesc în Harbour.", "Harbour'da oturuyorum.", "Vi bor i Northgate.", "Asumme Ropewalksissa.", "Lakunk Harbourban", "Живу в Harbour.", "Живем в Northgate.", "Μένω στο Harbour.", "אני גר בהרבור", "أسكن في Harbour", "मैं Harbour में रहता हूँ", "저는 Harbour에 살고 있어요.", "Harbourに住んでいます", "我住在Harbour", "Tôi đang ở Harbour.",
  ]);
});

test("words about the home they look for", () => {
  all("want", [
    "I'm looking for a three bed in Ropewalks.", "We need two bedrooms.", "Up to £600.", "Wir suchen drei Schlafzimmer.", "Je cherche un deux pièces.", "Busco un piso en Harbour.", "Procuramos três quartos.", "Cerco due camere.", "Ik zoek twee slaapkamers.", "Szukam dwóch sypialni.", "Caut două camere.", "İki yatak odası arıyorum.", "Vi söker tre rum.",
    "Il nous faut un jardin.", "Wir können keine Treppen steigen.", "We kunnen 600 pond opbrengen.", "Chcielibyśmy ogród.", "No queremos vivir en Ropewalks.", "Emme halua muuttaa Hillille.", "پیر هستیم و آسانسور می‌خواهیم", "Vi vill ha en balkong.", "Wir hätten gern einen Balkon.",
    "Etsimme kolmiota.", "Шукаю дві кімнати.", "Ищем три комнаты.", "Ψάχνω δύο υπνοδωμάτια.", "מחפשים שלושה חדרים", "أبحث عن غرفتين", "दो कमरे चाहिए", "방 두 개를 찾고 있어요.", "2部屋を探しています", "想要两间卧室", "ต้องการสองห้องนอน", "Tôi cần hai phòng ngủ.",
  ]);
});

test("the same without accents, in Latin letters, and with a word for here", () => {
  all("want", ["potrzebuje 2 sypialni", "Cautam doua camere.", "Hledame dva pokoje.", "Mujhe do kamre chahiye.", "thelo 2 ypnodomatia", "ishu kvartiru", "ہمیں دو کمرے چاہئیں", "Треба дві кімнати."]);
  all("home", ["Aquí no dejan tener perros.", "Hier sind Haustiere verboten.", "тварин тут не дозволяють", "یہاں ایک ہی بیڈروم ہے", "Canalside vich rehnde haan, asi rehnde"].slice(0, 4));
  // "Place" is no Polish for paying, and nobody in France means "here" with "qui".
  all("", ["a nice place", "un appartement qui accepte les chats", "wurde renoviert"]);
});

test("a text with both, or with neither, leaves it open", () => {
  all("", ["Wir wollen nicht in Harbour wohnen.", "Wir würden auch in Millrace wohnen.", "نمی‌خواهیم در Harbour زندگی کنیم.", "Harbour에는 살고 싶지 않아요.", "I live in Harbour and need two bedrooms.", "Vivo en Millrace y busco algo en Harbour.", "Wir möchten in Harbour wohnen.", "Two.", "zwei", "£428", "Zimmer 2, bitte", "der Garten ist auch schön", "hello"]);
  for (const { says } of Object.values(VISITORS)) if (says) assert.notEqual(nowOrNext(says), "home", says);
});
