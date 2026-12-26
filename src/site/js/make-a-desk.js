// The "Make a desk" page. It runs the same desk kit as the build and the command line
// tool, inside the visitor's browser.

import { h, fill } from "../lib/dom.js";
import { countSwaps, gapWords, joinLists, lengthWords } from "../lib/count-swaps.js";
import { ALSO, cardsFromCsv, leftWords, sheetSays, sheetText } from "../lib/csv.js";
import { today } from "../lib/dates.js";
import { get } from "../lib/get.js";
import { count } from "../lib/numbers.js";
import { FIELDS, homeLine, LONGEST_LIST, wantsLine } from "../lib/swap-card.js";
import { TOWN_AREAS, TOWN_RULES } from "../lib/town-story.js";
import { zip } from "../lib/zip.js";
import { ABOUT, SHEET } from "../kit/example.js";
import { FILLED, makeDesk } from "../kit/make-desk.js";
import { AgentNetwork, parseHocon, validateNetwork } from "../runtime/index.js";
import { canTry, tryDesk } from "./try-desk.js";

const SITE = new URL("../", import.meta.url);
const here = (path) => new URL(path, SITE);
const form = document.querySelector("#kit");
const made = document.querySelector("#made");
const field = (name) => form.elements[name];
const value = (name) => field(name).value.trim();
const lines = (name) => value(name).split("\n").map((line) => line.trim()).filter(Boolean);

/** Area names to the short words that the cards use, such as "Station Road": "station_road". */
const slugOf = (name) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
const areasFrom = (text) => Object.fromEntries(text.split(",").map((name) => name.trim()).filter(Boolean).map((name) => [slugOf(name) || "area", name]));

/** Put the example into the form. The page words the first two house rules itself, from the numbers. */
function showExample() {
  const { rules, areas, ruleWords, ...rest } = ABOUT;
  for (const [name, text] of Object.entries({ ...rest, ...rules, areas: Object.values(areas).join(", "), ruleWords: ruleWords.slice(2).join("\n"), csv: SHEET })) if (field(name)) field(name).value = text;
  field("madeUp").checked = true;
}

/** Put somebody's own sheet into the form. What the example says about its landlord goes, and the sheet's areas and letters come. */
function useSheet(csv) {
  const { areas, prefix } = sheetSays(csv);
  const example = { name: ABOUT.name, prefix: ABOUT.prefix, kind: ABOUT.kind, place: ABOUT.place, tagline: ABOUT.tagline, areas: Object.values(ABOUT.areas).join(", ") };
  const own = { prefix, areas: areas.join(", ") };
  for (const [name, text] of Object.entries(example)) if (value(name) === text) field(name).value = own[name] ?? "";
  field("csv").value = csv;
  field("madeUp").checked = false;
}

/** The first two words of a name, unless they break off in the middle: "Quay & Co. Homes" stays whole. */
const shortOf = (name) => { const two = name.split(" ").slice(0, 2).join(" "); return /(?:^|\W)(?:and|of|the|for|in|at|und|et|y|&|\+|-)$/i.test(two) ? name : two; };

function about() {
  const name = value("name");
  const slug = slugOf(name).replace(/^[^a-z]+/, "").slice(0, 30);
  const theme = value("theme");
  const spare = Number(value("spareRooms"));
  const perRoom = Number(value("perRoom"));
  return {
    // A name in another alphabet leaves no such letters.
    key: slug.length > 1 ? slug : `desk_${value("prefix").toLowerCase()}`,
    name,
    short: shortOf(name),
    prefix: value("prefix").toUpperCase(),
    kind: value("kind") || "Landlord",
    ...(value("place") ? { place: value("place") } : {}),
    tagline: value("tagline") || "Homes whose tenants want to swap.",
    about: ABOUT.about,
    theme,
    layout: theme === "council" ? "table" : "cards",
    areas: areasFrom(value("areas")),
    rules: { spareRooms: spare, perRoom },
    ruleWords: [`A swap may leave you with ${spare ? `${count(spare, "spare bedroom")} at most` : "no spare bedroom"}.`, `No more than ${count(perRoom, "person", "people")} to a bedroom.`, ...lines("ruleWords")],
    replyDays: Number(value("replyDays")) || null,
    contact: Object.fromEntries(["phone", "email"].map((way) => [way, value(way)]).filter(([, text]) => text)),
    madeUp: field("madeUp").checked,
    finder: SITE.href,
    updated: today(),
  };
}

