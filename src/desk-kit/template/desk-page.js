// The desk's own page: its homes, its rules and its assistant.

import { Desk } from "./desk-data.js";
import { dayWords, spanWords } from "./lib/dates.js";
import { h, fill } from "./lib/dom.js";
import { doorPicture } from "./lib/door.js";
import { unpackLink } from "./lib/ring-terms.js";
import { accessWords, bedWords, wantsLine } from "./lib/swap-card.js";
import { ChatPanel } from "./lib/assistant/chat-panel.js";
import { Dialogs } from "./lib/assistant/dialogs.js";
import { EngineRoom } from "./lib/assistant/engine-room.js";
import { SettingsDialog } from "./lib/assistant/settings-dialog.js";
import { deskLine, deskRole } from "./lib/assistant/desk-role.js";

const day = (date) => dayWords(date, { month: "short" });
/** "2 bed", as on a card in a shop window. */
const bigWords = (min, max = min) => (min === null && max === null ? "?" : bedWords(min, max).replace(/bedrooms?/, "bed"));

class DeskPage {
  constructor(desk) {
    this.desk = desk;
    this.about = desk.about;
    this.only = null;
    this.list = h("div", { id: "homes", tabindex: "-1" });
    this.count = h("p", { role: "status", class: "font-bold" });
    this.beds = h("select", { class: "field" }, h("option", { value: "" }, "Any number"), desk.homes.some(({ home }) => home.beds === 0) ? h("option", { value: 0 }, "Studio") : null, [1, 2, 3, 4].map((n) => h("option", { value: n }, bedWords(n))));
    this.area = h("select", { class: "field" }, h("option", { value: "" }, "All areas"), Object.entries(this.about.areas).map(([slug, label]) => h("option", { value: slug }, label)));
    this.flat = h("input", { type: "checkbox", class: "size-5 accent-accent" });
    for (const control of [this.beds, this.area, this.flat]) control.addEventListener("change", () => { this.only = null; this.showHomes(); });
    document.addEventListener("desk:found", (event) => { this.only = new Set(event.detail); this.showHomes(); });
  }

  start() {
    this.ring = h("div", { class: "empty:hidden lg:col-span-2", role: "status" });
    fill(document.querySelector("#page"), this.header(), h("main", { class: "mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_23rem]" }, this.ring,
      h("section", { "aria-labelledby": "homes-title", class: "space-y-4" }, this.filters(), this.count, this.list),
      h("div", { class: "space-y-8" }, this.assistant(), this.rules(), this.forMachines())), this.footer());
    this.showHomes();
    this.showRing();
    addEventListener("hashchange", () => this.showRing());
  }

  /** A signed ring that a tenant has sent as a link (see bridge/delivery.js). Every signature is checked again, here. */
  async showRing() {
    const packed = /^#ring=(.+)/.exec(location.hash)?.[1];
    if (!packed) return;
    const papers = await unpackLink(packed);
    const check = papers ? await this.desk.checkRing(papers).catch(() => null) : null;
    const box = (good, title, ...body) => fill(this.ring, h("section", { class: `space-y-3 border-l-8 bg-panel p-5 ${good ? "border-good" : "border-warn"}` }, h("h2", { class: "font-display text-3xl" }, title), body));
    if (!check?.ok) { box(false, "Do not rely on this ring", h("p", {}, check?.reason ?? "The link is damaged. Ask the tenant for it again.")); return; }
    const { ring } = papers;
    box(true, `Ring ${check.code}`,
      h("p", {}, `All ${check.signed} signatures are good. Each covers one household's own move, ${spanWords(ring.window)}, and no two came from the same key.`),
      h("ol", { class: "divide-y divide-line border-y border-line" }, ring.moves.map(({ from, to }) => h("li", { class: "flex items-baseline gap-3 py-2" }, h("span", {}, h("strong", { class: "font-mono" }, from), " moves to ", h("strong", { class: "font-mono" }, to)), this.desk.home(from) ? h("strong", { class: "tag ml-auto" }, "our tenant") : null))),
      h("p", {}, "A signature shows that a browser agreed, not who held it. Ask your own tenant, and the landlords of the other homes, before you agree in writing."));
  }

