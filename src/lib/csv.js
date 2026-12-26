// Swap cards from a spreadsheet, for the desk kit. The columns are "ref" for the home's number,
// the fields of the swap card and "note" for the household's own words. A sheet that somebody
// has already may call them what it likes, as long as the name is one of those below.

import { dayFirst } from "./dates.js";
import { joinThousands } from "./numbers.js";
import { isWeekly, rentInCell, SMALL } from "./rents.js";
import { bedsIn, floorIn, peopleIn, privateIn, rentUnit, roomsIn } from "./sheet-cells.js";
import { ANY_STAIRS, FIELDS, bedWords, blankCard, parseValue, writeField, cardProblems } from "./swap-card.js";

/**
 * What landlords call these columns in sheets of their own. "Comments", "location" and "UPRN" are
 * not among them: the first may hold what nobody should read, and the others lead to an address.
 */
export const ALSO = {
  ref: "reference id no number code home home_no home_number home_ref home_id property property_no property_number property_ref property_reference property_id unit unit_no unit_number unit_ref unit_id",
  home_beds: "beds bedrooms no_of_beds no_of_bedrooms number_of_bedrooms bedrooms_now current_bedrooms",
  home_stairs: "stairs flights flights_of_stairs floor floor_no floor_level level storey",
  home_lift: "lift lift_access has_lift elevator",
  home_area: "area neighbourhood neighborhood district estate scheme ward",
  home_rent: "rent monthly_rent rent_monthly rent_pcm rent_per_month rent_a_month rent_month current_rent rent_now weekly_rent rent_weekly rent_pw rent_per_week",
  home_pets: "pets pets_allowed pets_ok",
  home_outdoor: "outdoor outdoors outdoor_space outside outside_space private_outdoor_space",
  people: "persons occupants household_size number_of_people people_in_household",
  rooms_needed: "bedroom_need bedroom_entitlement entitled_to",
  want_beds_min: "want_beds wants_beds beds_wanted beds_needed want_bedrooms wants_bedrooms wanted_bedrooms bedrooms_wanted bedrooms_needed bedrooms_required needs_bedrooms min_beds min_bedrooms",
  want_beds_max: "max_beds max_bedrooms",
  want_stairs_max: "max_stairs max_flights max_floor highest_floor",
  want_lift_ok: "lift_ok",
  want_areas: "want_area wants_area wants_areas wanted_area wanted_areas area_wanted areas_wanted preferred_area preferred_areas",
  want_rent_max: "max_rent maximum_rent rent_max highest_rent rent_limit budget max_weekly_rent",
  want_pets: "has_pet has_pets pet bringing_pets",
  want_outdoor: "wants_garden needs_garden wants_outside_space needs_outside_space",
  move_from: "from available_from earliest_move move_after",
  move_to: "to until available_until latest_move move_by move_before",
  note: "own_words",
};
const NAMES = new Map(Object.entries(ALSO).flatMap(([name, words]) => [name, ...words.split(" ")].map((word) => [word, name])));
/** What a heading may say besides its name: "Max rent per week", "Pets allowed Y/N". */
const BESIDES = /^(?:weekly|monthly)_|_(?:weekly|monthly)(?=_)|(?:_(?:y_n|y_or_n|yn|yes_no|yes_or_no|gbp|p_?c_?m|p_?m|p_?w|(?:per|a)_(?:week|month)|weekly|monthly|week|month))+$/g;
/** Words in the name of a column that a swap may need. */
const LIKELY = /\b(?:bed\w*|pets?|lift|stairs|floor|rent|areas?|garden|balcony|needs?|wants?|move)\b/i;

/** The columns without which no home can be matched, and what to call them. */
const NEEDED = [["ref", "the number of each home", "ref"], ["home_beds", "how many bedrooms each home has", "bedrooms"], ["want_beds_min", "how many bedrooms each household needs next", "bedrooms needed"]];

/**
 * What a household would also take if somebody asks. Each column belongs to a topic, reads its
 * cell like the wish beside it, and has words of its own for when "would_say" is empty.
 */
