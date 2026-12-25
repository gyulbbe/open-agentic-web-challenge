// The note that an agent is reading, laid over the ring road: first in its writer's words
// alone, then with a mark on everything that was filed, and with a stamp on what was set
// aside. The chat tells the same in words, and the notes stay in the third step below, so a
// screen reader does not get this third version. Note and picture share one cell of a grid,
// which grows when a long note needs more room on a narrow phone.

import { h, fill } from "../lib/dom.js";
import { warningWords } from "../lib/quotes.js";
import { noteTitle, noteWords } from "./note-card.js";

/** How long each view stays at least, in milliseconds. A quick reader is ahead of the eye. */
const TIME = { unread: 450, read: 1200, aside: 2600 };

export class Reading {
  /** What is still to be shown. The reader may be two notes further already. */
  waiting = [];

  constructor(root, { areas }) {
    this.areas = areas;
    this.box = h("div", { class: "-mx-2 -mt-3 grid place-items-center bg-panel/80 p-3", "aria-hidden": "true", hidden: true });
    root.append(this.box);
  }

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
      const before = this.now;
      this.now = this.waiting.shift();
      this.box.hidden = false;
      fill(this.box, this.card(this.now, before?.id !== this.now.id));
      await new Promise((resolve) => { setTimeout(resolve, TIME[this.now.state]); });
    }
    this.playing = null;
    if (this.isOver) this.clear();
  }

  /** Nothing more is being read. What waits is still shown. */
  end() {
    this.isOver = true;
    if (!this.playing) this.clear();
  }

  clear() {
    this.waiting = [];
    this.now = null;
    this.box.hidden = true;
  }

  card(note, isNew) {
    const aside = note.state === "aside";
    const says = { unread: "An agent is reading this.", read: `${note.facts.length} facts, each marked where the note says it.`, aside: `${warningWords(note.warnings).replace(/^i/, "I")}.` }[note.state];
    return h("div", { class: `relative w-full max-w-lg -rotate-1 border-2 bg-panel px-4 pt-4 pb-3 shadow-xl ${aside ? "border-warn" : "border-ink"} ${isNew ? "pinned" : ""}` },
      h("span", { class: "absolute -top-2 left-1/2 size-4 rounded-full border-2 border-ink bg-accent" }),
      h("p", { class: "mb-1.5 flex flex-wrap justify-between gap-x-3 font-mono text-sm" }, noteTitle(note), h("span", { class: "text-soft" }, note.place)),
      noteWords(note, this.areas, "text-base sm:text-lg"),
      h("p", { class: "mt-2 flex items-end justify-between gap-3 text-sm" }, h("span", { class: aside ? "font-bold text-warn" : "text-soft" }, says),
        aside ? h("strong", { class: "stamped shrink-0 -rotate-6 border-4 border-warn px-2 font-display text-2xl text-warn uppercase" }, "Set aside") : null));
  }
}
