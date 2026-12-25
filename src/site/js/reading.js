// The note that an agent is reading, laid over the ring road: first in its writer's words
// alone, then with a mark on everything that was filed, and with a stamp on what was set
// aside, or on what makes a ring possible. The chat tells the same in words, and the notes
// stay in the third step below, so a screen reader does not get this third version. Note and
// picture share one cell of a grid, which grows when a long note needs more room on a phone.

import { h, fill } from "../lib/dom.js";
import { warningWords } from "../lib/quotes.js";
import { noteTitle, noteWords } from "./note-card.js";

/** How long each view stays at least, in milliseconds. A quick reader is ahead of the eye. */
const TIME = { unread: 450, read: 1200, closes: 2200, aside: 2600 };
/** A view that needs a stamp, with its words and its colours. */
const STAMPS = { closes: ["Closes a ring", "border-good text-good"], aside: ["Set aside", "border-warn text-warn"] };
/** How a note is shown: by its state, or for the ring that it makes possible. */
const viewOf = ({ state, closes }) => (closes ? "closes" : state);

export class Reading {
  /** What is still to be shown. The reader may be two notes further already. */
  waiting = [];

  constructor(root, { areas, onEnd }) {
    Object.assign(this, { areas, onEnd });
    this.box = h("div", { class: "-mx-2 -mt-3 grid place-items-center bg-panel/80 p-3", "aria-hidden": "true", hidden: true });
    root.append(this.box);
  }

  get isOn() { return !this.box.hidden; }

  /** Show a note as it stands now, once the views before it have had their time. */
  show(note, pile) {
    const last = this.waiting.at(-1) ?? this.now;
    if (last?.id === note.id && last.state === note.state) return;
    this.waiting.push({ ...note, place: `Note ${pile.indexOf(note) + 1} of ${pile.length}` });
    this.isOver = false;
    this.playing ??= this.play();
  }

  async play() {
    while (this.waiting.length) {
      const next = this.waiting.shift();
      // The same note waits with its marks already, so its bare words would only cost time.
      if (this.waiting[0]?.id === next.id) continue;
      const before = this.now;
      const isNew = before?.id !== next.id;
      this.now = next;
      this.box.hidden = false;
      fill(this.box, this.card(next, isNew));
      // A shorter note leaves the room as it is, so that what stands below does not jump.
      this.box.style.minHeight = `${this.box.offsetHeight}px`;
      if (!before) this.lookAtIt();
      await new Promise((resolve) => { setTimeout(resolve, TIME[viewOf(next)]); });
    }
    this.playing = null;
    if (this.isOver) this.clear();
  }

  /** In a low window half of the note may stand above the edge. Nobody is taken away from another part of the page. */
  lookAtIt() {
    const { top, bottom } = this.box.getBoundingClientRect();
    if (bottom > 0 && top < 0) this.box.scrollIntoView({ block: "nearest" });
  }

  /** Nothing more is being read. After a very quick reader only what has a stamp is still worth a wait, and the last note. */
  end() {
    this.isOver = true;
    this.waiting = this.waiting.filter((note, i, all) => STAMPS[viewOf(note)] || i === all.length - 1);
    if (!this.playing) this.clear();
  }

  clear() {
    if (this.box.hidden) return;
    this.waiting = [];
    this.now = null;
    this.box.hidden = true;
    this.box.style.minHeight = "";
    this.onEnd();
  }

  card(note, isNew) {
    const aside = note.state === "aside";
    const [stamp, colours] = STAMPS[viewOf(note)] ?? [];
    const says = { unread: "An agent is reading this.", read: `${note.facts.length} facts. The marks show the words behind them.`, aside: `${warningWords(note.warnings).replace(/^i/, "I")}.` }[note.state];
    return h("div", { class: `relative w-full max-w-lg -rotate-1 border-2 bg-panel px-4 pt-4 pb-3 shadow-xl ${colours ?? "border-ink"} ${isNew ? "pinned" : ""}` },
      h("span", { class: "absolute -top-2 left-1/2 size-4 rounded-full border-2 border-ink bg-accent" }),
      h("p", { class: "mb-1.5 flex flex-wrap justify-between gap-x-3 font-mono text-sm text-ink" }, noteTitle(note), h("span", { class: "text-soft" }, note.place)),
      noteWords(note, this.areas, "text-base sm:text-lg"),
      h("p", { class: "mt-2 flex flex-wrap items-end gap-x-3 gap-y-1 text-sm" }, h("span", { class: `flex-1 basis-40 ${aside ? "font-bold text-warn" : "text-soft"}` }, says),
        stamp ? h("strong", { class: `stamped ml-auto -rotate-6 border-4 px-2 font-display text-xl uppercase sm:text-2xl ${colours}` }, stamp) : null));
  }
}
