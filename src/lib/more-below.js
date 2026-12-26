// A sign at the lower edge of a box that goes on below it. On a phone nothing else tells
// somebody that an answer has an end, or a question some small print, that is out of sight.

import { h } from "./dom.js";

/**
 * @param {HTMLElement} box the element that scrolls
 * @param {string} place classes that put the sign at the lower edge of what is in sight
 * @returns {{sign:HTMLElement, look:Function}} call `look` after the box got new content
 */
export function moreBelow(box, place) {
  const hidden = () => box.scrollHeight - box.scrollTop - box.clientHeight;
  const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  // For fingers and mice only. The keyboard scrolls the box itself, and a screen reader reads all of it.
  const button = h("button", { type: "button", tabindex: "-1", class: "chip pointer-events-auto border-ink shadow-md", onclick: () => box.scrollBy({ top: Math.min(hidden(), box.clientHeight * 0.75), behavior }) }, "Read on ↓");
  const sign = h("div", { class: `pointer-events-none absolute inset-x-0 flex h-16 items-end justify-center bg-linear-to-t from-panel from-40% to-transparent ${place}`, "aria-hidden": "true", hidden: true }, button);
  const look = () => { sign.hidden = hidden() < 16; };
  box.addEventListener("scroll", look, { passive: true });
  new ResizeObserver(look).observe(box);
  return { sign, look };
}
