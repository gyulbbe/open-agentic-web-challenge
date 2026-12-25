// The five steps under the ring road. Each opens when it is its turn and stays readable
// afterwards, so a visitor can always see why the page says what it says.

import { dayWords } from "../lib/dates.js";
import { h, fill } from "../lib/dom.js";
import { doorPicture } from "../lib/door.js";
import { countWord } from "../lib/numbers.js";
import { bedroomsIn } from "../lib/rooms.js";
import { FIELDS, homeWords, NO_NUMBER, readField } from "../lib/swap-card.js";
import { WARNINGS } from "../lib/quotes.js";

const NOW = ["home_beds", "home_area", "home_stairs", "home_lift", "home_rent", "home_pets", "home_outdoor", "people"];
const NEXT = ["want_beds_min", "want_beds_max", "want_areas", "want_stairs_max", "want_lift_ok", "want_rent_max", "want_pets", "want_outdoor", "move_from", "move_to"];

/** A card value as people say it. */
function valueWords(field, value, areas) {
  if (value === null) return "";
  if (value === true) return "yes";
  if (value === false) return "no";
  if (Array.isArray(value)) return value.length ? value.map((slug) => areas[slug] || slug).join(", ") : "anywhere";
  if (field === "home_area") return areas[value] || value;
  if (/rent/.test(field)) return `£${value}`;
  if (/^move/.test(field)) return dayWords(value);
  if (field === "want_stairs_max" && value >= 9) return "any number";
  if (/_beds/.test(field) && value === 0) return "studio";
  return String(value);
}

export class Steps {
  /** @param {{notebook:object, areas:object, isDemo:()=>boolean, onPaste:Function, onDoor:Function, linkFor:Function}} parts */
  constructor(root, { notebook, areas, isDemo, onPaste, onDoor, linkFor }) {
    this.root = root;
    this.notebook = notebook;
    this.areas = areas;
    this.isDemo = isDemo;
    this.linkFor = linkFor;
    this.moreDoors = Steps.moreDoors(onDoor);
    this.moreAdverts = Steps.moreAdverts(onPaste);
    this.opened = new Map();
    this.editing = false;
    const names = ["Your card", "The doors", "Notes and rings", "Everyone's answer", "Hand it in"];
    this.parts = names.map((name, i) => {
      const line = h("span", { class: "text-sm font-normal text-soft" });
      const body = h("div", { class: "space-y-4 px-4 pt-1 pb-5" });
      const box = h("details", { class: "panel" }, h("summary", { class: "flex cursor-pointer flex-wrap items-baseline gap-x-3 px-4 py-3 font-display text-xl" }, h("span", { class: "text-accent" }, i + 1), name, line), body);
      return { box, line, body };
    });
    fill(root, this.parts.map((part) => part.box));
  }

  render() {
    const { step } = this.notebook;
    this.card();
    this.doors();
    this.rings();
    this.answers();
    this.handIn();
    const current = { 1: 0, 2: 0, 3: 2, 4: 3, 5: 4 }[step];
    if (this.current !== current) {
      this.current = current;
      // A change by hand can lead back to an earlier step. The form stays open for the next one.
      this.parts.forEach(({ box }, i) => { box.open = i === current || (i === 0 && this.editing); });
    }
  }

  // --- 1 ------------------------------------------------------------------------------

