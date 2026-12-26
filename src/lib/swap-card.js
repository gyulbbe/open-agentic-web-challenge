// The Swap Card: the small public record one household puts on a list when it wants to swap.
//
// A card says what the home is, what the household needs next and when it could move. It
// never holds a name, an address or a reason. A field that nobody has stated is null, and
// null is never treated as a yes. The written specification is docs/SWAP_CARD.md.

import { areaKey } from "./areas.js";
import { toDate } from "./dates.js";
import { plainDigits } from "./numbers.js";

export const CARD_VERSION = "0.1";

/** What a home can have outside its own front door. */
export const OUTDOOR = ["none", "balcony", "garden"];

/** The number of a home whose household has not given one. It fits wherever a home number does. */
export const NO_NUMBER = "NEW-01";

/** Prefixes that no desk can have: a home without a number, and an advert that a visitor pasted. */
export const RESERVED = ["NEW", "AD"];

/** "Stairs do not matter to me", as a number of flights. */
export const ANY_STAIRS = 9;

/** A page takes this many homes from one list. That is long enough for a whole town, and a longer one would only stop the page. */
export const LONGEST_LIST = 2000;

/** The things a household can need, in the order the site always shows them. */
export const TOPICS = ["beds", "stairs", "area", "rent", "pets", "outdoor", "rules", "dates"];

/** Topics where a person may bend. House rules are the landlord's, so they never bend. */
export const SOFT_TOPICS = ["beds", "stairs", "area", "rent", "pets", "outdoor"];

/**
 * Every field a reader may fill in, with its place on the card and how to read its value.
 * Agents send values as text, so there is one parser per kind. `hint` tells an agent what
 * the field means: with these lines a 4B model fills in cards that it got wrong before.
 * `ask` is what to ask somebody whose card leaves a field open that a search needs.
 */
