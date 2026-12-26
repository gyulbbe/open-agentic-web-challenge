// Makes the made-up town of Saltmere: the swap lists of three landlords, and what their
// tenants would bend on. Everybody in it is invented.
//
//   node scripts/make-town.mjs           write src/desks/<desk>/homes.json and flex.json
//   node scripts/make-town.mjs --check   fail when the files are not what this script makes
//
// The fourth desk, the Canal Quarter noticeboard, is written by hand in
// src/desks/canal-quarter/cards.json, because handwriting is the whole point of it.
//
// A few households are written by hand below, so that the demo has a story. The rest come
// from a seeded generator. When a generated household spoils the story, for example by
// closing a ring too early, that household alone is rolled again. tests/town.test.mjs
// checks the same story on the published files.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { blankCard } from "../src/lib/swap-card.js";
import { storyProblem } from "../src/lib/town-story.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const AREAS = {
  harbour: "Harbour",
  ropewalks: "Ropewalks",
  canalside: "Canalside",
  millrace: "Millrace",
  hill: "St Brigid's Hill",
  northgate: "Northgate",
};

const SEED = 1948;

/** Where each landlord's homes are, and how many it lists. */
export const DESKS = {
  "harbour-row": { key: "harbour_row", prefix: "HR", homes: 58, areas: { harbour: 5, northgate: 4, canalside: 3, ropewalks: 1 }, stairs: [2, 3, 3, 2, 1], lifts: 0.3 },
  millrace: { key: "millrace", prefix: "MC", homes: 40, areas: { millrace: 5, ropewalks: 4, canalside: 1 }, stairs: [3, 4, 2, 0, 0], lifts: 0.05 },
  "saint-brigids": { key: "saint_brigids", prefix: "SB", homes: 34, areas: { hill: 6, northgate: 2 }, stairs: [6, 2, 1, 0, 0], lifts: 0.45 },
};

const RENT = { 1: [404, 446], 2: [470, 522], 3: [532, 590], 4: [598, 648] };

/** The households of the demo story. Their stories are only told on the demo pages. */
const NAMED = {
  "harbour-row": [
    {
      id: "HR-12", home: { beds: 1, stairs: 4, lift: false, area: "harbour", rent: 428, pets: true, outdoor: "none" },
      household: { people: 3, rooms: 2 },
      wants: { bedsMin: 2, bedsMax: 2, stairsMax: 0, liftOk: true, areas: ["canalside", "harbour", "ropewalks"], rentMax: 560, pets: true, outdoor: false },
      from: "2027-02-01", to: "2027-04-30", note: "Top floor, no lift, but you can see the whole harbour from the sink.",
    },
  ],
  millrace: [
    {
      id: "MC-08", home: { beds: 3, stairs: 1, lift: false, area: "ropewalks", rent: 566, pets: true, outdoor: "garden" },
      household: { people: 1, rooms: 1 },
      wants: { bedsMin: 1, bedsMax: 1, stairsMax: 0, liftOk: false, areas: ["hill", "harbour"], rentMax: 480, pets: false, outdoor: true },
      from: "2027-02-01", to: "2027-06-30", note: "Two empty bedrooms and a garden that wants children in it.",
      ask: ["stairs", "area", "outdoor"],
      flex: [
        { topic: "stairs", yes: false, says: "No. This household would not rely on a lift." },
        { topic: "area", yes: true, areas: ["ropewalks"], says: "Yes, Ropewalks would do as well." },
        { topic: "outdoor", yes: false, says: "No. Somewhere to sit outside is a must." },
      ],
    },
  ],
  "saint-brigids": [
    {
      id: "SB-07", home: { beds: 1, stairs: 0, lift: false, area: "hill", rent: 442, pets: true, outdoor: "garden" },
      household: { people: 1, rooms: 1 },
      wants: { bedsMin: 1, bedsMax: 1, stairsMax: 9, liftOk: true, areas: ["harbour"], rentMax: 460, pets: false, outdoor: false },
      from: "2027-01-20", to: "2027-04-15", note: "Night shifts at the port. Two buses each way is two too many.",
      ask: ["rent"],
      flex: [{ topic: "rent", yes: true, rentMax: 475, says: "Yes, up to £475 a month." }],
    },
    {
      id: "SB-19", home: { beds: 1, stairs: 0, lift: false, area: "hill", rent: 436, pets: true, outdoor: "balcony" },
      household: { people: 1, rooms: 1 },
      wants: { bedsMin: 1, bedsMax: 1, stairsMax: 3, liftOk: true, areas: ["harbour"], rentMax: 450, pets: true, outdoor: false },
      from: "2027-01-15", to: "2027-05-31", note: "Looking for the harbour. One cat, very little furniture.",
      ask: ["stairs", "rent"],
      flex: [
        { topic: "stairs", yes: true, stairsMax: 4, only: { pets: true }, says: "Yes, four flights is fine, as long as pets are allowed there." },
        { topic: "rent", yes: false, says: "No. £450 is the most this household can pay." },
      ],
    },
  ],
};