const WOULD = {
  would_stairs_max: { topic: "stairs", like: "want_stairs_max", fact: "stairsMax", says: (n) => `Yes, up to ${n} ${n === 1 ? "flight" : "flights"} of stairs.` },
  would_rent_max: { topic: "rent", like: "want_rent_max", fact: "rentMax", says: (n) => `Yes, up to £${n} a month.` },
  would_beds_max: { topic: "beds", like: "want_beds_max", fact: "bedsMax", says: (n) => `Yes, up to ${bedWords(n)}.` },
  would_areas: { topic: "area", like: "want_areas", fact: "areas", says: (slugs, areas) => `Yes, ${slugs.map((slug) => areas[slug]).join(" or ")} would do as well.` },
};

/** The text of a sheet's file. Excel's plain "CSV" still has the old Windows letters, in which an é is one byte. */
export function sheetText(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { return new TextDecoder("windows-1252").decode(bytes); }
}

/**
 * Split CSV text into rows. Handles quoted cells, commas, semicolons or tabs, and CRLF.
 * `open` is the row in which a quotation mark opens that nobody closes, or 0.
 */
export function readCsv(text) {
  const clean = String(text ?? "").replace(/^\uFEFF/, "");
  const head = clean.split(/\r?\n/, 1)[0];
  const comma = [",", ";", "\t"].map((mark) => [mark, head.split(mark).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const letter = clean[i];
    if (quoted) {
      if (letter !== "\"") cell += letter;
      else if (clean[i + 1] === "\"") { cell += "\""; i += 1; } else quoted = 0;
    } else if (letter === "\"" && !cell) quoted = rows.length + 1;
    else if (letter === comma) { row.push(cell); cell = ""; } else if (letter === "\n" || letter === "\r") {
      if (letter === "\r" && clean[i + 1] === "\n") i += 1;
      row.push(cell); cell = "";
      if (row.some((one) => one.trim())) rows.push(row);
      row = [];
    } else cell += letter;
  }
  row.push(cell);
  if (row.some((one) => one.trim())) rows.push(row);
  return { rows, open: quoted };
}

/** What each column of the first row means, or "" for one that the kit does not know. Of two that mean the same, the one with the kit's own name counts, or else the first. */
function columnsIn(head) {
  const names = head.map((cell) => cell.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, ""));
  const known = names.map((name) => NAMES.get(name) ?? (Object.hasOwn(WOULD, name) || name === "would_say" ? name : NAMES.get(name.replace(BESIDES, "")) ?? ""));
  return known.map((name, i) => ((names.includes(name) ? names : known).indexOf(name) === i ? name : ""));
}

/** What to tell a landlord about the columns that stay out of the desk. "" when all of them come in. */
export function leftWords(left) {
  const likely = left.filter((title) => LIKELY.test(title.replaceAll("_", " "))).map((title) => `"${title}"`).join(" or ");
  return left.length ? `Columns that stay out of the desk: ${left.join(", ")}.${likely ? ` The kit does not know what ${likely} means. If a swap needs it, take a name from its list.` : ""}` : "";
}

/**
 * Which rent columns are by the week. Where one heading says "week" and another says nothing, the
 * amounts tell: by the month they would be more than four times as high.
 *
 * @param {{name:string, title:string, cells:string[]}[]} columns
 * @returns {{weekly:string[], notes:string[]}} their names, and what the landlord should know about them
 */
function rentsByTheWeek(columns) {
  const middle = (cells) => { const amounts = cells.map((cell) => Number(/\d+/.exec(joinThousands(cell))?.[0] ?? 0)).filter(Boolean).sort((a, b) => a - b); return amounts[amounts.length >> 1]; };
  const marked = columns.find(({ title }) => rentUnit(title) === "week");
  const notes = [];
  const weekly = columns.filter(({ title, cells }) => {
    if (rentUnit(title)) return rentUnit(title) === "week";
    const amount = middle(cells.filter((cell) => !rentUnit(cell)));
    const isToo = Boolean(marked) && amount < 2 * middle(marked.cells.filter((cell) => rentUnit(cell) !== "month"));
    if (isToo) notes.push(`The amounts under "${title}" count as rents by the week, like those under "${marked.title}".`);
    else if (amount < SMALL) notes.push(`The amounts under "${title}" count as rents by the month. If they are by the week, call the column "${title} per week".`);
    return isToo;
  });
  return { weekly: weekly.map(({ name }) => name), notes };
}

