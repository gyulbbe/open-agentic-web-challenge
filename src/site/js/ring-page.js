// A ring that travels as a link. Everything about it is in the part of the address after
// the "#", which browsers do not send to any server. Each household opens the link, signs
// its own move in its own browser, and passes the new link on.

import { dayWords, spanWords, toDate } from "../lib/dates.js";
import { h, fill } from "../lib/dom.js";
import { doorPicture } from "../lib/door.js";
import { canonical, checkPapers, makeSigner, moveTerms, packLink, ringCode, signedWords, signYes, unpackLink } from "../lib/ring-terms.js";
import { homeWords, NO_NUMBER } from "../lib/swap-card.js";
import { RingTable } from "./ring-table.js";

const HOME = /^[A-Z]{1,4}-\d{1,5}$/;

const page = document.querySelector("#page");

/** Somebody may find a ring before they know the number that their landlord gives their home. */
const called = (id, unknown = "the home without a number") => (id === NO_NUMBER ? unknown : id);
const label = (id, unknown) => h("strong", { class: id === NO_NUMBER ? "" : "font-mono" }, called(id, unknown));

/** Take only what has the right shape. A link can come from anybody. */
function readRing(data) {
  const { ring, yeses, homes, areas, landlords } = data || {};
  if (!Array.isArray(ring?.homes) || !Array.isArray(ring.moves) || !Array.isArray(homes) || ring.homes.length < 2 || ring.homes.length > 12) return null;
  // The picture follows the homes and the signatures follow the moves. Both have to tell the same story.
  if (ring.moves.length !== ring.homes.length || !ring.homes.every((id, i) => HOME.test(id) && ring.moves[i]?.from === id && ring.moves[i].to === ring.homes[(i + 1) % ring.homes.length])) return null;
  const day = (date) => (date && toDate(date) === date ? date : null);
  const window = { from: day(ring.window?.from), to: day(ring.window?.to) };
  const number = (value, most) => (Number.isInteger(value) && value >= 0 && value <= most ? value : null);
  const cards = new Map(ring.homes.map((id) => {
    const { desk = "", home = {} } = homes.find((one) => one?.id === id) || {};
    return [id, { id, desk: String(desk), home: { beds: number(home.beds, 9), stairs: number(home.stairs, 40), lift: home.lift === true, area: typeof home.area === "string" ? home.area.slice(0, 40) : "", rent: number(home.rent, 9999), pets: typeof home.pets === "boolean" ? home.pets : null, outdoor: ["balcony", "garden"].includes(home.outdoor) ? home.outdoor : "none" } }];
  }));
  // Without the names that every object has, so an area called "constructor" is an area like any other.
  const names = (value) => Object.assign(Object.create(null), Object.fromEntries(Object.entries(value && typeof value === "object" ? value : {}).slice(0, 20).map(([key, name]) => [key, String(name).slice(0, 60)])));
  return { ring: { homes: ring.homes, moves: ring.moves.map(({ from, to }) => ({ from, to })), window }, yeses: Array.isArray(yeses) ? yeses.filter((one) => HOME.test(one?.home)).slice(0, 12) : [], cards, areas: names(areas), landlords: names(landlords) };
}

class RingPage {
  constructor(data, raw) {
    Object.assign(this, data);
    this.raw = raw;
    this.mine = "";
  }

  async show() {
    const { ring, yeses, cards, areas } = this;
    const code = await ringCode(ring);
    const checked = await checkPapers({ ring, yeses });
    const answers = new Map(ring.homes.map((id) => [id, { state: checked.signed.includes(id) ? "yes" : "waiting", name: "" }]));
    const picture = h("div", { class: "panel px-2 pt-3 lg:sticky lg:top-6" });
    new RingTable(picture, { areas }).showRing(ring, { cardOf: (id) => cards.get(id), mine: this.mine || ring.homes[0], names: { ...(this.mine ? {} : { [ring.homes[0]]: ring.homes[0] }), [NO_NUMBER]: this.mine === NO_NUMBER ? "Your home" : "No number" }, code, papers: { answers }, turning: checked.closed && this.justClosed });
    this.justClosed = false;
    fill(page, h("div", { class: "grid items-start gap-8 lg:grid-cols-2" }, picture, h("div", { class: "space-y-6" }, checked.problems.length ? RingPage.broken(checked.problems) : checked.closed ? this.finished(code) : this.asks(code, checked), this.list(checked), checked.problems.length || !checked.signed.length ? null : this.proof(checked.signed))));
  }