  header() {
    const { name, kind, tagline, about, madeUp, layout } = this.about;
    const strip = madeUp ? h("p", { class: "bg-ink px-4 py-1.5 text-center text-sm text-panel" }, `This ${layout === "board" ? "noticeboard" : "landlord"}, its homes and its tenants are made up for a demo. The software is real.`) : null;
    const title = h("h1", { class: "font-display text-4xl leading-none text-balance sm:text-5xl" }, name);
    if (layout === "table") {
      return h("header", {}, strip, h("div", { class: "bg-accent text-on-accent" }, h("div", { class: "mx-auto max-w-7xl px-4 py-7" }, h("p", { class: "mb-2 font-bold" }, kind), title, h("p", { class: "mt-3 max-w-2xl text-lg" }, tagline))), h("p", { class: "mx-auto max-w-7xl px-4 pt-6" }, about));
    }
    if (layout === "board") {
      return h("header", {}, strip, h("div", { class: "mx-auto max-w-7xl px-4 pt-8" }, h("div", { class: "relative max-w-3xl -rotate-1 border border-line bg-panel p-6 shadow-lg" }, DeskPage.pin(), h("p", { class: "font-bold" }, kind), title, h("p", { class: "mt-3 text-lg" }, tagline), h("p", { class: "mt-2" }, about))));
    }
    const doors = h("div", { class: "flex items-end gap-1 overflow-hidden", "aria-hidden": "true" }, this.desk.homes.slice(0, 7).map((card) => doorPicture(card, { size: "w-14" })));
    return h("header", {}, strip, h("div", { class: "border-b-4 border-accent" }, h("div", { class: "mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-4 pt-8" },
      h("div", { class: "max-w-2xl pb-6" }, h("p", { class: "mb-2 font-bold text-accent" }, kind), title, h("p", { class: "mt-3 text-lg" }, tagline), h("p", { class: "mt-2" }, about)), doors)));
  }

  static pin() {
    return h("span", { class: "absolute -top-2 left-1/2 size-4 rounded-full bg-mine shadow-md", "aria-hidden": "true" });
  }

  filters() {
    const label = (text, control) => h("label", { class: "block grow" }, h("span", { class: "mb-1 block text-sm font-bold" }, text), control);
    return h("div", { class: "space-y-3" }, h("h2", { id: "homes-title", class: `font-display text-2xl ${this.about.layout === "board" ? "inline-block bg-panel px-3 py-1" : ""}` }, this.about.layout === "board" ? "Cards on the board" : "Homes whose tenants want to swap"),
      h("div", { class: `flex flex-wrap items-end gap-4 ${this.about.layout === "board" ? "bg-panel p-4" : ""}` }, label("Bedrooms", this.beds), label("Area", this.area),
        this.about.layout === "board" ? null : h("label", { class: "flex items-center gap-2 pb-2.5 font-bold" }, this.flat, "No steps")));
  }

  showHomes() {
    const { homes, about } = this.desk;
    const shown = homes.filter((card) => (this.only ? this.only.has(card.id) : (!this.beds.value || card.home.beds === Number(this.beds.value)) && (!this.area.value || card.home.area === this.area.value) && (!this.flat.checked || card.home.stairs === 0)));
    fill(this.count, h("span", { class: about.layout === "board" ? "bg-panel px-2 py-1" : "" }, `${shown.length} of ${homes.length} ${about.layout === "board" ? "cards" : "homes"}, updated ${day(about.updated)}`),
      this.only ? h("button", { class: "link ml-3", onclick: () => { this.only = null; this.showHomes(); } }, "Show all") : null);
    fill(this.list, shown.length ? { table: () => this.table(shown), cards: () => this.cards(shown), board: () => this.board(shown) }[about.layout]() : h("p", {}, "Nothing fits these choices. Try fewer of them."));
  }

  dates(card) {
    if (!card.from && !card.to) return "Dates not stated";
    return `${card.from ? day(card.from) : "Any time"} to ${card.to ? day(card.to) : "any time"}`;
  }

