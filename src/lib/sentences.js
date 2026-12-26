// Cuts a text into its sentences and their parts, in any script, and tells for each part whether
// it speaks of the home that somebody has or of the next one.

import { languageOf, spoken } from "./language.js";
import { nowOrNext } from "./now-or-next.js";
import { evenly } from "./spelling.js";

/** Many people put a 😩, a "((" or a "ㅠㅠ" where others have a full stop. In Thai a space is a comma, unless a number stands beside it. The dot of "3. Stock" ends nothing, and that of "at most 480." does. */
const PART = /(?:[^.,;:!?()。，；：、！？۔،؛؟।።፣፤\nㅠㅜㅋㅎ\p{Extended_Pictographic} ]|(?!(?<=\p{Script=Thai}\p{M}*)(?<!หนึ่ง|สอง|สาม|สี่|ห้า|หก|เดือนละ|ประมาณ|ไม่เกิน|ที่|กับ|และ|หรือ) (?=\p{Script=Thai})) |(?<=\d)[.,:](?=\d)|(?<=(?<!\d\d)\d)\.(?= \p{L}))+/gu;
const ENDS = /[.!?。！？۔؟।።\nㅠㅜㅋㅎ\p{Extended_Pictographic}]|\(\(|\)\)/u;

/** The parts of a text, up to the next comma or full stop. Each has its place, and `sentence` counts the sentences. */
export function partsOf(text) {
  let [end, sentence] = [0, 0];
  return [...text.matchAll(PART)].map(({ index, 0: part }) => {
    if (ENDS.test(text.slice(end, index))) sentence += 1;
    end = index + part.length;
    return { part, at: index, sentence };
  });
}

/** The sentences of a text, as they are written. */
export function sentencesOf(text) {
  const parts = partsOf(text).filter(({ part }) => /[\p{L}\d]/u.test(part));
  return [...new Set(parts.map(({ sentence }) => sentence))].map((n) => {
    const [first, last] = [parts.find(({ sentence }) => sentence === n), parts.findLast(({ sentence }) => sentence === n)];
    return text.slice(first.at, last.at + last.part.length).trim();
  });
}

/** Languages in which the verb comes last. There a part belongs to the next verb, and elsewhere to the one before it. */
const VERB_LAST = new Set("tr ko ja hi ur mr bn pa gu ta te am fa ku ckb so".split(" "));

/**
 * The parts of a text, each with the `half` that it speaks of: "home", "want", or "" when nothing
 * tells. "Quero um quarto só, no térreo" wants a flat on the ground floor, although only the
 * first part has a verb.
 */
export function halvesOf(text) {
  const parts = partsOf(text).map((one) => ({ ...one, own: nowOrNext(one.part), half: "" }));
  const last = VERB_LAST.has(spoken(languageOf(text)));
  for (const [i, one] of parts.entries()) {
    const others = (last ? parts.slice(i + 1) : parts.slice(0, i).reverse()).filter(({ sentence }) => sentence === one.sentence);
    one.half = one.own || others.find(({ own }) => own)?.own || "";
  }
  return parts;
}

/** Small letters for all, with every sign in its place. */
const small = (text) => { const said = evenly(text).toLowerCase(); return said.length === text.length ? said : text; };

/** The parts of a text in which some words of it stand, one list for every place where they do. "Een slaapkamer" may well open the next sentence. */
export function around(words, text, parts = partsOf(text)) {
  const places = [];
  const [said, wanted] = [text, words ?? ""].map(small);
  for (let at = wanted ? said.indexOf(wanted) : -1; at >= 0; at = said.indexOf(wanted, at + 1)) places.push(parts.filter((one) => one.at < at + words.length && one.at + one.part.length > at));
  return places;
}

/** Whether some words stand before the first sentence that speaks of the next home. People tell what they have, and then what they look for. */
export function beforeTheWish(words, text) {
  const parts = halvesOf(text);
  const wish = parts.find(({ half }) => half === "want")?.sentence ?? 0;
  const places = around(words, text, parts).flat();
  return places.length > 0 && places.every(({ sentence }) => sentence < wish);
}

/** "home" or "want" when all places where some words stand speak of the same home, otherwise "". */
export function halfAround(words, text) {
  const halves = new Set(around(words, text, halvesOf(text)).flat().map(({ half }) => half));
  return halves.size === 1 ? [...halves][0] : "";
}
