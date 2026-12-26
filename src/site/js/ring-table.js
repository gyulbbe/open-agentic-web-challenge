// The picture in the middle of the page: a ring road with front doors along it. First the
// landlords' doors, then the homes of a ring, with a removal van for every household.

import { dayWords } from "../lib/dates.js";
import { h, fill } from "../lib/dom.js";
import { doorPicture, doorShape, doorWords, paintOf } from "../lib/door.js";
import { countWord } from "../lib/numbers.js";
import { bedWords, NO_NUMBER } from "../lib/swap-card.js";

const WIDE = 720;
const HIGH = 610;
const CENTRE = { x: WIDE / 2, y: 322 };
const ROAD = { x: 218, y: 158 };
const TURN = Math.PI * 2;

/** The homes of a ring in the order of the moves, beginning with one of them. */
const from = (ring, first) => {
  const start = Math.max(0, ring.homes.indexOf(first));
  return [...ring.homes.slice(start), ...ring.homes.slice(0, start)];
};

/**
 * The same ring in one line, for the chat on a narrow screen, where the picture is out of
 * sight: a door for each home, what its household has said, and a line back to the start.
 */
export function ringStrip(ring, { cardOf, mine, papers = null }) {
  const homes = from(ring, mine);
  const state = (id) => papers?.answers.get(id)?.state ?? (ring.state === "nearly" && ring.question?.home === id ? "asked" : "");
  const marks = { yes: ["✓", "bg-good text-panel"], no: ["✗", "bg-warn text-panel"], asked: ["?", "bg-mark text-ink"] };
  const name = (id) => (id === mine ? "You" : id);
  const said = homes.filter((id) => marks[state(id)]).map((id) => `${name(id)}: ${state(id)}`);
  return h("div", { class: "lg:hidden", role: "img", "aria-label": `The ring: ${[...homes, homes[0]].map(name).join(", then ")}.${said.length ? ` ${said.join(", ")}.` : ""}` },
    h("div", { class: "flex items-start justify-between gap-0.5" }, homes.map((id, i) => {
      const [sign, paint] = marks[state(id)] ?? [];
      return [i ? h("span", { class: "mt-5 font-bold text-soft" }, "→") : null,
        h("span", { class: "flex min-w-0 flex-col items-center" },
          h("span", { class: "relative" }, doorPicture(cardOf(id), { size: "w-10" }), sign ? h("span", { class: `absolute -top-1 -right-1.5 grid size-5 place-items-center rounded-full border-2 border-ink text-xs font-bold ${paint}` }, sign) : null),
          h("span", { class: `text-xs whitespace-nowrap ${id === mine ? "font-bold" : "font-mono"}` }, name(id)))];
    })),
    // Whoever is last gets the first home, and that makes it a ring.
    h("div", { class: "relative mx-5 mt-2 h-2.5 rounded-b-md border-2 border-t-0 border-soft" }, h("span", { class: "absolute -top-2 -left-[7px] text-xs leading-none text-soft" }, "▲")));
}

/** A point on the ring road. The visitor's door is always at the front, at the bottom. */
function spot(turn, scale = 1) {
  const angle = Math.PI / 2 + turn * TURN;
  return { x: CENTRE.x + Math.cos(angle) * ROAD.x * scale, y: CENTRE.y + Math.sin(angle) * ROAD.y * scale };
}

/** The part of the road between two points, going clockwise. */
function roadBetween(from, to) {
  const a = spot(from);
  const b = spot(to);
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)}A${ROAD.x} ${ROAD.y} 0 ${to - from > 0.5 ? 1 : 0} 1 ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

function van(paint, left) {
  return h("g", {}, h("g", left ? { transform: "scale(-1 1)" } : {},
    h("path", { d: "M-19 -9H6V8H-19ZM6 -4H14L19 2V8H6Z", fill: paint, stroke: "var(--ink)", "stroke-width": 2, "stroke-linejoin": "round" }),
    h("path", { d: "M8.500 -1.500H13L16 2H8.500Z", fill: "var(--frame)" }),
    h("circle", { cx: -11, cy: 9, r: 3.8, fill: "var(--ink)" }), h("circle", { cx: 11, cy: 9, r: 3.8, fill: "var(--ink)" })));
}

