// Swap cards from a spreadsheet, for the desk kit. The columns are "ref" for the home's
// number, the fields of the swap card, "note" for the household's own words, and these:

import { FIELDS, blankCard, parseValue, writeField, cardProblems } from "./swap-card.js";

/**
 * What a household would also take if somebody asks. Each column belongs to a topic, reads its
 * cell like the wish beside it, and has words of its own for when "would_say" is empty.
 */
const WOULD = {
  would_stairs_max: { topic: "stairs", like: "want_stairs_max", fact: "stairsMax", says: (n) => `Yes, up to ${n} ${n === 1 ? "flight" : "flights"} of stairs.` },
  would_rent_max: { topic: "rent", like: "want_rent_max", fact: "rentMax", says: (n) => `Yes, up to £${n} a month.` },
  would_beds_max: { topic: "beds", like: "want_beds_max", fact: "bedsMax", says: (n) => `Yes, up to ${n} bedrooms.` },
  would_areas: { topic: "area", like: "want_areas", fact: "areas", says: (slugs, areas) => `Yes, ${slugs.map((slug) => areas[slug]).join(" or ")} would do as well.` },
};

/** Split CSV text into rows. Handles quoted cells, commas, semicolons or tabs, and CRLF. */
export function readCsv(text) {
  const clean = String(text ?? "").replace(/^\uFEFF/, "");
  const head = clean.split(/\r?\n/, 1)[0];
  const comma = [",", ";", "\t"].map((mark) => [mark, head.split(mark).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < clean.length; i += 1) {
    const letter = clean[i];
    if (quoted) {
      if (letter !== "\"") cell += letter;
      else if (clean[i + 1] === "\"") { cell += "\""; i += 1; } else quoted = false;
    } else if (letter === "\"" && !cell) quoted = true;
    else if (letter === comma) { row.push(cell); cell = ""; } else if (letter === "\n" || letter === "\r") {
      if (letter === "\r" && clean[i + 1] === "\n") i += 1;
      row.push(cell); cell = "";
      if (row.some((one) => one.trim())) rows.push(row);
      row = [];
    } else cell += letter;
  }
  row.push(cell);
  if (row.some((one) => one.trim())) rows.push(row);
  return rows;
}

/**
 * Turn a spreadsheet into swap cards.
 *
 * @returns {{cards: object[], flex: object, problems: {row:number, why:string}[]}} the cards
 *   that can be used, the answers their households would give, by home number, and what is
 *   wrong with the rest, by spreadsheet row number
 */
export function cardsFromCsv(text, { areas = {}, desk = "" } = {}) {
  const rows = readCsv(text);
  const problems = [];
  const flex = {};
  if (!rows.length) return { cards: [], flex, problems: [{ row: 1, why: "The sheet is empty." }] };
  const head = rows[0].map((cell) => cell.trim().toLowerCase().replace(/[\s-]+/g, "_"));
  if (!head.includes("ref")) return { cards: [], flex, problems: [{ row: 1, why: "The first row needs a \"ref\" column." }] };
  const cards = [];
  const seen = new Set();
  rows.slice(1).forEach((cells, i) => {
    const row = i + 2;
    const at = (name) => (cells[head.indexOf(name)] ?? "").trim();
    const id = at("ref");
    if (!id) { problems.push({ row, why: "This row has no ref." }); return; }
    if (seen.has(id)) { problems.push({ row, why: `The ref ${id} is used twice.` }); return; }
    seen.add(id);
    const card = blankCard(id, desk);
    const read = (name, like = name) => {
      if (!head.includes(name) || !at(name)) return undefined;
      const value = parseValue(like, at(name), areas);
      if (value === undefined) problems.push({ row, why: `${id}: "${at(name)}" does not fit the column ${name}.` });
      return value;
    };
    for (const name of Object.keys(FIELDS)) {
      const value = read(name);
      if (value !== undefined) writeField(card, name, value);
    }
    if (head.includes("note")) card.note = at("note").slice(0, 600);
    const answers = Object.entries(WOULD).flatMap(([name, { topic, like, fact, says }]) => {
      const value = read(name, like);
      return value === undefined ? [] : [{ topic, yes: true, [fact]: value, says: at("would_say").slice(0, 200) || says(value, areas) }];
    });
    const wrong = cardProblems(card);
    if (wrong.length) { problems.push({ row, why: `${id}: ${wrong[0]}` }); return; }
    if (answers.length) flex[id] = answers;
    card.ask = answers.map((one) => one.topic);
    cards.push(card);
  });
  return { cards, flex, problems };
}