const text = async (path) => (await get(here(path))).text();

/** The rows of the sheet that need a look: the first few, and the rest behind a click. */
function rowsToMend(problems) {
  const rows = (some) => h("ul", { class: "list-disc pl-5 text-warn" }, some.map(({ row, why }) => h("li", {}, `Row ${row}. ${why}`)));
  return [rows(problems.slice(0, 6)), problems.length > 6 ? h("details", {}, h("summary", { class: "cursor-pointer text-warn" }, `${problems.length - 6} more`), h("div", { class: "mt-1 max-h-72 overflow-y-auto" }, rows(problems.slice(6)))) : null];
}

/** Read the sheet and show what the kit makes of it. */
function check() {
  const { key, areas, prefix } = about();
  const { cards, flex, problems, left, notes, rows } = cardsFromCsv(value("csv"), { areas, desk: key, prefix });
  const answers = Object.keys(flex).length;
  const [first] = cards;
  const out = rows - cards.length;
  fill(document.querySelector("#check"), h("div", { class: "space-y-2" },
    h("p", { class: "font-bold" }, out ? `${cards.length.toLocaleString("en-GB")} of ${count(rows, "home")} ready. ${count(out, "home stays", "homes stay")} out until the sheet is mended:` : `${count(cards.length, "home")} ready.${problems.length ? ` ${count(problems.length, "thing")} to look at:` : ""}`),
    problems.length ? rowsToMend(problems) : null,
    [...notes, gapWords(cards), lengthWords(cards)].filter(Boolean).map((words) => h("p", {}, words)),
    left.length ? h("p", { class: "text-sm" }, leftWords(left)) : null,
    first ? h("p", { class: "text-sm text-soft" }, `The first one, as the desk will show it: ${first.id}, ${homeLine(first, areas)}. Wants ${wantsLine(first, areas)}.${answers ? ` ${count(answers, "household says", "households say")} what they would also take.` : ""}`) : null));
  return { cards, flex, out };
}

/** Everything a desk needs besides its own files: shared code, the runtime, fonts, style. */
async function sharedFiles() {
  const paths = JSON.parse(await text("kit/files.json"));
  return Promise.all(paths.map(async ([from, to]) => [to, new Uint8Array(await (await get(here(from))).arrayBuffer())]));
}

/** How many of these households could find a swap in their own list, and how many with the made-up town's lists. */
async function whoCouldSwap({ key, areas, rules, madeUp }, homes) {
  // Of a longer list, no page would look through all homes either.
  if (homes.length > LONGEST_LIST) return null;
  const mine = { key, areas, rules, homes };
  const some = (n) => (n === 0 ? "nobody" : n === homes.length ? "every household" : `${n.toLocaleString("en-GB")} of ${count(homes.length, "household")}`);
  const { upTo: { 2: pairs, 5: rings } } = countSwaps(joinLists([mine]));
  const alone = `Inside this list alone, ${rings ? `${some(pairs)} could swap with one other home, and ${some(rings)} in a ring of up to five` : "nobody could find a swap"}.`;
  const why = h("span", { class: "block text-sm text-soft" }, `${gapWords(homes)} Each household is counted as if no other ring were under way.`.trim());
  if (!madeUp) return h("p", {}, `${alone} Lists that join can only add to that.`, why);
  const town = JSON.parse(await text("data/town.json"));
  const others = Object.keys(TOWN_RULES).map((desk) => ({ key: desk, areas: TOWN_AREAS, rules: TOWN_RULES[desk], homes: town.filter((card) => card.desk === desk) }));
  return h("p", {}, `${alone} Together with the four desks of Saltmere, ${some(countSwaps(joinLists([mine, ...others]), key).upTo[5])} could.`, why);
}

