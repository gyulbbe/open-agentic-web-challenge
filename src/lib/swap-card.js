// The Swap Card: the small public record one household puts on a list when it wants to swap.
//
// A card says what the home is, what the household needs next and when it could move. It
// never holds a name, an address or a reason. A field that nobody has stated is null, and
// null is never treated as a yes. The written specification is docs/SWAP_CARD.md.

export const CARD_VERSION = "0.1";

/** What a home can have outside its own front door. */
export const OUTDOOR = ["none", "balcony", "garden"];

/** "Stairs do not matter to me", as a number of flights. */
export const ANY_STAIRS = 9;

/** The things a household can need, in the order the site always shows them. */
export const TOPICS = ["beds", "stairs", "area", "rent", "pets", "outdoor", "rules", "dates"];

/** Topics where a person may bend. House rules are the landlord's, so they never bend. */
export const SOFT_TOPICS = ["beds", "stairs", "area", "rent", "pets", "outdoor"];

/**
 * Every field a reader may fill in, with its place on the card and how to read its value.
 * Agents send values as text, so there is one parser per kind. `hint` tells an agent what
 * the field means: with these lines a 4B model fills in cards that it got wrong before.
 */
export const FIELDS = {
  home_beds: { at: ["home", "beds"], kind: "count", min: 1, max: 8, label: "Bedrooms now", hint: "Bedrooms in the home they have now, as a number." },
  home_stairs: { at: ["home", "stairs"], kind: "count", min: 0, max: 30, label: "Flights of stairs to the door", hint: "Flights of stairs up to their door now, as a number: ground floor 0, first floor 1, second floor 2, third floor 3." },
  home_lift: { at: ["home", "lift"], kind: "yesno", label: "Reached by lift", hint: "yes or no: a lift goes up to their door now." },
  home_area: { at: ["home", "area"], kind: "area", label: "Area now", hint: "The area of the home they have now." },
  home_rent: { at: ["home", "rent"], kind: "count", min: 50, max: 5000, label: "Rent now, a month", hint: "Rent they pay now a month, as a number." },
  home_pets: { at: ["home", "pets"], kind: "yesno", label: "Pets allowed", hint: "yes or no: pets are allowed in the home they have now." },
  home_outdoor: { at: ["home", "outdoor"], kind: "outdoor", label: "Outside space now", hint: "What the home has now: none, balcony or garden." },
  people: { at: ["household", "people"], kind: "count", min: 1, max: 12, label: "People moving", hint: "How many people will move, as a number. Children count, pets do not. Somebody who lives alone is 1." },
  rooms_needed: { at: ["household", "rooms"], kind: "count", min: 1, max: 8, label: "Bedrooms the household needs", hint: "Bedrooms the household says it needs, as a number." },
  want_beds_min: { at: ["wants", "bedsMin"], kind: "count", min: 1, max: 8, label: "Fewest bedrooms", hint: "Fewest bedrooms they want next, as a number." },
  want_beds_max: { at: ["wants", "bedsMax"], kind: "count", min: 1, max: 8, label: "Most bedrooms", hint: "Most bedrooms they want next, as a number." },
  want_stairs_max: { at: ["wants", "stairsMax"], kind: "count", min: 0, max: 30, label: "Most flights of stairs", hint: "Most flights of stairs they accept next, as a number: no stairs 0, any floor 9." },
  want_lift_ok: { at: ["wants", "liftOk"], kind: "yesno", label: "Happy to rely on a lift", hint: "yes or no: a home reached by a lift would do." },
  want_areas: { at: ["wants", "areas"], kind: "areas", label: "Areas", hint: "Areas they want next, joined by commas, or any when they do not mind." },
  want_rent_max: { at: ["wants", "rentMax"], kind: "count", min: 50, max: 5000, label: "Highest rent, a month", hint: "The most rent they can pay a month, as a number." },
  want_pets: { at: ["wants", "pets"], kind: "yesno", label: "Pets must be allowed", hint: "yes or no: pets must be allowed in the next home." },
  want_outdoor: { at: ["wants", "outdoor"], kind: "yesno", label: "Needs outside space", hint: "yes or no: they need a balcony or a garden next." },
  move_from: { at: ["from"], kind: "date", label: "Could move from", hint: "First day they can move, as YYYY-MM-DD." },
  move_to: { at: ["to"], kind: "date", label: "Could move until", hint: "Last day they can move, as YYYY-MM-DD, so the end of May is 05-31." },
};

