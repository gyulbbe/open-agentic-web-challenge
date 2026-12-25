// A reload must not empty the card, and neither must the sign-in at a model provider, which
// leaves the page and comes back. What the visitor has said stays in this tab's session
// storage, and the browser empties that when the tab closes. The lists, the rings and the
// signatures are not kept: the agents fetch them again, and nobody's yes lies about anywhere.

const PLACE = "round-the-houses-card";

/**
 * Keep the visitor's card for this tab from now on, and bring back the one that is there.
 *
 * @param {import("./notebook.js").Notebook} notebook
 * @param {Storage} store
 * @returns {boolean} whether a card came back
 */
export function keepCard(notebook, store = globalThis.sessionStorage) {
  let back = false;
  try {
    const kept = JSON.parse(store.getItem(PLACE));
    back = Boolean(kept?.facts?.length && kept.card?.home && Array.isArray(kept.said));
    if (back) notebook.recall(kept);
  } catch {
    // Without storage, or with something else in this place, the page begins with an empty card.
    back = false;
    notebook.begin();
  }
  notebook.addEventListener("change", ({ detail: { what } }) => {
    try {
      if (what === "begin") store.removeItem(PLACE);
      if (what === "card") store.setItem(PLACE, JSON.stringify(notebook.remember()));
    } catch { /* The card then lasts until the next reload. */ }
  });
  return back;
}