const NOTES = [
  "Quiet street, good neighbours.", "Near the school gates.", "South-facing, warm in winter.", "New boiler last spring.",
  "Bus stop outside.", "Washing line shared with next door.", "Bath, no shower.", "Good big kitchen.", "Bit noisy on match days.",
  "Shed included if you want it.", "Freshly painted.", "Next to the library.",
];

/** A small seeded random generator (mulberry32), so the town is the same every time. */
class Dice {
  constructor(seed) { this.state = seed >>> 0; }
  roll() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  chance(share) { return this.roll() < share; }
  between(low, high) { return low + Math.floor(this.roll() * (high - low + 1)); }
  one(list) { return list[Math.floor(this.roll() * list.length)]; }
  weighted(weights) {
    const entries = Array.isArray(weights) ? weights.map((weight, i) => [i, weight]) : Object.entries(weights);
    let left = this.roll() * entries.reduce((sum, [, weight]) => sum + weight, 0);
    for (const [value, weight] of entries) {
      left -= weight;
      if (left < 0) return value;
    }
    return entries.at(-1)[0];
  }
  some(list, count) {
    const rest = [...list];
    const taken = [];
    while (taken.length < count && rest.length) taken.push(rest.splice(Math.floor(this.roll() * rest.length), 1)[0]);
    return taken;
  }
}