export const FIELDS = {
  home_beds: { at: ["home", "beds"], kind: "count", min: 0, max: 8, label: "Bedrooms now", hint: "Bedrooms in the home they have now, as a number. A studio has 0.", ask: "How many bedrooms does your home have now?" },
  home_stairs: { at: ["home", "stairs"], kind: "count", min: 0, max: 30, label: "Flights of stairs to the door", hint: "Flights of stairs up to their door now, as a number: ground floor 0, first floor 1, second floor 2, third floor 3.", ask: "How do you get to your front door: how many flights of stairs, or a lift?" },
  home_lift: { at: ["home", "lift"], kind: "yesno", label: "Reached by lift", hint: "yes or no: a lift goes up to their door now." },
  home_area: { at: ["home", "area"], kind: "area", label: "Area now", hint: "The area of the home they have now.", ask: "Which area is your home in?" },
  home_rent: { at: ["home", "rent"], kind: "count", min: 50, max: 5000, label: "Rent now, a month", hint: "Rent they pay now a month, as a number.", ask: "What is your rent a month?" },
  home_pets: { at: ["home", "pets"], kind: "yesno", label: "Pets allowed", hint: "yes or no: pets are allowed in the home they have now." },
  home_outdoor: { at: ["home", "outdoor"], kind: "outdoor", label: "Outside space now", hint: "What the home has now: none, balcony or garden." },
  people: { at: ["household", "people"], kind: "count", min: 1, max: 12, label: "People moving", hint: "How many people will move, as a number: the writer, the other adults and every child. Pets do not count." },
  rooms_needed: { at: ["household", "rooms"], kind: "count", min: 1, max: 8, label: "Bedrooms the household needs", hint: "Bedrooms the household says it needs, as a number." },
  want_beds_min: { at: ["wants", "bedsMin"], kind: "count", min: 0, max: 8, label: "Fewest bedrooms", hint: "Fewest bedrooms they want next, as a number.", ask: "How many bedrooms do you need next?" },
  want_beds_max: { at: ["wants", "bedsMax"], kind: "count", min: 0, max: 8, label: "Most bedrooms", hint: "Most bedrooms they want next, as a number." },
  want_stairs_max: { at: ["wants", "stairsMax"], kind: "count", min: 0, max: 30, label: "Most flights of stairs", hint: "Most flights of stairs they accept next, as a number: no stairs 0, any floor 9.", ask: "How many flights of stairs could you manage?" },
  want_lift_ok: { at: ["wants", "liftOk"], kind: "yesno", label: "Happy to rely on a lift", hint: "yes or no: a home reached by a lift would do." },
  want_areas: { at: ["wants", "areas"], kind: "areas", label: "Areas", hint: "Areas they want next, joined by commas, or any when they do not mind.", ask: "Which areas would you move to?" },
  want_rent_max: { at: ["wants", "rentMax"], kind: "count", min: 50, max: 5000, label: "Highest rent, a month", hint: "The most rent they can pay a month, as a number.", ask: "What is the most rent you could pay?" },
  want_pets: { at: ["wants", "pets"], kind: "yesno", label: "Pets must be allowed", hint: "yes or no: pets must be allowed in the next home." },
  want_outdoor: { at: ["wants", "outdoor"], kind: "yesno", label: "Needs outside space", hint: "yes or no: they need a balcony or a garden next." },
  move_from: { at: ["from"], kind: "date", label: "Could move from", hint: "The day from which they can move, as YYYY-MM-DD. It is before move_to." },
  move_to: { at: ["to"], kind: "date", label: "Could move until", hint: "The last day on which they can move, as YYYY-MM-DD." },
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

/** A home with one room for everything has no bedroom. */
const STUDIO = /^(?:an? )?(?:studio(?: flat| apartment)?|bed-?sit(?:ter)?)$/;

/** The words for outside space that agents leave in the writer's own language. */
const OUTSIDE = { garden: /g[aä]rd|garten|giardin|jard|tuin|ogr[oó]d|gr[aă]din|bah[cç]e|сад|градин|정원|마당|庭|花园|बगी|বাগান|باغ|حديقة/i, balcony: /bal[ck]|varanda|терас|балкон|발코니|베란다|ベランダ|バルコニー|阳台|बालकनी|বারান্দা|ব্যালকনি|بالكون|شرفة/i };

/** One kind of outside space. A text that names both does not say which. */
function toOutdoor(text) {
  const named = Object.keys(OUTSIDE).filter((one) => OUTSIDE[one].test(text));
  return NO.has(text) ? "none" : named.length === 1 && !/^(?:no|kein|sin|sans|sem|senza|bez|geen|fără)\b/i.test(text) ? named[0] : undefined;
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
  const text = plainDigits(Array.isArray(raw) ? raw.join(",") : String(raw)).trim();
  const lower = text.toLowerCase();
  const known = new Map(Object.entries(areas).flatMap(([slug, label]) => [[areaKey(slug), slug], [areaKey(label), slug]]));
  switch (field.kind) {
    case "count": return /_beds/.test(name) && STUDIO.test(lower) ? 0 : toCount(text, field);
    case "yesno": return YES.has(lower) ? true : NO.has(lower) ? false : undefined;
    case "outdoor": return OUTDOOR.includes(lower) ? lower : toOutdoor(lower);
    // "2027-03-01 to 2027-07-31" tells both days. Each field takes its own.
    case "date": return toDate(name === "move_to" ? text.split(/\s+(?:to|until|till)\s+|\s*[–/]\s*/).at(-1) : text);
    case "area": return known.get(areaKey(lower));
    case "areas": {
      if (["any", "anywhere", "all", ""].includes(lower)) return [];
      const found = [];
      for (const part of lower.split(/\s*[,;/]\s*|\s+or\s+|\s+and\s+/)) {
        const slug = known.get(areaKey(part));
        if (!slug) return undefined;
        if (!found.includes(slug)) found.push(slug);
      }
      return found.length ? found : undefined;
    }
    default: return undefined;
  }
}

/** True for a home's number in a list, such as "HR-12": the letters of its desk, and up to five digits. */
export const isHomeNumber = (text) => /^[A-Z]{1,4}-\d{1,5}$/.test(text);
/** The home numbers in a text. "HR-2026-VG6WV" is a receipt and "ABCD-2345" a ring's code, so neither names a home. */
export const homeNumbersIn = (text) => [...text.matchAll(/\b(?![A-Z]{4}-[2-9]{4}\b)[A-Z]{1,4}-\d{1,5}\b(?!-)/g)].map(([one]) => one);

/** What a search still needs to know, field by field, each with the question that asks for it. */
export const openQuestions = (card) => Object.entries(FIELDS).filter(([field, { ask }]) => ask && readField(card, field) === null).map(([field, { ask }]) => ({ field, ask }));

/** What a search can do without, but nobody should overlook. */
const OPEN = { want_pets: "whether a pet comes along", move_from: "from when you could move", move_to: "until when you could move", move: "when the move could be" };

/** What nobody has said yet of that, in words. With `anyDay` they have said that no day matters. */
export const leftOpen = ({ wants, from, to }, anyDay = false) => [wants.pets === null && OPEN.want_pets, !anyDay && (from || to ? (!from && OPEN.move_from) || (!to && OPEN.move_to) : OPEN.move)].filter(Boolean);

/** The fields that a sentence with such words leaves open. */
export const openIn = (sentence) => Object.keys(OPEN).filter((name) => sentence.includes(OPEN[name])).flatMap((name) => (name === "move" ? ["move_from", "move_to"] : name));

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

/** What matters most about a home, in one breath: "2 bedrooms, Canalside, lift to the door, £498". */
export function homeWords({ home }, areas) {
  return `${bedWords(home.beds)}, ${areas[home.area] || "area not stated"}, ${accessWords(home)}${home.rent ? `, £${home.rent}` : ""}${home.pets === false ? ", no pets" : ""}`;
}

/** Say what a household can manage on the way to its front door. */
export function reachWords(wants) {
  if (wants.stairsMax === null || wants.stairsMax === undefined) return "stairs not stated";
  if (wants.stairsMax >= ANY_STAIRS) return "any number of stairs";
  if (wants.stairsMax === 0) return wants.liftOk ? "no steps, or a lift" : wants.liftOk === null ? "no steps, lift not stated" : "no steps and no lift";
  const flights = wants.stairsMax === 1 ? "one flight" : `${wants.stairsMax} flights`;
  return `${flights} at most${wants.liftOk === false ? ", no lift" : ""}`;
}

/** Say how many bedrooms, such as "2 bedrooms", "2 to 3 bedrooms", "2 or more bedrooms" or "a studio". */
export function bedWords(min, max = min) {
  if (min === null && max === null) return "bedrooms not stated";
  const low = min ?? max;
  const high = max ?? min;
  const most = high === 1 ? "1 bedroom" : `${high} bedrooms`;
  if (low < high && high === FIELDS.want_beds_max.max) return low === 0 ? "any number of bedrooms" : `${low} or more bedrooms`;
  if (low === 0) return high === 0 ? "a studio" : `a studio or ${high === 1 ? "" : "up to "}${most}`;
  return low === high ? most : `${low} to ${most}`;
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
