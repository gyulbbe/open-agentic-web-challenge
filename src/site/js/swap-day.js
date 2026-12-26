// The Swap Day page: the whole town on one map, one day, and the best set of rings.

import { dayWords } from "../lib/dates.js";
import { h, fill } from "../lib/dom.js";
import { getJson } from "../lib/get.js";
import { RingFinder } from "../lib/ring-finder.js";
import { TOWN_AREAS, TOWN_RULES } from "../lib/town-story.js";
import { bestPairs, everyRing, evolve, mostMoves, ringsOn } from "../lib/swap-day.js";
import { bedWords } from "../lib/swap-card.js";
import { paintOf } from "../lib/door.js";

const at = (selector) => document.querySelector(selector);
const FIRST = Date.UTC(2027, 1, 1);
const WEEK = 7 * 86_400_000;
const PLACES = [["ropewalks", 0, 0], ["canalside", 1, 0], ["northgate", 2, 0], ["harbour", 0, 1], ["millrace", 1, 1], ["hill", 2, 1]];
const BLOCK = { wide: 392, columns: 11, step: 34, street: 44, gap: 12 };

class SwapDay {
  /** @param best the best plan of every setting, worked out beforehand by an exact solver */
  constructor(cards, best) {
    this.cards = cards;
    this.proven = best;
    this.finder = new RingFinder(cards, TOWN_RULES);
    this.all = everyRing(this.finder);
    this.ceiling = mostMoves(this.finder);
    this.longest = 5;
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.houses = new Map();
    // A finger leaves as soon as it is lifted. What it tapped stays lit until the next tap.
    this.leave = ({ pointerType }) => { if (pointerType === "mouse") this.light(null); };
    this.drawTown();
    fill(at("#sizes"), [2, 3, 4, 5].map((n) => h("label", { class: "chip cursor-pointer has-checked:border-ink has-checked:bg-ink has-checked:text-panel" }, h("input", { type: "radio", name: "longest", value: n, checked: n === 5, class: "sr-only", onchange: () => { this.longest = n; this.plan(); } }), String(n))));
    at("#day").addEventListener("input", () => this.plan());
    this.plan();
  }

  get day() {
    return new Date(FIRST + Number(at("#day").value) * WEEK).toISOString().slice(0, 10);
  }

  /** Draw every home in its own area, in short streets. */
  drawTown() {
    this.spots = new Map();
    const high = [0, 1].map((row) => 60 + BLOCK.street * Math.max(...PLACES.filter((place) => place[2] === row).map(([area]) => Math.ceil(this.cards.filter((card) => card.home.area === area).length / BLOCK.columns))));
    const blocks = PLACES.map(([area, column, row]) => {
      const x0 = column * (BLOCK.wide + BLOCK.gap);
      const y0 = row * (high[0] + BLOCK.gap);
      const houses = this.cards.filter((card) => card.home.area === area).map((card, i) => {
        const x = x0 + 12 + (i % BLOCK.columns) * BLOCK.step;
        const y = y0 + 54 + Math.floor(i / BLOCK.columns) * BLOCK.street;
        this.spots.set(card.id, { x: x + 13, y: y + 18 });
        const house = h("g", { transform: `translate(${x} ${y})`, onpointerenter: () => this.light(this.ringOf.get(card.id)), onpointerleave: this.leave },
          h("title", {}, `${card.id}: ${bedWords(card.home.beds)}`),
          h("path", { d: "M0 11L4 2H22L26 11Z", fill: "var(--slate)", stroke: "var(--ink)", "stroke-width": 1.5 }),
          h("rect", { x: 2, y: 11, width: 22, height: 22, fill: paintOf(card), stroke: "var(--ink)", "stroke-width": 1.5 }),
          h("rect", { x: 5, y: 15, width: 6, height: 7, class: "town-window" }), h("rect", { x: 15, y: 15, width: 6, height: 7, class: "town-window" }),
          h("rect", { x: 10, y: 24, width: 6, height: 9, fill: "var(--ink)" }));
        this.houses.set(card.id, house);
        return house;
      });
      return h("g", {}, h("rect", { x: x0, y: y0, width: BLOCK.wide, height: high[row], rx: 4, fill: "var(--sunk)" }), h("text", { x: x0 + 14, y: y0 + 33, class: "road-name" }, TOWN_AREAS[area]), houses);
    });
    this.lines = h("g", { fill: "none", "stroke-linejoin": "round", "pointer-events": "none" });
    const box = `0 0 ${BLOCK.wide * 3 + BLOCK.gap * 2} ${high[0] + high[1] + BLOCK.gap}`;
    at("#town").append(h("div", { class: "overflow-x-auto" }, h("svg", { viewBox: box, class: "block h-auto w-full min-w-[46rem]", role: "img", "aria-label": "The town of Saltmere, area by area. The rings of the day are listed below." }, blocks, this.lines)));
  }