/** An empty card: everything still to be said. */
export function blankCard(id = "ME", desk = "") {
  return {
    id,
    desk,
    home: { beds: null, stairs: null, lift: null, area: null, rent: null, pets: null, outdoor: null },
    household: { people: null, rooms: null },
    wants: {
      bedsMin: null, bedsMax: null, stairsMax: null, liftOk: null,
      areas: null, rentMax: null, pets: null, outdoor: null,
    },
    from: null,
    to: null,
    note: "",
    ask: [],
  };
}

/** Deep-copy plain card data. */
export function copyCard(card) {
  return JSON.parse(JSON.stringify(card));
}

/** Read a field of the card by its name in FIELDS. */
export function readField(card, name) {
  let value = card;
  for (const step of FIELDS[name].at) value = value?.[step];
  return value ?? null;
}

/** Write a field of the card by its name in FIELDS. */
export function writeField(card, name, value) {
  const path = FIELDS[name].at;
  let target = card;
  for (const step of path.slice(0, -1)) target = target[step] ??= {};
  target[path.at(-1)] = value;
  return card;
}

/** What one row of a list holds: the card's number, its facts, and its own words. */
export const COLUMNS = ["id", ...Object.keys(FIELDS), "note", "lang", "ask"];

/**
 * Turn cards into a table with one row for each home. That is how a list travels between
 * sites, because one message may hold 64 KB and a table needs less than half the letters.
 */
export function toTable(cards) {
  return { columns: COLUMNS, rows: cards.map((card) => COLUMNS.map((name) => (FIELDS[name] ? readField(card, name) : card[name] ?? null))) };
}

/**
 * Read a table from another site. Nothing in it is trusted: a value of the wrong kind
 * becomes null, which means "not stated", and a column nobody knows is left out.
 *
 * @returns the cards, or null when this is no table
 */
export function fromTable(table, desk = "") {
  if (!Array.isArray(table?.columns) || !Array.isArray(table.rows)) return null;
  return table.rows.filter(Array.isArray).map((row) => {
    const card = blankCard("", desk);
    table.columns.forEach((name, i) => {
      const value = row[i];
      if (Object.hasOwn(FIELDS, name)) writeField(card, name, isValue(name, value) ? value : null);
      else if (["id", "note", "lang"].includes(name) && typeof value === "string") card[name] = value.slice(0, 600);
      else if (name === "ask" && Array.isArray(value)) card.ask = value.filter((topic) => SOFT_TOPICS.includes(topic));
    });
    return card;
  });
}

/** Is this already proper card data for the field? */
function isValue(name, value) {
  const { kind, min, max } = FIELDS[name];
  switch (kind) {
    case "count": return Number.isInteger(value) && value >= min && value <= max;
    case "yesno": return typeof value === "boolean";
    case "outdoor": return OUTDOOR.includes(value);
    case "area": return typeof value === "string" && value.length <= 40;
    case "areas": return Array.isArray(value) && value.length <= 40 && value.every((area) => typeof area === "string" && area.length <= 40);
    case "date": return typeof value === "string" && toDate(value) === value;
    default: return false;
  }
}

const YES = new Set(["yes", "true", "y", "1", "ok"]);
const NO = new Set(["no", "false", "n", "0", "none"]);

function toCount(text, { min, max }) {
  const match = /-?\d+(?:[.,]\d+)?/.exec(text.replace(/(\d)[ ,](\d{3})\b/g, "$1$2"));
  if (!match) return undefined;
  const number = Math.round(Number(match[0].replace(",", ".")));
  return number >= min && number <= max ? number : undefined;
}

function toDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (!match) return undefined;
  const date = new Date(`${match[1]}-${match[2]}-${match[3]}T00:00:00Z`);
  // A date such as 2027-02-31 rolls over, so compare it with what was written.
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === match[0] ? match[0] : undefined;
}

/**
 * Turn an agent's text value into card data.
 *
 * @param {string} name a key of FIELDS
 * @param {unknown} raw the value as the agent wrote it
 * @param {Record<string,string>} areas area slug to its printed name
 * @returns the parsed value, or undefined when it does not make sense for the field
 */