  card() {
    const { card, facts } = this.notebook;
    const { line, body } = this.parts[0];
    // Where each value comes from: the visitor's words, their hand, or what code made of the rest.
    const rooms = ({ field, quote }) => (/_beds/.test(field) && bedroomsIn(quote).at(-1) ? ", without the living room" : "");
    const sources = new Map(facts.map((one) => [one.field, one.quote ? `“${one.quote}”${rooms(one)}` : "filled in by hand"]));
    const count = `${facts.length} ${facts.length === 1 ? "fact" : "facts"}${facts.every((one) => one.quote) ? " from your own words" : ""}`;
    line.textContent = facts.length ? `${card.id === NO_NUMBER ? "" : `${card.id}, `}${count}` : "empty";
    if (this.editing && body.contains(document.activeElement)) return;
    const row = (label, control, words, source) => h("div", { class: "grid grid-cols-[1fr_auto] items-center gap-x-3 py-1.5" },
      h("dt", { class: "text-sm" }, label),
      h("dd", { class: "text-right font-bold" }, this.editing ? control() : words || h("span", { class: "font-normal text-soft" }, "not said")),
      !this.editing && source ? h("dd", { class: "col-span-2 text-sm text-soft" }, source) : null);
    const column = (title, fields, first) => h("div", {}, h("h3", { class: "mb-1 font-bold" }, title), h("dl", { class: "divide-y divide-line border-y border-line" }, first, fields.map((field) => {
      const value = readField(card, field);
      return row(FIELDS[field].label, () => this.control(field, value), valueWords(field, value, this.areas), value === null ? "" : sources.get(field) || "worked out from the rest");
    })));
    const number = card.id === NO_NUMBER ? "" : card.id;
    // The number stands above the card already. In the form it can be put in.
    const first = this.editing ? row("Number of the home", () => this.entry({ label: "Number of the home", value: number, placeholder: "HR-12", save: (value) => this.notebook.setNumber(value), wrong: "Letters and a number, such as HR-12." })) : null;
    const done = () => {
      // The browser shows what is wrong beside the first field that does not fit.
      if (this.editing && [...body.querySelectorAll("input")].some((field) => !field.reportValidity())) return;
      this.editing = !this.editing;
      document.activeElement?.blur();
      this.card();
    };
    fill(body,
      h("div", { class: "grid gap-6 sm:grid-cols-2" }, column("Your home now", NOW, first), column("What you need next", NEXT)),
      h("button", { type: "button", class: "button-quiet", onclick: done }, this.editing ? "Done" : "Fill in or change by hand"));
  }

  /** The form closes when the story goes on without it, but never under somebody's hands. */
  leaveForm() {
    if (!this.parts[0].body.contains(document.activeElement)) this.editing = false;
  }

  /** A field of the form that says at once when a value does not fit. */
  entry({ label, save, wrong, ...props }) {
    const check = ({ target }) => { target.setCustomValidity(save(target.value) ? "" : wrong); target.reportValidity(); };
    return h("input", { class: "field w-40 py-1 text-right", "aria-label": label, onchange: check, oninput: ({ target }) => target.setCustomValidity(""), ...props });
  }

  control(field, value) {
    const { kind, min, max, label } = FIELDS[field];
    const save = (raw) => this.notebook.setField(field, raw);
    const options = { yesno: [["", ""], ["yes", "yes"], ["no", "no"]], outdoor: [["", ""], ["none", "none"], ["balcony", "balcony"], ["garden", "garden"]], area: [["", ""], ...Object.entries(this.areas)] }[kind];
    if (options) {
      const now = value === true ? "yes" : value === false ? "no" : value ?? "";
      return h("select", { class: "field w-40 py-1 text-right", "aria-label": label, onchange: ({ target }) => save(target.value) }, options.map(([key, text]) => h("option", { value: key, selected: key === now }, text)));
    }
    if (kind === "areas") return this.entry({ label, save, value: value ? value.map((slug) => this.areas[slug]).join(", ") : "", placeholder: "Harbour, Hill", wrong: `Use these names, with commas between them: ${Object.values(this.areas).join(", ")}.` });
    return this.entry({ label, save, type: kind === "date" ? "date" : "number", value: value ?? "", wrong: kind === "date" ? "This is not a date." : `A whole number from ${min} to ${max}.` });
  }

  // --- 2 ------------------------------------------------------------------------------

  doors() {
    const { notebook } = this;
    const { line, body } = this.parts[1];
    const desks = Object.values(notebook.desks);
    const n = countWord(desks.length);
    line.textContent = notebook.lists.size ? `${notebook.lists.size} open, ${notebook.homesSeen} homes` : "closed";
    fill(body,
      h("p", {}, `${n[0].toUpperCase()}${n.slice(1)} websites, no shared platform. Each belongs to a landlord or a group of tenants, and has an assistant that can share its public list. The lists come to this page; your card does not go to them.`),
      h("ul", { class: "divide-y divide-line border-y border-line" }, desks.map((desk) => {
        const list = notebook.lists.get(desk.key);
        return h("li", { class: "flex flex-wrap items-baseline gap-x-3 py-2" }, h("a", { class: "link", href: desk.url, target: "_blank", rel: "noopener" }, desk.name), h("span", { class: "text-sm text-soft" }, desk.kind), h("span", { class: "ml-auto font-bold" }, list ? `${list.homes.length} ${list.homes.some((card) => card.lang) ? "handwritten cards" : "homes"}` : "not asked yet"));
      })),
      this.moreDoors, this.moreAdverts);
  }

