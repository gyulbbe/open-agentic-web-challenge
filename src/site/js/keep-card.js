// A reload must not empty the card, and neither must the sign-in at a model provider, which
// leaves the page and comes back. What the visitor has said stays in this tab's session
// storage, and the browser empties that when the tab closes. So do the addresses of the doors
// that they have added. The lists, the rings and the signatures are not kept: the agents fetch
// them again, and nobody's yes lies about anywhere.

import { NO_NUMBER } from "../lib/swap-card.js";

const PLACE = "round-the-houses-card";
/** A browser that is told to keep nothing at all does not even name its storage. */
const ofThisTab = () => { try { return globalThis.sessionStorage; } catch { return undefined; } };
const saysNothing = ({ facts, card }) => !facts.length && card.id === NO_NUMBER;

/**
 * Keep the visitor's card for this tab from now on, and bring back the one that is there.
 *
 * @param {import("./notebook.js").Notebook} notebook
 * @param {Storage} store
 * @returns {{isBack:boolean, doors:string[]}} whether a card came back, and the addresses of
 *   the landlords' doors that have to be added again
 */
export function keepCard(notebook, store = ofThisTab()) {
  let isBack = false;
  let doors = [];
  try {
    const kept = JSON.parse(store.getItem(PLACE));
    isBack = Boolean(kept?.card?.home && Array.isArray(kept.facts) && Array.isArray(kept.said) && !saysNothing(kept));
    if (Array.isArray(kept?.doors)) doors = kept.doors.map(String);
    if (isBack) notebook.recall(kept);
  } catch {
    // Without storage, or with something else in this place, the page begins with an empty card.
    isBack = false;
    notebook.begin();
  }
  notebook.addEventListener("change", ({ detail: { what } }) => {
    if (!["begin", "card", "desk"].includes(what)) return;
    try {
      const now = notebook.remember();
      if (saysNothing(now) && !now.doors.length) store.removeItem(PLACE);
      else store.setItem(PLACE, JSON.stringify(now));
    } catch { /* The card then lasts until the next reload. */ }
  });
  return { isBack, doors };
}