  static broken(problems) {
    return h("div", { class: "border-l-4 border-warn bg-sunk p-4" }, h("h1", { class: "font-display text-3xl" }, "Do not sign this ring"), h("p", { class: "mt-2" }, problems[0]), h("p", { class: "mt-2" }, "Ask whoever sent you the link for a new one."));
  }

  /** The question to one household: is this your home, and do you want that one? */
  asks(code, { missing, signed }) {
    const { ring, cards, areas } = this;
    const at = ring.moves.findIndex((move) => move.from === this.mine);
    const terms = at >= 0 ? moveTerms(ring, at) : null;
    const pick = h("div", { class: "flex flex-wrap gap-2" }, missing.map((id) => h("button", { type: "button", class: `chip font-mono ${this.mine === id ? "border-ink bg-ink text-panel" : ""}`, "aria-pressed": String(this.mine === id), onclick: () => { this.mine = id; this.show(); } }, called(id, "My home has no number yet"))));
    return h("div", { class: "space-y-5" },
      h("h1", { class: "font-display text-4xl leading-tight text-balance" }, `${ring.homes.length} homes, one ring. ${signed.length ? `${signed.length} said yes, ${missing.length} to go.` : "Nobody has signed yet."}`),
      h("p", { class: "text-lg" }, "Every household moves once, into the next one's home. It only happens if all of them say yes and every landlord agrees in writing."),
      h("div", { class: "space-y-2" }, h("h2", { class: "font-bold" }, "Which of these is your home?"), pick),
      terms ? h("div", { class: "panel space-y-3 p-5" },
        h("div", { class: "flex items-center gap-4" }, doorPicture(cards.get(terms.get), { areas, size: "w-20" }), h("div", {}, h("p", {}, "You would leave ", label(terms.leave, "your home"), " and get"), h("p", { class: "font-display text-2xl" }, called(terms.get)), h("p", {}, homeWords(cards.get(terms.get), areas)))),
        h("p", {}, `You would move ${spanWords(terms)}.`),
        h("p", { class: "text-sm text-soft" }, "See the home first. Your yes is signed in this browser, covers this one move and these dates, and carries no name. It says nothing about what the homes are like, and it is not a contract."),
        h("button", { type: "button", class: "button", onclick: () => this.sign(at) }, `Yes, I would swap ${called(terms.leave, "my home")} for ${called(terms.get)}`)) : null,
      h("p", { class: "text-sm text-soft" }, `Not sure this is real? Ring ${code} has the same code for everybody in it. Read it out to each other on the phone. Nobody in a real ring asks you for money or for papers.`));
  }

  async sign(at) {
    const yes = await signYes(await makeSigner(), moveTerms(this.ring, at));
    this.yeses = [...this.yeses.filter((one) => one?.home !== yes.home), yes];
    history.replaceState(null, "", `#${await packLink({ ...this.raw, yeses: this.yeses })}`);
    this.justClosed = true;
    await this.show();
    page.querySelector("[data-first]")?.focus();
  }

  finished(code) {
    const save = h("a", { class: "button", href: URL.createObjectURL(new Blob([`${JSON.stringify({ ...this.raw, yeses: this.yeses }, null, 2)}\n`], { type: "application/json" })), download: `ring-${code}.json` }, "Save the papers");
    return h("div", { class: "space-y-4" }, h("h1", { "data-first": true, tabindex: "-1", class: "font-display text-4xl leading-tight" }, "Everybody has said yes."),
      h("p", { class: "text-lg" }, `Ring ${code} has a yes for all ${this.ring.homes.length} homes. Every signature was checked just now, in your browser, and no two came from the same key.`),
      h("p", {}, "A signature shows that a browser agreed to one move and its dates. It does not show who held that browser, and it does not vouch for what the homes are like. So ring the others before you go on, read out the code to each other, and see your next home."),
      h("p", {}, "Each of you now takes it to your own landlord and asks for permission in writing. Nobody packs a box before every landlord has agreed."),
      h("div", { class: "flex flex-wrap gap-3 print:hidden" }, this.copyButton(), save, h("button", { type: "button", class: "button-quiet", onclick: () => window.print() }, "Print")));
  }