  /** Plan one day. The search runs a little in every frame, so the plan grows as you watch. */
  plan() {
    const { day } = this;
    at("#day-words").textContent = dayWords(day);
    const homes = this.cards.length;
    const rings = ringsOn(this.all, day, { max: this.longest });
    const desk = (home) => this.cards[home].desk;
    this.own = bestPairs(rings.filter(({ homes: [a, b, more] }) => more === undefined && desk(a) === desk(b)), homes).length * 2;
    this.pairs = bestPairs(rings, homes).length * 2;
    this.choices = rings.length;
    this.best = this.proven[`${day} ${this.longest}`];
    this.curve = [];
    const search = evolve(rings, { homes });
    this.search = search;
    clearInterval(this.tour);
    const turn = () => {
      if (this.search !== search) return; // Somebody picked another day.
      const pause = performance.now() + (this.calm ? 40 : 12);
      let step;
      do {
        step = search.next();
        if (!step.done) { this.result = step.value; this.curve.push(step.value.moved); }
      } while (!step.done && performance.now() < pause);
      if (step.done || !this.calm) this.draw(step.done);
      if (!step.done) setTimeout(turn, this.calm ? 0 : 16);
    };
    turn();
  }

  draw(done) {
    const { best, moved } = this.result;
    const total = this.cards.length;
    const row = (label, count, note = "") => h("tr", {}, h("th", { scope: "row", class: "w-[38%] pr-4 text-left leading-tight font-normal" }, label), h("td", {}, h("div", { class: "flex items-center gap-2" }, h("div", { class: `h-8 shrink-0 rounded-r-sm ${note === null ? "bg-soft" : "bg-accent"}`, style: { width: `${(count / total) * 78}%` } }), h("strong", { class: note === null ? "" : "font-display text-2xl font-normal" }, count), note ? h("span", { class: "text-sm" }, note) : null)));
    fill(at("#score"), h("table", { class: "w-full border-separate border-spacing-y-1.5" }, h("caption", { class: "pb-1 text-left font-bold" }, `Households that move that day, out of ${total}`),
      h("tbody", {}, row("Two-way swaps inside one landlord's list", this.own, null), row("Two-way swaps across all four lists", this.pairs, null),
        row(this.longest === 2 ? "Rings of two" : `Rings of up to ${this.longest}, across all four lists`, moved, done ? moved === this.best ? "No better plan exists." : `The best plan moves ${this.best}.` : "Looking…"))),
    h("p", { class: "text-sm text-soft" }, `With rings of any length, and if dates only had to suit neighbours, it could never be more than ${this.ceiling}.`));
    this.ringOf = new Map(best.flatMap((ring) => ring.homes.map((home) => [this.cards[home].id, ring])));
    for (const [id, house] of this.houses) house.classList.toggle("town-lit", this.ringOf.has(id));
    this.drawCurve();
    if (!done) { this.drawLines(null); return; }
    this.listRings([...best].sort((a, b) => b.homes.length - a.homes.length));
  }

