// Two honest lists. "What has left this page" shows every word that went to another site, and
// where the chat goes when the visitor has connected a model. "Behind the doors" shows which
// agent did what, as it happens. Each of its lines opens and shows the call and its answer.

import { h, fill } from "../lib/dom.js";
import { count, shares } from "../lib/numbers.js";

const PEOPLE = { front_door: "The front door", door_knocker: "The door knocker", card_reader: "The card reader", go_between: "The go-between" };
const DEEDS = {
  save_card: "wrote on your card", read_table: "looked at the table", read_doors: "looked up the landlords' links", what_if: "worked out what a small change would open", find_rings: "looked for rings", take_note: "took the first note from the pile", file_note: "filed a note", use_answer: "used the answer", propose_ring: "asked for your yes to a ring", ready_papers: "got the papers ready", explain_page: "explained this page", look_up_rights: "looked up the law",
  read_swap_list: "fetched its public list", ask_household: "checked what the household said", hand_in_ring: "opened its own window", find_homes: "looked through its homes", read_house_rules: "read its house rules",
};
// What a partner hands to the page itself, past the language model.
const PAST_THE_MODEL = {
  swap_list: "The list came straight to this page. No model saw it.",
  desk_answer: "The exact answer came straight to this page too, so no model can change it.",
  ring_receipt: "The receipt came straight to this page. No model saw it.",
};
/** Nothing has happened yet when the page asks the visitor first. These lines come after their answer. */
const ANSWERED = { yes: "You said yes, so the ring went to everybody who had not agreed yet.", no: "You said no. Nobody else was asked." };
/** The runtime's record of a call keeps this much of the answer. */
const KEPT = 240;

