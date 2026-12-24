// Swap cards from a spreadsheet and back, for the desk kit.

import { FIELDS, blankCard, parseValue, readField, writeField, cardProblems } from "./swap-card.js";

/** The columns of the spreadsheet, in order. "ref" and "note" are plain text. */
export const COLUMNS = ["ref", ...Object.keys(FIELDS), "note"];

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
 * @returns {{cards: object[], problems: {row:number, why:string}[]}} the cards that can be
 *   used, and what is wrong with the rest, by spreadsheet row number
 */
export function cardsFromCsv(text, { areas = {}, desk = "" } = {}) {
  const rows = readCsv(text);
  const problems = [];
  if (!rows.length) return { cards: [], problems: [{ row: 1, why: "The sheet is empty." }] };
  const head = rows[0].map((cell) => cell.trim().toLowerCase().replace(/[\s-]+/g, "_"));
  if (!head.includes("ref")) return { cards: [], problems: [{ row: 1, why: "The first row needs a \"ref\" column." }] };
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
    for (const name of Object.keys(FIELDS)) {
      if (!head.includes(name) || !at(name)) continue;
      const value = parseValue(name, at(name), areas);
      if (value === undefined) problems.push({ row, why: `${id}: "${at(name)}" does not fit the column ${name}.` });
      else writeField(card, name, value);
    }
    if (head.includes("note")) card.note = at("note").slice(0, 600);
    const wrong = cardProblems(card);
    if (wrong.length) problems.push({ row, why: `${id}: ${wrong[0]}` });
    else cards.push(card);
  });
  return { cards, problems };
}

/** Turn swap cards into a spreadsheet, for a file that people can edit. */
export function csvFromCards(cards) {
  const quote = (value) => (/[",;\n]/.test(value) ? `"${value.replace(/"/g, "\"\"")}"` : value);
  const words = (value) => (value === null || value === undefined ? "" : value === true ? "yes" : value === false ? "no" : Array.isArray(value) ? value.join(", ") || "any" : String(value));
  const rows = cards.map((card) => COLUMNS.map((name) => quote(name === "ref" ? card.id : name === "note" ? card.note || "" : words(readField(card, name)))).join(","));
  return `${[COLUMNS.join(","), ...rows].join("\n")}\n`;
}