/** "QH001", "qh 1" and "1" are home QH-001 or QH-1 of the desk with the letters QH. Anything else stays as it is. */
function numberOf(text, prefix) {
  const digits = prefix && new RegExp(`^(?:${prefix}[ /_.-]?)?(\\d{1,5})$`, "i").exec(text)?.[1];
  return digits ? `${prefix}-${digits}` : text;
}

/** What a sheet says about its desk before anybody has filled in a form: its areas, and the letters in front of its home numbers. */
export function sheetSays(text) {
  const { rows: [head = [], ...rows] } = readCsv(text);
  const columns = columnsIn(head);
  const cells = (name) => rows.map((row) => (row[columns.indexOf(name)] ?? "").trim()).filter(Boolean);
  const letters = new Set(cells("ref").map((ref) => /^([A-Z]{1,4})[ /_.-]?\d{1,5}$/i.exec(ref)?.[1].toUpperCase()));
  const areas = [...new Set(cells("home_area"))];
  // A column with a digit in it, or with as many names as a street directory, holds addresses.
  return { areas: areas.length < 25 && !areas.some((name) => /\d/.test(name)) ? areas : [], prefix: letters.size === 1 ? [...letters][0] ?? "" : "" };
}

/**
 * Turn a spreadsheet into swap cards.
 *
 * @param {string} text the sheet as CSV
 * @param {{areas?:Record<string,string>, desk?:string, prefix?:string}} desk the desk that the
 *   homes belong to. With its letters, a home that is only called 12 gets the number HR-12, and
 *   a ref that is no number, such as an address, is refused
 * @returns {{cards: object[], flex: object, problems: {row:number, why:string}[], left: string[], notes: string[], rows: number}}
 *   the cards that can be used, the answers their households would give, by home number, what
 *   is wrong with the rest, by spreadsheet row number, the columns that nobody reads, how the kit
 *   has read what could mean two things, and the number of homes on the sheet
 */
