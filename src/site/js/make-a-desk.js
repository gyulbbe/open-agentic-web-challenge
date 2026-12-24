// The "Make a desk" page. It runs the same desk kit as the build and the command line
// tool, inside the visitor's browser.

import { h, fill } from "../lib/dom.js";
import { cardsFromCsv } from "../lib/csv.js";
import { bedWords } from "../lib/swap-card.js";
import { zip } from "../lib/zip.js";
import { FILLED, makeDesk } from "../kit/make-desk.js";
import { AgentNetwork, parseHocon, validateNetwork } from "../runtime/index.js";

const here = (path) => new URL(`../${path}`, import.meta.url);
const form = document.querySelector("#kit");
const field = (name) => form.elements[name];
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const EXAMPLE = `ref,home_beds,home_area,home_stairs,home_lift,home_rent,home_pets,home_outdoor,people,rooms_needed,want_beds_min,want_beds_max,want_areas,want_stairs_max,want_lift_ok,want_rent_max,want_pets,want_outdoor,move_from,move_to,note
ML-01,3,Mill Lane,0,no,640,yes,garden,1,1,1,2,"Riverside, Station Road",1,yes,560,no,no,2027-02-01,2027-06-30,Ground floor would be best.
ML-02,1,Riverside,2,no,430,no,none,2,1,2,2,any,2,yes,600,no,no,2027-03-01,2027-05-31,
ML-03,2,Station Road,4,yes,515,yes,balcony,4,3,3,3,"Mill Lane, Riverside",1,yes,700,yes,yes,2027-02-15,,The dog comes too.
`;

/** Area names to the short words that the cards use, such as "Station Road": "station_road". */
function areasFrom(text) {
  const names = text.split(",").map((name) => name.trim()).filter(Boolean);
  return Object.fromEntries(names.map((name) => [name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "area", name]));
}

function about() {
  const name = field("name").value.trim();
  const theme = field("theme").value;
  const words = field("ruleWords").value.split("\n").map((line) => line.trim()).filter(Boolean);
  const spare = Number(field("spareRooms").value);
  const perRoom = Number(field("perRoom").value);
  return {
    key: name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^[^a-z]+|_+$/g, "").slice(0, 30),
    name,
    short: name.split(" ").slice(0, 2).join(" "),
    prefix: field("prefix").value.trim().toUpperCase(),
    kind: field("kind").value.trim() || "Landlord",
    tagline: field("tagline").value.trim() || "Homes whose tenants want to swap.",
    about: "Tenants who want to swap put a card on this list. We never print names or addresses.",
    theme,
    layout: theme === "council" ? "table" : "cards",
    areas: areasFrom(field("areas").value),
    rules: { spareRooms: spare, perRoom },
    ruleWords: [`A swap may leave you with ${spare ? count(spare, "spare bedroom") : "no spare bedroom"}${spare ? " at most" : ""}.`, `No more than ${count(perRoom, "person", "people")} to a bedroom.`, ...words],
    replyDays: Number(field("replyDays").value) || null,
    contact: Object.fromEntries(["phone", "email"].map((name) => [name, field(name).value.trim()]).filter(([, value]) => value)),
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
  const { areas, prefix } = about();
  const { cards, problems } = cardsFromCsv(field("csv").value, { areas, desk: about().key });
  const strange = cards.filter((card) => prefix && !card.id.startsWith(`${prefix}-`));
  fill(document.querySelector("#check"),
    h("p", { class: "font-bold" }, `${count(cards.length, "home")} ready.${problems.length ? ` ${count(problems.length, "thing")} to look at:` : ""}`),
    problems.length ? h("ul", { class: "list-disc pl-5 text-warn" }, problems.slice(0, 8).map(({ row, why }) => h("li", {}, `Row ${row}. ${why}`)), problems.length > 8 ? h("li", {}, `and ${problems.length - 8} more`) : null) : null,
    strange.length ? h("p", { class: "text-sm" }, `Agents tell homes apart by their number. Yours should start with ${prefix}-, but ${strange[0].id} does not.`) : null,
    cards.length ? h("p", { class: "text-sm text-soft" }, `The first one: ${cards[0].id}, ${bedWords(cards[0].home.beds)}.`) : null);
  return { cards, problems };
}

/** Everything a desk needs besides its own files: shared code, the runtime, fonts, style. */
async function sharedFiles() {
  const paths = JSON.parse(await text("kit/files.json"));
  return Promise.all(paths.map(async ([from, to]) => [to, new Uint8Array(await (await fetch(here(from))).arrayBuffer())]));
}

async function make(event) {
  event.preventDefault();
  const made = document.querySelector("#made");
  const { cards } = check();
  if (!cards.length) { fill(made, h("p", { class: "text-warn" }, "The desk needs at least one home.")); return; }
  fill(made, h("p", {}, "Packing…"));
  try {
    const template = Object.fromEntries(await Promise.all(FILLED.map(async (name) => [name, await text(`kit/template/${name}`)])));
    const callers = field("ringCallers").value.split(/[\s,]+/).filter(Boolean).map((url) => new URL(url).origin);
    const details = about();
    const { files, problems } = makeDesk({ about: details, homes: cards, ringCallers: callers, template, bridgePage: await text("kit/bridge.html"), runtime: { AgentNetwork, parseHocon, validateNetwork } });
    if (problems.length) { fill(made, h("ul", { class: "list-disc pl-5 text-warn" }, problems.slice(0, 8).map((why) => h("li", {}, why)))); return; }
    const all = new Map([...files, ...await sharedFiles()].map(([name, content]) => [`${details.key}/${name}`, content]));
    const blob = await zip(all);
    const url = URL.createObjectURL(blob);
    const link = h("a", { class: "button", href: url, download: `${details.key}-swap-desk.zip` }, "Download the ZIP file");
    fill(made, h("p", { class: "font-bold" }, `${details.name} has a desk: ${count(cards.length, "home")}, ${all.size} files, ${Math.round(blob.size / 1024)} KB.`), h("p", { class: "my-3" }, link),
      h("p", { class: "text-sm text-soft" }, `Its agent is called ${details.key}_desk. Other sites reach it at your address followed by /${details.key}.`));
    link.focus();
  } catch (error) {
    fill(made, h("p", { class: "text-warn" }, `That did not work: ${error.message}`));
  }
}

field("csv").value = EXAMPLE;
field("ringCallers").value = new URL("..", import.meta.url).origin;
form.addEventListener("submit", make);
form.addEventListener("input", check);
document.querySelector("#example").addEventListener("click", () => { field("csv").value = EXAMPLE; check(); });
document.querySelector("#file").addEventListener("change", async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  field("csv").value = await file.text();
  event.target.value = "";
  check();
});
check();