function date(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** One made-up household. Three kinds: too much room, too little room, wrong place. */
function household(dice, desk, id) {
  const card = blankCard(id, desk.key);
  const kind = dice.weighted({ shrink: 27, grow: 43, move: 30 });
  const area = dice.weighted(desk.areas);
  const lift = dice.chance(desk.lifts);
  const stairs = lift ? 0 : Number(dice.weighted(desk.stairs));
  let beds;
  let people;
  let rooms;
  let min;
  let max;
  if (kind === "shrink") {
    rooms = dice.chance(0.8) ? 1 : 2;
    people = rooms === 1 ? dice.between(1, 2) : dice.between(2, 3);
    beds = rooms + dice.between(1, 2);
    min = rooms;
    max = dice.chance(0.15) ? Math.min(beds - 1, rooms + 1) : rooms;
  } else if (kind === "grow") {
    beds = dice.weighted({ 1: 5, 2: 5, 3: 1 }) * 1;
    rooms = beds + 1;
    people = dice.between(rooms + 1, rooms + 2);
    min = rooms;
    max = dice.chance(0.12) ? rooms + 1 : rooms;
  } else {
    beds = dice.weighted({ 1: 4, 2: 5, 3: 2 }) * 1;
    rooms = beds;
    people = beds === 1 ? dice.between(1, 2) : dice.between(beds, beds + 1);
    min = beds;
    max = beds;
  }
  beds = Math.min(4, beds);
  max = Math.min(4, max);
  min = Math.min(4, min);
  card.home = {
    beds,
    stairs,
    lift: lift && stairs === 0,
    area,
    rent: dice.between(...RENT[beds]),
    pets: dice.chance(0.58),
    outdoor: dice.weighted(stairs === 0 && !lift ? { none: 3, balcony: 1, garden: 5 } : { none: 5, balcony: 4, garden: 1 }),
  };
  card.household = { people, rooms: Math.min(4, rooms) };
  const elsewhere = Object.keys(AREAS).filter((one) => one !== area);
  const areas = dice.some(kind === "move" ? elsewhere : Object.keys(AREAS), dice.weighted({ 1: 6, 2: 5, 3: 1 }) * 1);
  const reach = Number(dice.weighted(kind === "shrink" ? [6, 3, 1, 0] : [3, 4, 4, 2]));
  card.wants = {
    bedsMin: min,
    bedsMax: max,
    stairsMax: reach,
    liftOk: reach > 0 || dice.chance(0.75),
    areas,
    rentMax: Math.round((RENT[max][1] + dice.between(-34, 22)) / 5) * 5,
    pets: dice.chance(0.36),
    outdoor: dice.chance(0.3),
  };
  const startMonth = dice.between(1, 5);
  card.from = date(2027, startMonth, dice.one([1, 15]));
  card.to = date(2027, Math.min(12, startMonth + dice.between(2, 6)), 28);
  card.note = dice.chance(0.4) ? dice.one(NOTES) : "";
  const flex = [];
  for (const topic of dice.some(["stairs", "area", "rent", "outdoor", "beds"], dice.weighted({ 0: 3, 1: 4, 2: 3 }) * 1)) {
    const answer = bend(dice, card, topic, elsewhere);
    if (answer) flex.push(answer);
  }
  card.ask = flex.map((one) => one.topic);
  return { card, flex };
}

/** What this household would say if its landlord asked about one topic. */
function bend(dice, card, topic, elsewhere) {
  const { wants } = card;
  const yes = dice.chance(0.55);
  if (topic === "stairs") {
    if (!yes) return { topic, yes, says: wants.liftOk ? "No. The stairs are already at the limit." : "No. This household would not rely on a lift." };
    if (wants.stairsMax === 0 && !wants.liftOk) return { topic, yes, stairsMax: 0, liftOk: true, says: "Yes, if there is a lift to the door." };
    return { topic, yes, stairsMax: wants.stairsMax + 1, says: "Yes, one more flight would be fine." };
  }
  if (topic === "area") {
    const other = elsewhere.filter((area) => !wants.areas.includes(area));
    if (!other.length) return null;
    const area = dice.one(other);
    return yes ? { topic, yes, areas: [area], says: `Yes, ${AREAS[area]} would do as well.` } : { topic, yes, says: "No. It has to be one of the areas on the card." };
  }
  if (topic === "rent") {
    const more = wants.rentMax + dice.one([15, 25, 40]);
    return yes ? { topic, yes, rentMax: more, says: `Yes, up to £${more} a month.` } : { topic, yes, says: `No. £${wants.rentMax} is the most this household can pay.` };
  }
  if (topic === "outdoor") {
    if (!wants.outdoor) return null;
    return yes ? { topic, yes, says: "Yes, if there is a park nearby." } : { topic, yes, says: "No. Somewhere to sit outside is a must." };
  }
  if (wants.bedsMax >= 4) return null;
  return yes ? { topic, yes, bedsMax: wants.bedsMax + 1, says: "Yes, one bedroom more would be fine." } : { topic, yes, says: "No. The number of bedrooms on the card is what they can take." };
}

/** Roll one household. The same id and try always give the same household. */
export function rollHousehold(folder, id, attempt) {
  let seed = SEED * 7919 + attempt * 104_729;
  for (const letter of id) seed = Math.imul(seed ^ letter.charCodeAt(0), 16_777_619);
  return household(new Dice(seed), DESKS[folder], id);
}

/** Make the three structured lists, and roll again whoever spoils the story. */
function makeTown(board, { most = 1500 } = {}) {
  const town = {};
  const tries = new Map();
  for (const [folder, desk] of Object.entries(DESKS)) {
    const homes = [];
    const flex = {};
    const named = new Map(NAMED[folder].map((one) => [one.id, one]));
    for (let n = 1; n <= desk.homes; n += 1) {
      const id = `${desk.prefix}-${String(n).padStart(2, "0")}`;
      const written = named.get(id);
      if (written) {
        const { flex: answers = [], ask = [], ...card } = written;
        homes.push({ ...blankCard(id, desk.key), ...card, ask });
        if (answers.length) flex[id] = answers;
      } else {
        const made = rollHousehold(folder, id, 0);
        homes.push(made.card);
        flex[id] = made.flex;
        tries.set(id, { folder, count: 0 });
      }
    }
    town[folder] = { homes, flex };
  }
  let rolls = 0;
  for (let problem = storyProblem(town, board); problem; problem = storyProblem(town, board)) {
    // Blame the household that has been rolled again the least, so no one is stuck.
    const blamed = (problem.ring?.homes || []).filter((id) => tries.has(id)).sort((x, y) => tries.get(x).count - tries.get(y).count)[0];
    if (!blamed || rolls >= most) throw new Error(`The story cannot be mended after ${rolls} rolls: ${problem.why} ${problem.ring?.id || ""}`);
    const entry = tries.get(blamed);
    entry.count += 1;
    rolls += 1;
    const made = rollHousehold(entry.folder, blamed, entry.count);
    const desk = town[entry.folder];
    desk.homes[desk.homes.findIndex((card) => card.id === blamed)] = made.card;
    desk.flex[blamed] = made.flex;
  }
  for (const desk of Object.values(town)) for (const [id, answers] of Object.entries(desk.flex)) if (!answers.length) delete desk.flex[id];
  return { town, rolls };
}

/** Text of a file with one card or one answer list per line, so a change is easy to read. */
function lines(value) {
  if (Array.isArray(value)) return `[\n${value.map((one) => `  ${JSON.stringify(one)}`).join(",\n")}\n]\n`;
  return `{\n${Object.entries(value).map(([key, one]) => `  ${JSON.stringify(key)}: ${JSON.stringify(one)}`).join(",\n")}\n}\n`;
}

async function main() {
  const check = process.argv.includes("--check");
  const board = JSON.parse(await readFile(path.join(ROOT, "src/desks/canal-quarter/cards.json"), "utf8"));
  const { town, rolls } = makeTown(board);
  let changed = 0;
  for (const [folder, { homes, flex }] of Object.entries(town)) {
    for (const [name, value] of [["homes.json", homes], ["flex.json", flex]]) {
      const file = path.join(ROOT, "src/desks", folder, name);
      const text = lines(value);
      const old = await readFile(file, "utf8").catch(() => "");
      if (old.replace(/\r\n/g, "\n") === text) continue;
      changed += 1;
      if (check) console.error(`Out of date: ${path.relative(ROOT, file)}`);
      else {
        await mkdir(path.dirname(file), { recursive: true });
        await writeFile(file, text);
      }
    }
  }
  if (check && changed) process.exitCode = 1;
  console.log(`Saltmere: ${rolls} households rolled again. ${Object.values(town).reduce((sum, desk) => sum + desk.homes.length, 0)} homes on three lists and ${board.length} handwritten cards. ${changed ? (check ? "Files are out of date." : `Wrote ${changed} files.`) : "Files are up to date."}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
