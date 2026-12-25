// The "Make a desk" page. It runs the same desk kit as the build and the command line
// tool, inside the visitor's browser.

import { h, fill } from "../lib/dom.js";
import { countSwaps, joinLists } from "../lib/count-swaps.js";
import { cardsFromCsv } from "../lib/csv.js";
import { count } from "../lib/numbers.js";
import { bedWords } from "../lib/swap-card.js";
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

function about() {
  const name = value("name");
  const theme = value("theme");
  const spare = Number(value("spareRooms"));
  const perRoom = Number(value("perRoom"));
  return {
    key: slugOf(name).replace(/^[^a-z]+/, "").slice(0, 30),
    name,
    short: name.split(" ").slice(0, 2).join(" "),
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
    updated: new Date().toISOString().slice(0, 10),
  };
}

const text = async (path) => {
  const response = await fetch(here(path));
  if (!response.ok) throw new Error(`${path} answered ${response.status}.`);
  return response.text();
};

/** Read the sheet and show what the kit makes of it. */
function check() {
  const { key, areas, prefix } = about();
  const { cards, flex, problems } = cardsFromCsv(value("csv"), { areas, desk: key });
  const strange = cards.filter((card) => prefix && !card.id.startsWith(`${prefix}-`));
  const answers = Object.keys(flex).length;
  fill(document.querySelector("#check"),
    h("p", { class: "font-bold" }, `${count(cards.length, "home")} ready.${problems.length ? ` ${count(problems.length, "thing")} to look at:` : ""}`),
    problems.length ? h("ul", { class: "list-disc pl-5 text-warn" }, problems.slice(0, 8).map(({ row, why }) => h("li", {}, `Row ${row}. ${why}`)), problems.length > 8 ? h("li", {}, `and ${problems.length - 8} more`) : null) : null,
    strange.length ? h("p", { class: "text-sm" }, `Agents tell homes apart by their number. Yours should start with ${prefix}-, but ${strange[0].id} does not.`) : null,
    cards.length ? h("p", { class: "text-sm text-soft" }, `The first one: ${cards[0].id}, ${bedWords(cards[0].home.beds)}.${answers ? ` ${count(answers, "household says", "households say")} what they would also take.` : ""}`) : null);
  return { cards, flex };
}

/** Everything a desk needs besides its own files: shared code, the runtime, fonts, style. */
async function sharedFiles() {
  const paths = JSON.parse(await text("kit/files.json"));
  return Promise.all(paths.map(async ([from, to]) => [to, new Uint8Array(await (await fetch(here(from))).arrayBuffer())]));
}

/** Longer lists than this keep the page busy for more than about two seconds. */
const COUNTED = 600;

/** How many of these households could find a swap in their own list, and how many with the made-up town's lists. */
async function whoCouldSwap({ key, areas, rules, madeUp }, homes) {
  if (homes.length > COUNTED) return null;
  const mine = { key, areas, rules, homes };
  const some = (n) => (n === 0 ? "nobody" : n === homes.length ? "every household" : `${n} of ${count(homes.length, "household")}`);
  const { upTo: { 2: pairs, 5: rings } } = countSwaps(joinLists([mine]));
  const alone = `Inside this list alone, ${rings ? `${some(pairs)} could swap with one other home, and ${some(rings)} in a ring of up to five` : "nobody could find a swap"}.`;
  const why = h("span", { class: "block text-sm text-soft" }, "Each household is counted as if no other ring were under way.");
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
  const { cards, flex } = check();
  const stop = (problems) => fill(made, h("ul", { class: "list-disc pl-5 text-warn" }, problems.slice(0, 8).map((why) => h("li", {}, why))));
  if (!cards.length) { stop(["The desk needs at least one home."]); return; }
  fill(made, h("p", {}, "Packing…"));
  try {
    const template = Object.fromEntries(await Promise.all(FILLED.map(async (name) => [name, await text(`kit/template/${name}`)])));
    const ringCallers = value("ringCallers").split(/[\s,]+/).filter(Boolean).map((url) => new URL(url).origin);
    const details = about();
    const { files, problems } = makeDesk({ about: details, homes: cards, flex, ringCallers, template, bridgePage: await text("kit/bridge.html"), runtime: { AgentNetwork, parseHocon, validateNetwork } });
    if (problems.length) { stop(problems); return; }
    const all = new Map([...files, ...await sharedFiles()]);
    const blob = await zip(new Map([...all].map(([name, content]) => [`${details.key}/${name}`, content])));
    const [size, counted, now] = [`${all.size} files, ${Math.round(blob.size / 1024)} KB`, await whoCouldSwap(details, cards), await tryIt(details, all)];
    fill(made, h("div", { class: "space-y-3" }, h("p", { class: "font-display text-2xl", tabindex: "-1", id: "ready" }, `${details.name} has a desk.`), counted,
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
  field("csv").value = await file.text();
  field("madeUp").checked = false;
  event.target.value = "";
  check();
});
check();