  table(cards) {
    const { areas } = this.about;
    const head = ["Home", "Bedrooms", "Getting in", "Area", "Rent", "Looking for", "Could move"];
    const cell = (label, ...content) => h("td", { class: "border-b border-line py-2.5 pr-4 align-top max-md:grid max-md:grid-cols-[7.5rem_1fr] max-md:border-0 max-md:py-0.5", "data-label": label }, h("span", { class: "text-sm font-bold md:hidden" }, label), h("span", {}, ...content));
    return h("table", { class: "w-full border-t-2 border-ink bg-panel text-left text-[0.97rem] max-md:block" },
      h("thead", { class: "max-md:hidden" }, h("tr", {}, head.map((text) => h("th", { scope: "col", class: "border-b-2 border-ink py-2 pr-4 first:pl-3" }, text)))),
      h("tbody", { class: "max-md:block" }, cards.map((card) => h("tr", { class: "max-md:block max-md:border-b-2 max-md:border-ink max-md:p-3 md:hover:bg-sunk" },
        h("th", { scope: "row", class: "border-b border-line py-2.5 pr-4 pl-3 align-top font-mono whitespace-nowrap max-md:block max-md:border-0 max-md:p-0 max-md:text-lg" }, card.id),
        cell("Bedrooms", card.home.beds === 0 ? "studio" : card.home.beds), cell("Getting in", accessWords(card.home)), cell("Area", areas[card.home.area]), cell("Rent", `£${card.home.rent}`),
        cell("Looking for", wantsLine(card, areas)), cell("Could move", this.dates(card))))));
  }

  cards(cards) {
    const { areas } = this.about;
    return h("ul", { class: "grid gap-4 sm:grid-cols-2 xl:grid-cols-3" }, cards.map((card) => h("li", { class: "flex gap-4 border-2 border-line bg-panel p-4" },
      doorPicture(card, { areas, size: "w-16 self-start" }),
      h("div", { class: "min-w-0 space-y-1.5 text-[0.97rem] leading-snug" },
        h("h3", { class: "font-mono text-lg font-bold" }, card.id),
        h("p", { class: "font-bold" }, `${bedWords(card.home.beds)}, ${areas[card.home.area]}, £${card.home.rent}`),
        h("p", {}, accessWords(card.home)),
        card.note ? h("p", { class: "italic" }, card.note) : null,
        h("p", {}, h("strong", {}, "Looking for: "), wantsLine(card, areas)),
        h("p", { class: "text-sm text-soft" }, this.dates(card))))));
  }

  board(cards) {
    const { areas } = this.about;
    const tilt = ["-rotate-1", "rotate-1", "rotate-0", "-rotate-2", "rotate-2", "rotate-0"];
    return h("ul", { class: "grid gap-x-6 gap-y-8 pt-3 sm:grid-cols-2 xl:grid-cols-3" }, cards.map((card, i) => h("li", { class: `relative bg-panel p-4 pt-5 shadow-lg ${tilt[i % tilt.length]}` },
      DeskPage.pin(),
      h("p", { class: "flex justify-between font-mono text-sm" }, h("span", {}, card.id), h("span", {}, areas[card.home.area])),
      h("p", { class: "mt-1 font-display text-2xl leading-tight uppercase" }, `Have ${bigWords(card.home.beds)}`, h("br"), `Want ${bigWords(card.wants.bedsMin, card.wants.bedsMax)}`),
      h("p", { class: "mt-3 border-t border-dashed border-soft pt-3 font-hand text-xl leading-snug", lang: card.lang, dir: "auto" }, card.note))));
  }