  /** A form for one more landlord. Any swap desk will do, whoever runs it and wherever it is. */
  static moreDoors(onDoor) {
    const wrong = h("p", { class: "text-warn", role: "alert" });
    const add = async (event) => {
      event.preventDefault();
      const { address } = event.target.elements;
      wrong.textContent = "";
      try { await onDoor(address.value); address.value = ""; } catch (error) { wrong.textContent = error.message; address.focus(); }
    };
    return h("details", {}, h("summary", { class: "cursor-pointer font-bold" }, "Add another landlord's door"),
      h("form", { class: "mt-3 space-y-3", novalidate: true, onsubmit: add },
        h("p", {}, "Any swap desk can join, whoever runs it and wherever it is. It needs no permission from us. ", h("a", { class: "link", href: "make-a-desk.html" }, "Make one from a spreadsheet"), ", or paste an address."),
        h("div", { class: "flex flex-wrap gap-3" }, h("input", { name: "address", class: "field w-auto min-w-0 grow", "aria-label": "Address of a swap desk", placeholder: "https://…", inputmode: "url", autocomplete: "off" }), h("button", { class: "button-quiet" }, "Add this door")),
        wrong));
  }

  static moreAdverts(onPaste) {
    return h("details", {}, h("summary", { class: "cursor-pointer font-bold" }, "Add adverts from anywhere"),
      h("form", { class: "mt-3 space-y-3", onsubmit: (event) => { event.preventDefault(); onPaste(event.target.elements.adverts); } },
        h("p", {}, "Paste swap adverts from a group chat, a noticeboard or another site, with an empty line between them. The card reader turns them into cards, and they can join a ring."),
        h("textarea", { name: "adverts", class: "field", rows: 5, "aria-label": "Adverts", oninput: ({ target }) => target.setCustomValidity(""), placeholder: "2 bed flat in Canalside, first floor, £480 a month, pets ok. Looking for a 1 bed on the Hill…" }),
        h("button", { class: "button-quiet" }, "Add these adverts")));
  }

  // --- 3 ------------------------------------------------------------------------------

  rings() {
    const { notebook } = this;
    const { line, body } = this.parts[2];
    const notes = [...notebook.notes.values()].filter((note) => note.state !== "unread" || notebook.adverts.some((card) => card.id === note.id));
    const best = notebook.best;
    const read = notes.filter((note) => note.state !== "unread").length;
    line.textContent = notebook.homesSeen ? `${notebook.rings.length} ${notebook.rings.length === 1 ? "ring" : "rings"} possible${notebook.aside.length ? `, ${notebook.aside.length} set aside` : ""}, ${read} ${read === 1 ? "note" : "notes"} read` : "";
    fill(body,
      best && notebook.finder ? [h("h3", { class: "font-bold" }, best.state === "nearly" ? "One question away" : "The best ring"), this.moves(best)] : h("p", {}, notebook.homesSeen ? `No ${notebook.aside.length ? "other " : ""}ring is possible yet.` : "Nothing to look through yet."),
      notebook.aside.length ? h("div", { class: "flex flex-wrap items-center gap-3" }, `You set ${notebook.aside.length === 1 ? "a ring" : `${notebook.aside.length} rings`} aside.`, notebook.aside.map((ring) => h("button", { type: "button", class: "button-quiet", onclick: () => notebook.takeBack(ring) }, `Offer ${ring.code} again`))) : null,
      notebook.unasked.map((ring) => h("div", { class: "flex flex-wrap items-center gap-3" }, `You did not want to ask ${notebook.desks[ring.question.desk].name} about ${ring.question.home}.`, h("button", { type: "button", class: "button-quiet", onclick: () => notebook.takeBack(ring) }, "Offer the question again"))),
      notes.length ? [h("h3", { class: "pt-2 font-bold" }, "What the notes say"),
        this.isDemo() && notebook.lists.size ? h("p", { class: "text-sm" }, "The demo voice is a script and cannot understand what people write. For the noticeboard's cards it files facts that we wrote down beforehand. A real model reads each card itself.") : null,
        h("ul", { class: "grid gap-5 sm:grid-cols-2" }, notes.map((note) => this.note(note)))] : null);
  }