export function cardsFromCsv(text, { areas = {}, desk = "", prefix = "" } = {}) {
  const { rows, open } = readCsv(text);
  // Letters that are none, such as a bracket, are for the form to complain about.
  const letters = /^[A-Z]{1,4}$/.test(prefix) ? prefix : "";
  const problems = [];
  const flex = {};
  const useless = (row, why) => ({ cards: [], flex, problems: [{ row, why }], left: [], notes: [], rows: 0 });
  if (!rows.length) return useless(1, "The sheet is empty.");
  if (open) return useless(open, "A quotation mark opens here and never closes, so the rest of the sheet runs into one cell. Close it, or take it out.");
  const head = columnsIn(rows[0]);
  const left = rows[0].map((cell) => cell.trim()).filter((cell, i) => cell && !head[i]);
  const missing = NEEDED.filter(([name]) => !head.includes(name) && !(name === "want_beds_min" && head.includes("want_beds_max")));
  if (missing.length) return { cards: [], flex, problems: missing.map(([, what, word]) => ({ row: 1, why: `No column says ${what}. Call it "${word}".` })), left, notes: [], rows: rows.length - 1 };
  if (rows.length === 1) return useless(2, "There are headings, but no homes below them.");
  const title = (name) => rows[0][head.indexOf(name)]?.trim() ?? "";
  const isFloor = !head.includes("home_stairs") || /floor|level|storey/i.test(title("home_stairs"));
  const { weekly, notes } = rentsByTheWeek(head.filter((name) => /_rent/.test(name)).map((name) => ({ name, title: title(name), cells: rows.slice(1).map((cells) => (cells[head.indexOf(name)] ?? "").trim()) })));
  // "Min bedrooms" alone says that more would do. "Bedrooms needed" does not.
  const isFewest = !head.includes("want_beds_max") && /\b(?:min|fewest|least)/i.test(title("want_beds_min").replaceAll("_", " "));
  if (isFewest) notes.push(`A number under "${title("want_beds_min")}" counts as "or more", because no column says the most.`);
  const cards = [];
  const seen = new Set();
  rows.slice(1).forEach((cells, i) => {
    const row = i + 2;
    const written = (name) => (cells[head.indexOf(name)] ?? "").trim();
    /** What a cell says, in the words of a card. Undefined when it cannot be read as one thing. */
    const at = (name) => {
      const cell = written(name);
      if (/_stairs/.test(name)) return name !== "home_stairs" && /^any\b/i.test(cell) ? ANY_STAIRS : floorIn(cell);
      if (/^move_/.test(name)) return dayFirst(cell);
      if (name === "want_beds_min") return bedsIn(cell)?.[0];
      if (/_beds_max/.test(name)) return bedsIn(cell)?.findLast((end) => end !== null);
      if (name === "home_beds" || name === "rooms_needed") return roomsIn(cell);
      if (name === "people") return peopleIn(cell);
      return weekly.includes(name) || (/_rent/.test(name) && isWeekly(cell)) ? rentInCell(cell, weekly.includes(name)) : cell;
    };
    const id = numberOf(written("ref"), letters);
    if (!id) { problems.push({ row, why: "This row has no ref." }); return; }
    if (letters && !new RegExp(`^${letters}-\\d{1,5}$`).test(id)) {
      const more = /\d\s+\p{L}{3}/u.test(id) ? "An address has no place on a public list." : "If your own references are longer, give each home a short number in a column called \"ref\".";
      problems.push({ row, why: `The ref "${id.slice(0, 40)}" is no home number. Write one such as ${letters}-12, or only 12. ${more}` });
      return;
    }
    if (seen.has(id)) { problems.push({ row, why: `The ref ${id} is used twice.` }); return; }
    seen.add(id);
    const card = blankCard(id, desk);
    const unread = [];
    const read = (name, like = name) => {
      if (!head.includes(name) || !written(name)) return undefined;
      const value = parseValue(like, at(name), areas);
      if (value === undefined) unread.push(name);
      if (value === undefined) problems.push({ row, why: `${id}: "${written(name)}" does not fit the column "${title(name)}".${/^want_beds/.test(like) ? " Write it like 2, \"2 or 3\" or 2+." : ""}` });
      return value;
    };
    /** Words that go on the public list. */
    const open = (name) => {
      const found = privateIn(written(name));
      if (found) problems.push({ row, why: `${id}: the words under "${title(name)}" hold ${found}, and anybody can read the list. Take it out.` });
      return found ? "" : written(name);
    };
    for (const name of Object.keys(FIELDS)) {
      const value = read(name);
      if (value !== undefined) writeField(card, name, value);
    }
    // "2 or 3" in one cell holds both ends.
    const { wants } = card;
    if (wants.bedsMin !== null) wants.bedsMax ??= bedsIn(written("want_beds_min"))[1] ?? (isFewest ? FIELDS.want_beds_max.max : null);
    else if (wants.bedsMax !== null && bedsIn(written("want_beds_max"))[1] !== null) [wants.bedsMin] = bedsIn(written("want_beds_max"));
    // The sheet names the floor, and a lift goes there. A card counts the stairs that somebody has to climb.
    if (card.home.lift && isFloor) card.home.stairs = 0;
    if (head.includes("note")) card.note = open("note").slice(0, 600);
    const says = head.includes("would_say") ? open("would_say").slice(0, 200) : "";
    const answers = Object.entries(WOULD).flatMap(([name, { topic, like, fact, says: usual }]) => {
      const value = read(name, like);
      return value === undefined ? [] : [{ topic, yes: true, [fact]: value, says: says || usual(value, areas) }];
    });
    const [wrong] = cardProblems(card);
    // A number of bedrooms that could not be read has been named already.
    if (wrong && !unread.some((name) => /_beds/.test(name))) problems.push({ row, why: `${id}: ${wrong}` });
    if (wrong) return;
    if (answers.length) flex[id] = answers;
    card.ask = answers.map((one) => one.topic);
    cards.push(card);
  });
  return { cards, flex, problems, left, notes, rows: rows.length - 1 };
}