export function parseValue(name, raw, areas = {}) {
  const field = FIELDS[name];
  if (!field || raw === null || raw === undefined) return undefined;
  const text = (Array.isArray(raw) ? raw.join(",") : String(raw)).trim();
  const lower = text.toLowerCase();
  const known = new Map();
  for (const [slug, label] of Object.entries(areas)) {
    known.set(slug.toLowerCase(), slug);
    known.set(String(label).toLowerCase(), slug);
  }
  switch (field.kind) {
    case "count": return toCount(text, field);
    case "yesno": return YES.has(lower) ? true : NO.has(lower) ? false : undefined;
    case "outdoor": return OUTDOOR.includes(lower) ? lower : NO.has(lower) ? "none" : undefined;
    case "date": return toDate(text);
    case "area": return known.get(lower);
    case "areas": {
      if (["any", "anywhere", "all", ""].includes(lower)) return [];
      const found = [];
      for (const part of lower.split(/\s*[,;/]\s*|\s+or\s+|\s+and\s+/)) {
        const slug = known.get(part.trim());
        if (!slug) return undefined;
        if (!found.includes(slug)) found.push(slug);
      }
      return found.length ? found : undefined;
    }
    default: return undefined;
  }
}

/** List what is wrong with a card, in plain words. An empty list means it can be used. */
export function cardProblems(card) {
  const problems = [];
  const { bedsMin, bedsMax } = card.wants;
  if (card.home.beds === null) problems.push("How many bedrooms does the home have now?");
  if (bedsMin === null && bedsMax === null) problems.push("How many bedrooms are needed next?");
  if (bedsMin !== null && bedsMax !== null && bedsMin > bedsMax) problems.push("The fewest bedrooms is more than the most bedrooms.");
  if (card.from && card.to && card.from > card.to) problems.push("The first moving date is after the last one.");
  return problems;
}

/** Say how you get to a home's front door. */
export function accessWords(home) {
  if (home.stairs === null || home.stairs === undefined) return "stairs not stated";
  if (home.stairs === 0) return home.lift ? "lift to the door" : "no steps";
  return home.stairs === 1 ? "one flight of stairs" : `${home.stairs} flights of stairs`;
}

/** Say what a household can manage on the way to its front door. */
export function reachWords(wants) {
  if (wants.stairsMax === null || wants.stairsMax === undefined) return "stairs not stated";
  if (wants.stairsMax >= ANY_STAIRS) return "any number of stairs";
  if (wants.stairsMax === 0) return wants.liftOk ? "no steps, or a lift" : "no steps and no lift";
  const flights = wants.stairsMax === 1 ? "one flight" : `${wants.stairsMax} flights`;
  return `${flights} at most${wants.liftOk === false ? ", no lift" : ""}`;
}

/** Say how many bedrooms, such as "2 bedrooms" or "2 to 3 bedrooms". */
export function bedWords(min, max = min) {
  if (min === null && max === null) return "bedrooms not stated";
  const low = min ?? max;
  const high = max ?? min;
  if (low === high) return low === 1 ? "1 bedroom" : `${low} bedrooms`;
  return `${low} to ${high} bedrooms`;
}

/** One line about a home, for lists and for the agents. */
export function homeLine(card, areas = {}) {
  const { home } = card;
  const parts = [bedWords(home.beds), home.area ? areas[home.area] || home.area : "area not stated", accessWords(home)];
  if (home.rent !== null) parts.push(`£${home.rent} a month`);
  if (home.pets === true) parts.push("pets allowed");
  if (home.pets === false) parts.push("no pets");
  if (home.outdoor && home.outdoor !== "none") parts.push(home.outdoor);
  return parts.join(", ");
}

/** One line about what a household is looking for. */
export function wantsLine(card, areas = {}) {
  const { wants } = card;
  const parts = [bedWords(wants.bedsMin, wants.bedsMax)];
  if (wants.areas === null) parts.push("area not stated");
  else parts.push(wants.areas.length ? wants.areas.map((slug) => areas[slug] || slug).join(" or ") : "any area");
  parts.push(reachWords(wants));
  if (wants.rentMax !== null) parts.push(`up to £${wants.rentMax} a month`);
  if (wants.pets) parts.push("pets allowed");
  if (wants.outdoor) parts.push("balcony or garden");
  return parts.join(", ");
}