/** A fact goes in with the words that it stands on. */
const inWords = (value) => (typeof value === "string" ? value : typeof value?.words === "string" && "value" in value ? `“${value.words}” → ${value.value}` : JSON.stringify(value));
/** What a call was given, one line for each part. */
const given = (args) => Object.entries(args ?? {}).map(([name, value]) => `${name}: ${inWords(value)}`).join("\n") || "nothing";
/** The runtime wraps up the result of a deed of this page. Only what is inside is news. */
const WRAPPING = /^\{"action":"[^"]*","requestId":"[^"]*","status":"succeeded","result":/;
const gaveBack = (words) => {
  const inside = words.replace(WRAPPING, "");
  if (words.length >= KEPT) return `${inside} …`;
  return (inside === words ? words : inside.slice(0, -1)) || "nothing";
};

export class Activity {
  constructor(root, { desks }) {
    this.desks = desks;
    this.model = h("p", { class: "mb-3 border-l-4 border-mine pl-3 empty:hidden" });
    this.left = h("ol", { class: "max-h-80 space-y-2 overflow-y-auto" });
    this.leftCount = h("span", { class: "text-sm font-normal text-soft" });
    this.steps = h("ol", { class: "max-h-80 space-y-1 overflow-y-auto text-sm" });
    this.count = 0;
    this.showCount();
    // An opened list may lie below the edge of its column. Bring it into sight, with what is new.
    const show = ({ target }) => {
      if (!target.open) return;
      const lines = target.querySelector("ol");
      lines.scrollTop = lines.scrollHeight;
      target.scrollIntoView({ block: "nearest" });
    };
    const box = (title, note, body) => h("details", { class: "panel", ontoggle: show }, h("summary", { class: "flex cursor-pointer flex-wrap items-baseline gap-x-3 px-4 py-2.5 font-display text-lg" }, title, note), h("div", { class: "px-4 pb-4" }, body));
    fill(root, h("div", { class: "space-y-3" }, box("What has left this page", this.leftCount, [this.model, this.left]), box("Behind the doors", null, this.steps)));
  }

  /** Who an agent is, in the page's words. */
  who(agent) {
    return PEOPLE[agent] || this.desks[agent?.replace(/_desk$/, "")]?.name || agent;
  }

  /** Put one runtime event into a line for the chat's status, or "" to stay quiet. */
  words(event, span) {
    if (event.type === "turn.started") return "Thinking";
    if (event.type !== "tool.started") return "";
    const { name } = event.tool;
    const desk = Object.values(this.desks).find((one) => one.tool === name);
    if (desk) return `Knocking at ${desk.name}`;
    if (PEOPLE[name]) return `${PEOPLE[name]} takes over`;
    const deed = DEEDS[name.replace(/^website_/, "")];
    if (!deed) return "";
    const card = name === "website_file_note" ? ` (${span?.args?.card || ""})` : "";
    return `${this.who(event.source?.agent)} ${deed}${card}`;
  }

  /** Say where the chat goes, because the visitor's own model is not on this page. */
  showModel({ isDemo, setup }) {
    const { host, hostname } = isDemo ? {} : new URL(setup.router);
    const here = /^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(hostname);
    fill(this.model, isDemo ? null : [h("strong", {}, `Your model, at ${host}`), h("span", { class: "block" }, `It gets this chat and what the agents read for it, such as your card and the notes. All of it goes straight from this browser${here ? " to a program on this computer" : " to the provider that you chose"}.`)]);
    this.showCount();
  }

  showCount() {
    const messages = this.count && count(this.count, "message");
    const chat = this.model.childElementCount ? "this chat, to your model" : "";
    this.leftCount.textContent = [chat, messages].filter(Boolean).join(", and ") || "nothing yet";
  }

  /** Follow one engine's trace. Called again for every new engine. */
  follow(room) {
    this.showModel(room);
    const open = new Map();
    room.engine.trace.addEventListener("event", ({ detail: event }) => {
      if (event.phase === "start" && event.kind === "tool") {
        const line = this.words({ type: "tool.started", tool: { name: event.tool }, source: { agent: room.span(event.parent)?.agent } }, event);
        if (line) open.set(event.id, this.call(line, event.args));
      } else if (event.phase === "end" && open.has(event.id)) {
        open.get(event.id)(event.resultPreview, event.durationMs);
        open.delete(event.id);
        if (event.tool === "website_propose_ring" && event.status !== "error") this.step(ANSWERED[/"status":"cancelled"/.test(event.resultPreview) ? "no" : "yes"], true);
      } else if (event.phase === "note" && event.kind === "sly_data_accepted") {
        for (const key of event.keys) this.step(PAST_THE_MODEL[key.startsWith("swap_list_") ? "swap_list" : key] || `${key} came straight to this page.`, true);
      } else if (event.phase === "note" && event.kind === "consent") this.step("You said no. Nobody was contacted.", true);
    });
  }

  step(text, quiet) {
    // Each list passes two agents on its way. One line about it is enough.
    if (quiet && this.steps.lastElementChild?.textContent === text) return;
    this.add(h("li", { class: quiet ? "pl-4 text-soft" : "" }, text));
  }

  /** A line that opens. The call's answer comes later, through the function that this returns. */
  call(text, args) {
    const [asked, answered] = [given(args), "Not back yet."].map((words) => h("pre", { class: "max-h-40 overflow-y-auto bg-sunk p-2 font-mono text-xs break-words whitespace-pre-wrap", tabindex: 0 }, words));
    const took = h("span", { class: "text-soft" });
    this.add(h("li", {}, h("details", {}, h("summary", { class: "cursor-pointer" }, text, took), h("dl", { class: "my-1 pl-4" }, h("dt", {}, "It was given"), h("dd", {}, asked), h("dt", { class: "mt-1" }, "It gave back"), h("dd", {}, answered)))));
    return (words = "", ms = 0) => {
      answered.textContent = gaveBack(words);
      took.textContent = ` ${(ms / 1000).toFixed(1)} s`;
    };
  }

  /** A new line pulls the list down, unless somebody reads further up. */
  add(line) {
    const { scrollTop, scrollHeight, clientHeight } = this.steps;
    const isDown = scrollHeight - clientHeight - scrollTop < 30;
    this.steps.append(line);
    if (isDown) this.steps.scrollTop = this.steps.scrollHeight;
  }

  /** Say what had gone out before this page was loaded anew. Of that the tab keeps the names of the sites. */
  before(names) {
    if (!names.length) return;
    this.count += names.length;
    this.showCount();
    this.left.append(h("li", { class: "border-l-4 border-line pl-3" }, h("strong", {}, "Before the reload"), h("span", { class: "block" }, `${count(names.length, "message")}: ${shares(names)}. This page no longer has their words.`)));
  }

  /** Write down something that goes to another site. */
  sent(to, words, along = "") {
    this.count += 1;
    this.showCount();
    this.left.append(h("li", { class: "border-l-4 border-line pl-3" }, h("strong", {}, to), h("span", { class: "block" }, `“${words}”`), along ? h("span", { class: "block text-sm text-soft" }, `Along with it: ${along}`) : null));
    this.left.scrollTop = this.left.scrollHeight;
  }

  clear() {
    this.count = 0;
    this.showCount();
    fill(this.left);
    fill(this.steps);
  }
}