  /** The rings of the day as a list, and a slow tour of them on the map. */
  listRings(rings) {
    this.items = new Map(rings.map((ring) => {
      const on = () => this.light(ring);
      return [ring, h("li", { class: "px-3 py-1.5 font-mono text-sm", tabindex: "0", onpointerenter: on, onpointerleave: this.leave, onfocus: on, onblur: () => this.light(null) }, [...ring.homes, ring.homes[0]].map((home) => this.cards[home].id).join(" → "))];
    }));
    fill(at("#rings"), h("ul", { class: "divide-y divide-line border-y border-line bg-panel" }, [...this.items.values()]));
    let i = 0;
    this.shown = null;
    const next = () => { if (!this.pointed && !document.hidden) { this.drawLines(rings[i % rings.length]); i += 1; } };
    next();
    if (!this.calm) this.tour = setInterval(next, 1500);
  }

  /** Point at one ring, or let the tour go on. */
  light(ring) {
    this.pointed = ring;
    if (ring) this.drawLines(ring);
  }

  /** Every ring as a faint loop between its houses, and one of them in full colour. */
  drawLines(shown) {
    const loop = (ring) => {
      const points = ring.homes.map((home) => this.spots.get(this.cards[home].id));
      const bend = 0.16;
      return points.map((from, i) => {
        const to = points[(i + 1) % points.length];
        return `${i ? "" : `M${from.x} ${from.y}`}Q${((from.x + to.x) / 2 - (to.y - from.y) * bend).toFixed(1)} ${((from.y + to.y) / 2 + (to.x - from.x) * bend).toFixed(1)} ${to.x} ${to.y}`;
      }).join("");
    };
    fill(this.lines, this.result.best.map((ring) => h("path", { d: loop(ring), stroke: "var(--soft)", "stroke-width": 1.3, opacity: 0.3 })),
      shown ? [h("path", { d: loop(shown), stroke: "var(--accent)", "stroke-width": 4 }), shown.homes.map((home) => { const { x, y } = this.spots.get(this.cards[home].id); return h("circle", { cx: x, cy: y - 1, r: 21, stroke: "var(--accent)", "stroke-width": 3.5 }); })] : null);
    for (const [ring, item] of this.items || []) item.classList.toggle("bg-mark", ring === shown);
  }

  /** The best plan so far, generation by generation. */
  drawCurve() {
    const { curve, best, choices } = this;
    const wide = 560;
    const high = 130;
    const last = 160;
    const low = Math.min(...curve);
    const x = (i) => 40 + (i / last) * (wide - 150);
    const y = (value) => 22 + (1 - (value - low) / Math.max(1, best - low)) * (high - 58);
    const steps = curve.map((value, i) => `${i ? `H${x(i).toFixed(1)}V` : `M${x(0)} `}${y(value).toFixed(1)}`).join("");
    fill(at("#curve"), h("svg", { viewBox: `0 0 ${wide} ${high}`, class: "h-auto w-full", role: "img", "aria-label": `The best plan moved ${curve[0]} households at the start and ${curve.at(-1)} after ${curve.length - 1} generations.` },
      h("path", { d: `M40 ${y(best)}H${x(last)}`, stroke: "var(--soft)", "stroke-dasharray": "5 5" }),
      h("path", { d: `M40 ${high - 24}H${x(last)}`, stroke: "var(--line)" }),
      h("path", { d: steps, fill: "none", stroke: "var(--accent)", "stroke-width": 2.5 }),
      curve[0] === best ? null : h("text", { x: 34, y: y(curve[0]) + 5, "text-anchor": "end", class: "road-small" }, curve[0]),
      h("text", { x: x(last) + 8, y: y(best) + 5, class: "road-small" }, `${best} is best`),
      h("text", { x: 40, y: high - 6, class: "road-small" }, "generation 0"),
      h("text", { x: x(last), y: high - 6, "text-anchor": "end", class: "road-small" }, last)),
    h("p", { class: "text-sm text-soft" }, `${choices} rings could move on this day.`));
  }
}

const load = (name) => getJson(new URL(`../data/${name}`, import.meta.url));
const [cards, best] = await Promise.all([load("town.json"), load("swap-day-best.json")]);
window.swapDay = new SwapDay(cards, best);