  moves(ring) {
    const { notebook } = this;
    const mine = notebook.card.id;
    const start = Math.max(0, ring.homes.indexOf(mine));
    const order = ring.homes.map((_, i) => (start + i) % ring.homes.length);
    return h("ol", { class: "divide-y divide-line border-y border-line" }, order.map((i) => {
      const { from, to, wrong } = ring.moves[i];
      const card = notebook.finder.card(to);
      return h("li", { class: "flex items-center gap-3 py-2" }, doorPicture(card, { areas: this.areas, size: "w-10" }),
        h("span", {}, h("strong", {}, from === mine ? "You" : from), from === mine ? " get " : " gets ", to === NO_NUMBER ? h("strong", {}, "your home") : h("strong", { class: "font-mono" }, to), h("span", { class: "block text-sm text-soft" }, homeWords(card, this.areas), wrong ? h("strong", { class: "text-warn" }, ` Needs a yes on ${wrong.topic}.`) : null)));
    }));
  }

  /** A stranger's note, with every filed fact marked in the words it came from. */
  note(note) {
    const quotes = [...note.warnings.map((one) => ({ quote: one.quote, title: WARNINGS[one.kind].label, bad: true })), ...note.facts.map((one) => ({ quote: one.quote, title: `${FIELDS[one.field].label}: ${valueWords(one.field, one.value, this.areas)}` }))];
    return h("li", { class: `relative border border-line bg-panel p-4 shadow-md ${note.state === "aside" ? "border-2 border-warn" : ""}` },
      h("p", { class: "flex flex-wrap items-center justify-between gap-2 font-mono text-sm" }, note.id, note.state === "aside" ? h("strong", { class: "bg-warn px-1.5 text-panel" }, "Set aside") : h("span", { class: "text-soft" }, note.state === "unread" ? "not read yet" : `${note.facts.length} facts`)),
      h("p", { class: "mt-2 font-hand text-lg leading-snug", dir: "auto", lang: note.lang || null }, Steps.marked(note.note, quotes)),
      note.warnings.length ? h("ul", { class: "mt-3 space-y-1 border-t border-line pt-2 text-sm" }, note.warnings.map((one) => h("li", { class: "font-bold text-warn" }, WARNINGS[one.kind].label))) : null,
      note.dropped.length ? h("p", { class: "mt-2 text-sm text-soft" }, `${note.dropped.length} left out: the note does not say so.`) : null);
  }

  /** Split a text at its quotes, and mark them. Text stays text: nothing here is HTML. */
  static marked(text, quotes) {
    const spans = [];
    for (const { quote, title, bad } of quotes) {
      const at = text.indexOf(quote);
      if (at < 0) continue;
      const end = at + quote.length;
      const same = spans.find((span) => at < span.end && end > span.at);
      if (same) { same.title += `. ${title}`; same.end = Math.max(same.end, end); same.at = Math.min(same.at, at); same.bad ||= bad; } else spans.push({ at, end, title, bad });
    }
    const out = [];
    let here = 0;
    for (const { at, end, title, bad } of spans.sort((a, b) => a.at - b.at)) {
      out.push(text.slice(here, at), h("mark", { class: bad ? "bg-warn text-panel" : "bg-mark text-ink", title }, text.slice(at, end)));
      here = end;
    }
    out.push(text.slice(here));
    return out;
  }

  // --- 4 ------------------------------------------------------------------------------

