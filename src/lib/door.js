// A home drawn as its own front door. Every part of the drawing is a fact on the card, so a
// row of doors can be compared at a glance:
//
//   lit windows     how many bedrooms
//   steps by it     how many flights of stairs lead up to it, or a lift sign
//   cat flap        pets are allowed
//   window box      it has a balcony; a hedge means a garden
//   door colour     whose home it is; pillar-box red is always the visitor's

import { h } from "./dom.js";
import { accessWords, bedWords } from "./swap-card.js";

const PAINT = { harbour_row: "var(--hr)", millrace: "var(--mc)", saint_brigids: "var(--sb)", canal_quarter: "var(--cq)", pasted: "var(--soft)" };

/** The colour a landlord paints its doors. */
export function paintOf(card) {
  return card?.mine ? "var(--mine)" : PAINT[card?.desk || "pasted"] || "var(--new)";
}

/** Say in words what the drawing shows, for people who do not see it. */
export function doorWords(card, areas = {}) {
  const { home } = card;
  const parts = [bedWords(home.beds), home.area ? areas[home.area] || home.area : "", accessWords(home)];
  if (home.pets) parts.push("pets allowed");
  if (home.outdoor && home.outdoor !== "none") parts.push(home.outdoor);
  return `${card.id}: ${parts.filter(Boolean).join(", ")}`;
}

/**
 * Draw a front door as an SVG group, 100 wide and 140 high.
 *
 * @param {object} card the home's swap card
 * @param {{dark?:boolean, open?:boolean}} options `dark` puts the lights out, `open` opens the door
 */
export function doorShape(card, { dark = false, open = false } = {}) {
  const { home } = card;
  const paint = paintOf(card);
  // A studio has one room, so it gets one window.
  const beds = home.beds === 0 ? 1 : Math.min(4, home.beds || 0);
  const group = h("g", { class: `door ${dark ? "door-dark" : ""}` });
  // A slate roof with a chimney, then the wall with a course of bricks along the top.
  group.append(h("path", { d: "M68 -4V-15H80V2", fill: "var(--wall)", stroke: "var(--ink)", "stroke-width": 2.5 }), h("path", { d: "M66 -15H82", stroke: "var(--ink)", "stroke-width": 4, "stroke-linecap": "round" }));
  group.append(h("path", { d: "M3 11L15 -7H85L97 11Z", fill: "var(--slate)", stroke: "var(--ink)", "stroke-width": 2.5, "stroke-linejoin": "round" }));
  group.append(h("path", { d: "M8 11H92V126H8Z", fill: "var(--wall)", stroke: "var(--ink)", "stroke-width": 2.5 }));
  group.append(h("path", { d: "M10 18H90M10 25H90M20 12V18M36 12V18M52 12V18M68 12V18M84 12V18M12 18V25M28 18V25M44 18V25M60 18V25M76 18V25M10 118H30M10 111H28M72 118H90M74 111H90M18 111V118M24 118V125M82 111V118M78 118V125", stroke: "var(--mortar)", "stroke-width": 1.3, fill: "none" }));
  // One window for each bedroom.
  const width = 15;
  const left = 50 - (beds * width + (beds - 1) * 4) / 2;
  for (let i = 0; i < beds; i += 1) {
    const x = left + i * (width + 4);
    group.append(h("rect", { x, y: 30, width, height: 19, class: "door-window", stroke: "var(--frame)", "stroke-width": 2.5 }));
    group.append(h("path", { d: `M${x + width / 2} 30V49M${x} 39.5H${x + width}`, stroke: "var(--frame)", "stroke-width": 1.5 }));
    if (home.outdoor === "balcony") group.append(h("path", { d: `M${x - 1} 52H${x + width + 1}`, stroke: "var(--leaf)", "stroke-width": 5, "stroke-linecap": "round" }));
  }
  if (!beds) group.append(h("text", { x: 50, y: 46, "text-anchor": "middle", class: "door-unknown" }, "?"));
  // The door itself.
  group.append(h("rect", { x: 34, y: 61, width: 32, height: 65, fill: "var(--frame)", stroke: "var(--ink)", "stroke-width": 2 }));
  if (open) group.append(h("rect", { x: 38, y: 66, width: 24, height: 60, fill: "var(--glow)" }), h("path", { d: "M38 66L52 71V131L38 126Z", fill: paint, stroke: "var(--ink)", "stroke-width": 1.5 }));
  else {
    group.append(h("rect", { x: 38, y: 66, width: 24, height: 60, fill: paint }));
    group.append(h("path", { d: "M41.5 70.5H48V86H41.5ZM52 70.5H58.500V86H52ZM41.5 100H48V113H41.5ZM52 100H58.5V113H52Z", fill: "none", stroke: "rgb(0 0 0 / 0.3)", "stroke-width": 1.5 }));
    group.append(h("rect", { x: 45, y: 91, width: 10, height: 3.6, rx: 1, fill: "var(--brass)" }), h("circle", { cx: 59, cy: 96, r: 1.8, fill: "var(--brass)" }));
    if (home.pets) group.append(h("path", { d: "M45 125V119.500a5 4 0 0 1 10 0V125Z", fill: "rgb(0 0 0 / 0.45)", stroke: "var(--brass)", "stroke-width": 1.2 }));
  }
  if (home.outdoor === "garden") group.append(h("path", { d: "M10 126V112q3-6 6 0q3-7 6 0q3-6 7 0V126Z", fill: "var(--leaf)", stroke: "var(--ink)", "stroke-width": 1.5 }));
  // How you get there: steps for each flight, a lift sign, or a flat path.
  if (home.lift) {
    group.append(h("rect", { x: 72, y: 88, width: 16, height: 20, rx: 2, fill: "var(--panel)", stroke: "var(--ink)", "stroke-width": 1.8 }));
    group.append(h("path", { d: "M76 97L80 92L84 97M76 100L80 105L84 100", fill: "none", stroke: "var(--ink)", "stroke-width": 1.8 }));
  } else if (home.stairs > 0) {
    // One step for each flight, so a tall staircase is a long way up.
    const flights = Math.min(5, home.stairs);
    let path = "M70 126";
    for (let i = 0; i < flights; i += 1) path += `v-7h${19 / flights}`;
    group.append(h("path", { d: `${path}V126Z`, fill: "var(--stone)", stroke: "var(--ink)", "stroke-width": 1.5 }));
  } else if (home.stairs === null) group.append(h("text", { x: 80, y: 120, "text-anchor": "middle", class: "door-unknown" }, "?"));
  group.append(h("path", { d: home.stairs === 0 && !home.lift ? "M2 132H30L36 127H64L70 132H98" : "M2 127H98", stroke: "var(--ink)", "stroke-width": 3, fill: "none", "stroke-linecap": "round" }));
  return group;
}

/** A front door as a picture of its own. */
export function doorPicture(card, { areas = {}, size = "w-16", ...options } = {}) {
  return h("svg", { viewBox: "0 -20 100 156", class: `${size} h-auto shrink-0`, role: "img", "aria-label": doorWords(card, areas) }, doorShape(card, options));
}