  /** The exact words under each signature, and two ways to cheat, so that anybody can see the check at work. */
  proof(signed) {
    const { ring, yeses } = this;
    const result = h("p", { role: "status", class: "font-bold empty:hidden" });
    const cheat = (label, said, change) => h("button", { type: "button", class: "button-quiet", onclick: async () => {
      const copy = structuredClone(ring);
      change(copy);
      const { signed: fit, problems } = await checkPapers({ ring: copy, yeses });
      const still = fit.length ? `Only ${fit.length} of the ${signed.length} signatures still ${fit.length === 1 ? "fits" : "fit"}.` : "Not one signature fits any more.";
      fill(result, [said(copy), still, ...problems.slice(0, 1), "No landlord's desk takes such papers."].join(" "));
    } }, label);
    // In a ring of four this makes two rings of two. In a shorter one somebody gets their own home.
    const other = ring.homes.length > 3 ? 2 : 1;
    return h("details", { class: "panel p-4 print:hidden" }, h("summary", { class: "cursor-pointer font-bold" }, "Check the signatures yourself"), h("div", { class: "mt-3 space-y-4" },
      h("p", {}, "These are the exact words that each household signed, with the beginning of its public key. The method is ECDSA with the curve P-256 and SHA-256. The papers hold every key and signature in full, so any program can check them again."),
      h("ul", { class: "space-y-2" }, ring.moves.map(({ from }, i) => {
        const yes = signed.includes(from) && yeses.find(({ home }) => home === from);
        return yes ? h("li", {}, label(from, "The home without a number"), h("code", { class: "mt-1 block bg-sunk p-2 font-mono text-xs break-all" }, canonical(signedWords(moveTerms(ring, i), yes.at))), h("span", { class: "text-sm" }, "Key ", h("code", { class: "font-mono" }, `${yes.key.slice(0, 12)}…`), h("strong", { class: "ml-3 text-good" }, "✓ The signature fits"))) : null;
      })),
      h("p", {}, "Try to cheat. Each button changes one thing in a copy and checks the copy again."),
      h("div", { class: "flex flex-wrap gap-3" },
        cheat("Move the last day", (copy) => `In the copy the last day is ${dayWords(copy.window.to)}.`, ({ window }) => { window.to = new Date(Date.parse(window.to ?? window.from ?? "2027-01-01") + 30 * 86_400_000).toISOString().slice(0, 10); }),
        cheat("Exchange two homes", (copy) => `In the copy ${called(copy.moves[0].from)} gets ${called(copy.moves[0].to)}, and ${called(copy.moves[other].from)} gets ${called(copy.moves[other].to)}.`, ({ moves }) => { [moves[0].to, moves[other].to] = [moves[other].to, moves[0].to]; })),
      result));
  }

  copyButton(text = "Copy the link for the others") {
    const button = h("button", { type: "button", class: "button-quiet", onclick: async () => {
      button.textContent = await navigator.clipboard.writeText(location.href).then(() => "Link copied", () => "Not copied. Copy the address of this page");
    } }, text);
    return button;
  }

  /** The whole ring as a list, so everybody can see what they are part of. */
  list({ signed }) {
    const { ring, cards, areas, landlords } = this;
    const own = this.yeses.some((yes) => yes?.home === this.mine) && signed.length < ring.homes.length;
    return h("div", { class: "space-y-4" },
      own ? h("div", { class: "border-l-4 border-good bg-sunk p-4" }, h("p", { "data-first": true, tabindex: "-1", class: "font-bold" }, "Your yes is in the link now."), h("p", { class: "mt-1 mb-3" }, "Send the new link to the next household. The old link does not have your yes."), this.copyButton("Copy the new link")) : null,
      h("ol", { class: "divide-y divide-line border-y border-line" }, ring.moves.map(({ from, to }) => h("li", { class: "flex items-center gap-3 py-2" }, doorPicture(cards.get(to), { areas, size: "w-10" }),
        h("span", {}, label(from, "The home without a number"), " gets ", label(to), h("span", { class: "block text-sm text-soft" }, `${homeWords(cards.get(to), areas)}${landlords[cards.get(to).desk] ? `. ${landlords[cards.get(to).desk]}` : ""}`)),
        h("span", { class: `ml-auto font-bold ${signed.includes(from) ? "text-good" : "text-soft"}` }, signed.includes(from) ? "Signed" : "Waiting")))));
  }
}

async function open() {
  const raw = await unpackLink(location.hash.slice(1));
  const data = readRing(raw);
  if (data) { await new RingPage(data, raw).show(); return; }
  fill(page, h("div", { class: "max-w-2xl space-y-4" }, h("h1", { class: "font-display text-4xl" }, location.hash ? "This link is damaged" : "No ring here yet"),
    h("p", { class: "text-lg" }, location.hash ? "Some of it went missing on the way, perhaps because a message cut it short. Ask for it again." : "Rings travel as links. Find one first, then send it round."), h("a", { class: "button", href: "./" }, "Find my ring")));
}

window.addEventListener("hashchange", open);
await open();