export class RingTable {
  constructor(root, { areas }) {
    this.areas = areas;
    // On a low screen the picture gets smaller, so that the button for the next step stays in sight.
    this.svg = h("svg", { viewBox: `0 -24 ${WIDE} ${HIGH + 24}`, class: "block h-auto w-full lg:max-h-[max(20rem,calc(100svh-17rem))]", role: "img" });
    root.append(this.svg);
  }

  /** The road itself, with its dashed middle line. */
  static road() {
    const oval = { cx: CENTRE.x, cy: CENTRE.y, rx: ROAD.x, ry: ROAD.y, fill: "none" };
    return h("g", {},
      h("ellipse", { ...oval, stroke: "var(--ink)", "stroke-width": 45 }),
      h("ellipse", { ...oval, stroke: "var(--tar)", "stroke-width": 40 }),
      h("ellipse", { ...oval, stroke: "var(--frame)", "stroke-width": 2.5, "stroke-dasharray": "13 11", opacity: 0.8 }));
  }

  /** A street nameplate in the middle of the ring. */
  static plate(lines) {
    const height = 26 + lines.length * 25;
    const top = CENTRE.y - height / 2;
    return h("g", {},
      h("rect", { x: CENTRE.x - 126, y: top, width: 252, height, rx: 5, fill: "var(--panel)", stroke: "var(--ink)", "stroke-width": 1 }),
      h("rect", { x: CENTRE.x - 120, y: top + 6, width: 240, height: height - 12, rx: 3, fill: "none", stroke: "var(--ink)", "stroke-width": 2.5 }),
      lines.map((line, i) => h("text", { x: CENTRE.x, y: top + 34 + i * 25, "text-anchor": "middle", class: i ? "road-small" : "road-name" }, line)));
  }

  /** One door beside the road, and its sign, which vans pass behind. */
  static house(turn, door, label, below, mark) {
    const { x, y } = spot(turn, 1.02);
    const above = y < CENTRE.y - 40;
    const place = { transform: `translate(${(x - 50).toFixed(1)} ${(above ? y - 158 : y - 78).toFixed(1)})` };
    const wide = Math.max(112, label.length * 9.6 + 22, (below || "").length * 7.4 + 18);
    return {
      turn,
      door: h("g", place, door, mark ? RingTable.badge(mark) : null),
      sign: h("g", place,
        h("rect", { x: 50 - wide / 2, y: 133, width: wide, height: below ? 45 : 27, rx: 3, fill: "var(--panel)", stroke: "var(--ink)", "stroke-width": 2 }),
        h("text", { x: 50, y: 153, "text-anchor": "middle", class: "road-label" }, label),
        below ? h("text", { x: 50, y: 171, "text-anchor": "middle", class: "road-small" }, below) : null),
    };
  }

  /** What a household has said, as a round badge at its chimney. */
  static badge(mark) {
    const paint = { yes: "var(--good)", no: "var(--warn)", waiting: "var(--panel)", asked: "var(--mark)" }[mark];
    const lines = { yes: "M-7 0L-2 6L8 -6", no: "M-6 -6L6 6M6 -6L-6 6", waiting: "M-6 0h.1M0 0h.1M6 0h.1" }[mark];
    return h("g", { transform: "translate(92 6)" }, h("circle", { r: 16, fill: paint, stroke: "var(--ink)", "stroke-width": 2 }),
      lines ? h("path", { d: lines, stroke: mark === "waiting" ? "var(--ink)" : "var(--panel)", "stroke-width": 4, fill: "none", "stroke-linecap": "round" })
        : h("text", { y: 7, "text-anchor": "middle", class: "road-question" }, "?"));
  }