/** Ways to use the desk at once, in this browser, before it is on any web host. */
async function tryIt(details, files) {
  const address = canTry() && await tryDesk(details.prefix, files).catch(() => "");
  if (!address) return null;
  const finder = here(`./?desk=${encodeURIComponent(address)}`).href;
  return [
    h("div", { class: "flex flex-wrap gap-3" }, h("a", { class: "button", href: finder }, "Put its door on the ring road"), h("a", { class: "button-quiet", href: address, target: "_blank", rel: "noopener" }, "Open the desk")),
    h("p", { class: "text-sm" }, "You can try it now. For the moment the desk lives in this browser, and nobody else can open it."),
  ];
}

async function make(event) {
  event.preventDefault();
  const { cards, flex, out } = check();
  const stop = (problems) => fill(made, h("ul", { class: "list-disc pl-5 text-warn" }, problems.slice(0, 8).map((why) => h("li", {}, why))));
  if (!cards.length) { stop(["The desk needs at least one home."]); return; }
  const callers = value("ringCallers").split(/[\s,]+/).filter(Boolean);
  const wrong = callers.filter((address) => !/^https?:/i.test(address) || !URL.canParse(address));
  if (wrong.length) { stop([`${wrong.map((address) => `“${address}”`).join(" and ")}: write the address of a site with https:// in front.`]); field("ringCallers").focus(); return; }
  fill(made, h("p", {}, "Packing…"));
  try {
    const template = Object.fromEntries(await Promise.all(FILLED.map(async (name) => [name, await text(`kit/template/${name}`)])));
    const ringCallers = callers.map((address) => new URL(address).origin);
    const details = about();
    const { files, problems } = makeDesk({ about: details, homes: cards, flex, ringCallers, template, bridgePage: await text("kit/bridge.html"), runtime: { AgentNetwork, parseHocon, validateNetwork } });
    if (problems.length) { stop(problems); return; }
    const all = new Map([...files, ...await sharedFiles()]);
    const blob = await zip(new Map([...all].map(([name, content]) => [`${details.key}/${name}`, content])));
    const [size, counted, now] = [`${all.size} files, ${Math.round(blob.size / 1024)} KB`, await whoCouldSwap(details, cards), await tryIt(details, all)];
    fill(made, h("div", { class: "space-y-3" }, h("p", { class: "font-display text-2xl", tabindex: "-1", id: "ready" }, `${details.name} has a desk.`),
      out ? h("p", { class: "text-warn" }, `It has ${count(cards.length, "home")}. The ${out === 1 ? "one" : `${out.toLocaleString("en-GB")}`} above ${out === 1 ? "is" : "are"} not on it yet.`) : null, counted,
      now ?? h("p", {}, "In this window it cannot run before it is on a web host. That is usual in private windows."),
      h("p", {}, h("a", { class: now ? "link" : "button", href: URL.createObjectURL(blob), download: `${details.key}-swap-desk.zip` }, "Download it as a ZIP file"), ` (${size}). Put the folder on any web host, and every site's agents can ask it.`)));
    made.querySelector("#ready").focus();
  } catch (error) {
    stop([`That did not work: ${error.message}`]);
  }
}

showExample();
field("ringCallers").value = SITE.origin;
form.addEventListener("submit", make);
form.addEventListener("input", check);
document.querySelector("#example").addEventListener("click", () => { showExample(); check(); });
document.querySelector("#file").addEventListener("change", async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  useSheet(sheetText(new Uint8Array(await file.arrayBuffer())));
  event.target.value = "";
  check();
  const empty = ["name", "prefix", "areas"].find((name) => !value(name));
  if (empty) field(empty).focus();
});
fill(document.querySelector("#columns"), Object.entries(ALSO).map(([name, words]) => h("tr", {}, h("th", { scope: "row", class: "py-1 pr-4 text-left align-top font-normal" }, name === "ref" ? "Number of the home" : name === "note" ? "The household's own words" : `${name.startsWith("want_") ? "Next: " : ""}${FIELDS[name].label}`), h("td", { class: "py-1 font-mono text-sm wrap-anywhere" }, [name, ...words.split(" ")].join(", ").replaceAll("_", " ")))));
check();
for (const control of form.querySelectorAll("[disabled]")) control.disabled = false;