  assistant() {
    const { name, short } = this.about;
    const panel = h("section", { class: "panel flex h-[36rem] flex-col gap-3 p-4", "aria-labelledby": "ask-title" }, h("h2", { id: "ask-title", class: "font-display text-2xl" }, `Ask ${short}`));
    const dialogs = new Dialogs();
    const room = new EngineRoom({ base: new URL("./", document.baseURI).href, dialogs, roles: [deskRole(this.about.areas)], note: deskLine });
    const settings = new SettingsDialog(room, { siteName: name, onSaved: (message) => chat.connected(message) });
    const chat = new ChatPanel(panel, {
      room, name,
      greeting: () => `Hello, this is the desk's assistant. I can look for homes on our list, explain our rules, and tell you whether a household would bend on something.`,
      placeholder: "Ask about a home or our rules",
      say: (event) => (event.type === "tool.started" ? { website_find_homes: "Looking through our homes", website_ask_household: "Checking what the household told us", website_read_house_rules: "Reading our rules", website_read_swap_list: "Fetching our list" }[event.tool.name] || "" : event.type === "turn.started" ? "Thinking" : ""),
      onSettings: () => settings.open(),
    });
    room.addEventListener("ready", () => { this.queries ||= chat.suggest(room.engine.top.network.config.metadata.sample_queries.slice(0, 3)); });
    room.open().then((connect) => connect?.message && chat.connected(connect.message)).catch((error) => chat.add("note", `The assistant could not start: ${error.message} The list and the rules work without it.`));
    return panel;
  }

  rules() {
    const { ruleWords, contact, replyDays, name } = this.about;
    return h("section", { class: "panel p-4", "aria-labelledby": "rules-title" }, h("h2", { id: "rules-title", class: "mb-2 font-display text-2xl" }, "Our rules for a swap"),
      h("ul", { class: "list-disc space-y-1 pl-5" }, ruleWords.map((rule) => h("li", {}, rule))),
      h("p", { class: "mt-3" }, replyDays ? `We answer a swap within ${replyDays} days.` : `${name} does not decide on swaps. Your landlord does.`),
      h("p", { class: "mt-1" }, [contact?.phone, contact?.email].filter(Boolean).join(", ")));
  }

  /** The desk's address for agents, and rings handed in from this browser. */
  forMachines() {
    const { key, finder, webring } = this.about;
    const received = Desk.received().filter((one) => one.desk === key);
    return h("section", { class: "panel space-y-2 p-4", "aria-labelledby": "agents-title" }, h("h2", { id: "agents-title", class: "font-display text-2xl" }, "For other sites"),
      h("p", {}, "Any site's agent may read this list and ask one question at a time. Its address:"),
      h("p", { class: "bg-sunk p-2 font-mono text-sm break-all" }, new URL(key, document.baseURI).href),
      h("p", {}, h("a", { class: "link", href: "homes.json" }, "The list as swap cards"), ", ", h("a", { class: "link", href: "agent-manifest.json" }, "the agent manifest")),
      finder || webring ? h("p", {}, h("a", { class: "link", href: finder ? `${finder}?desk=${encodeURIComponent(this.desk.page)}` : webring.home.url }, "Look for a ring with this list")) : null,
      received.length ? h("div", {}, h("h3", { class: "pt-2 font-bold" }, "Rings handed in from this browser"), h("ul", {}, received.map((one) => h("li", {}, `${one.reference}, ${day(one.received)}`)))) : null);
  }

  footer() {
    const { webring, madeUp, finder } = this.about;
    const kit = finder || webring ? `${finder || webring.home.url}make-a-desk.html` : "https://github.com/gyulbbe/open-agentic-web-challenge";
    const link = (site, text) => h("a", { class: "link", href: site.url }, text);
    return h("footer", { class: "mt-6 border-t-4 border-ink bg-panel" }, h("div", { class: "mx-auto max-w-7xl space-y-2 px-4 py-6 text-center" },
      webring ? h("p", { class: "font-bold" }, "◀ ", link(webring.prev, webring.prev.name), " | ", link(webring.home, `The ${webring.home.name} ring`), " | ", link(webring.next, webring.next.name), " ▶") : null,
      h("p", { class: "text-sm" }, madeUp ? "Made up for a demo with the open source swap desk kit. " : "Made with the open source swap desk kit. ", h("a", { class: "link", href: kit }, "Make your own desk"), ".")));
  }
}

new DeskPage(await Desk.load()).start();