  /**
   * Before there is a ring: the landlords, and the visitor's own door at the front.
   * `doors` says for each desk whether somebody is "knocking" there or it has "answered".
   */
  showDesks({ card, desks, lists, doors }) {
    const houses = desks.map((desk, i) => {
      const list = lists.get(desk.key);
      const now = doors.get(desk.key);
      const shape = doorShape({ desk: desk.key, home: { beds: 3, stairs: 0, lift: false, pets: false, outdoor: "none" } }, { open: Boolean(list) || now === "answered" });
      return RingTable.house((i + 1) / (desks.length + 1), h("g", { class: now === "knocking" ? "knocked" : "" }, shape), desk.short, list ? `${list.homes.length} homes` : { knocking: "knocking…", answered: "answered" }[now] || "");
    });
    const mine = RingTable.house(0, doorShape({ ...card, mine: true }), card.id === NO_NUMBER ? "Your home" : card.id, card.id === NO_NUMBER ? "" : "you");
    this.draw([...houses, mine], RingTable.plate(lists.size ? [`${[...lists.values()].reduce((sum, one) => sum + one.homes.length, 0)} homes`, "no ring yet"] : ["Saltmere", `${countWord(desks.length)} doors, one ring road`]), []);
    this.svg.setAttribute("aria-label", `A ring road with your front door and the doors of ${desks.map((desk) => `${desk.name}${lists.has(desk.key) ? ", open" : ", closed"}`).join("; ")}.`);
  }

  /** A ring of homes. `papers` adds who has said yes, and `turning` sends the vans round. */
  showRing(ring, { cardOf, mine, names = {}, code = "", papers = null, turning = false }) {
    const homes = from(ring, mine);
    const step = 1 / homes.length;
    const houses = homes.map((id, i) => {
      const card = cardOf(id);
      const said = papers?.answers.get(id);
      const facts = `${bedWords(card.home.beds).replace("bedroom", "bed").replace("beds", "bed")}, ${this.areas[card.home.area]?.replace("St Brigid's ", "") || "?"}`;
      const label = names[id] || (id === NO_NUMBER ? "Your home" : id === mine ? `${id} you` : said?.name && said.state !== "waiting" ? `${id} ${said.name.replace("The ", "")}` : id);
      return RingTable.house(i * step, doorShape(card, { dark: said?.state === "no" }), label, facts, said?.state || (ring.state === "nearly" && ring.question?.home === id ? "asked" : ""));
    });
    const vans = homes.map((id, i) => {
      const path = roadBetween(i * step, (i + 1) * step);
      const parked = spot((i + 0.5) * step);
      // Traffic goes clockwise, so vans on the near side of the road drive to the left.
      const token = van(paintOf(cardOf(id)), parked.y > CENTRE.y);
      if (turning && !matchMedia("(prefers-reduced-motion: reduce)").matches) token.append(h("animateMotion", { path, dur: "2.8s", begin: "indefinite", fill: "freeze", calcMode: "spline", keyTimes: "0;1", keySplines: "0.45 0 0.3 1" }));
      else token.setAttribute("transform", `translate(${parked.x.toFixed(1)} ${parked.y.toFixed(1)})`);
      return token;
    });
    const day = (date) => dayWords(date, { month: "short", year: undefined });
    this.draw(houses, RingTable.plate([code || "A ring", `${day(ring.window.from)} to ${day(ring.window.to)}`]), vans);
    this.svg.setAttribute("aria-label", `A ring of ${homes.length} homes. ${homes.map((id, i) => `${id === mine ? "You move" : `${id} moves`} to ${homes[(i + 1) % homes.length]}`).join(". ")}. ${homes.map((id) => doorWords(cardOf(id), this.areas)).join(". ")}.`);
    if (turning) for (const motion of this.svg.querySelectorAll("animateMotion")) motion.beginElement?.();
  }

  /** What is further back is drawn first, so the road, the vans and the doors overlap rightly. */
  draw(houses, plate, vans) {
    const depth = (one) => spot(one.turn).y;
    const sorted = [...houses].sort((a, b) => depth(a) - depth(b));
    const back = sorted.filter((one) => depth(one) < CENTRE.y);
    const front = sorted.filter((one) => depth(one) >= CENTRE.y);
    fill(this.svg, RingTable.road(), plate, back.map((one) => one.door), vans, back.map((one) => one.sign), front.map((one) => [one.door, one.sign]));
  }
}