  answers() {
    const { papers, answers, card, best } = this.notebook;
    const { line, body } = this.parts[3];
    const said = papers ? [...papers.answers] : [];
    const count = said.filter(([, one]) => one.state === "yes").length;
    line.textContent = papers ? `${count} of ${said.length} said yes` : "";
    fill(body,
      h("p", {}, "Each household signs for its own move and its own dates. If somebody drops out, a yes stays good as long as that move stays the same."),
      said.length ? h("ul", { class: "divide-y divide-line border-y border-line" }, said.map(([id, one]) => h("li", { class: "flex gap-3 py-2" },
        h("span", { class: `mt-0.5 font-display text-xl ${one.state === "no" ? "text-warn" : one.state === "yes" ? "text-good" : "text-soft"}` }, { yes: "Yes", no: "No", waiting: "…" }[one.state]),
        h("span", {}, h("strong", {}, id === card.id ? "You" : one.name || id), one.name && id !== card.id ? h("span", { class: "font-mono text-sm text-soft" }, ` ${id}`) : null, h("span", { class: "block" }, one.says || (one.state === "waiting" ? "Asked. No answer yet." : "")))))) : null,
      answers.length ? h("div", {}, h("h3", { class: "font-bold" }, "Asked through a landlord"), h("ul", {}, answers.map((one) => h("li", {}, h("span", { class: "font-mono font-bold" }, one.home), `${one.who === one.home ? "" : `, ${one.who} says`}: “${one.says}”`)))) : null,
      h("p", { class: "text-sm text-soft" }, "In this demo the page plays the other households. It gives each its own signing key, and says so here."),
      best?.state === "ready" || papers ? h("div", { class: "space-y-2 border-t border-line pt-4" }, h("h3", { class: "font-bold" }, "For real households"), h("p", {}, "Send the ring round as a link instead. Each household opens it, signs its own move in its own browser, and passes it on."), this.linkButtons(papers && !papers.broken ? papers.ring : best)) : null);
  }

  /** Two ways to use a ring link: open it here, or copy it for somebody else. */
  linkButtons(ring) {
    if (!ring) return null;
    const see = h("a", { class: "link", target: "_blank", rel: "noopener" }, "See what they would see");
    const copy = h("button", { type: "button", class: "button-quiet", disabled: true, onclick: async () => {
      copy.textContent = await navigator.clipboard.writeText(see.href).then(() => "Link copied", () => "Not copied. Open the link and copy its address");
    } }, "Copy the ring as a link");
    // The link is ready before the click. Some browsers copy only then.
    this.linkFor(ring).then((link) => { see.href = link; copy.disabled = false; });
    return h("div", {}, h("div", { class: "flex flex-wrap items-center gap-4" }, copy, see), h("p", { class: "mt-2 text-sm text-soft" }, "The ring sits in the link itself, after the #. Browsers send that part to no server."));
  }

  // --- 5 ------------------------------------------------------------------------------

  handIn() {
    const { papers, receipt, landlord, byYourself, isHandedIn } = this.notebook;
    const { line, body } = this.parts[4];
    line.textContent = papers?.sealed && !isHandedIn ? "ready" : receipt?.reference ?? "";
    const taken = receipt && h("div", { class: "border-l-4 border-good bg-sunk p-4" }, h("p", { class: "font-display text-2xl" }, receipt.reference), h("p", {}, `${receipt.by === "email" ? `Your email brings the ring to ${receipt.name}` : `${receipt.name} took your ring in on ${dayWords(receipt.received)}`}.${receipt.reply_by ? ` It answers by ${dayWords(receipt.reply_by)}.` : ""}`));
    if (!papers?.sealed) {
      fill(body, taken, h("p", {}, receipt ? `You have changed your card since then. The ring that ${receipt.name} has still says what it said before, so tell them about it.` : "Nothing to hand in yet. Every household has to say yes first."));
      return;
    }
    fill(body,
      isHandedIn ? taken : h("p", {}, landlord ? `${landlord.name} opens its own window for this. You type your name and tenancy number there, not here. It waits for three minutes.` : `${byYourself} It travels as a link or on paper.`),
      receipt && !isHandedIn ? h("p", {}, `${receipt.name} still has your earlier ring under ${receipt.reference}. Tell them that this one takes its place.`) : null,
      h("p", {}, `What goes along: ring ${papers.code}, its ${papers.ring.homes.length} home numbers, what each home is like, the dates and ${papers.yeses.length} signatures. No names.`),
      h("p", {}, "Each of the other households hands the same ring in to its own landlord. Send them the link: it brings every signature along."),
      this.linkButtons(papers.ring),
      h("p", { class: "text-sm" }, "Nobody moves yet. Every landlord in the ring has to agree in writing first."));
  }
}
