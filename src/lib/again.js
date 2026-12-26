// A classic script, and the first one on every page, right after the style sheet. A page here
// is a hundred small files, so that anybody can read them. When a host loses a single one, the
// browser runs none of them. Then the page loads itself again, three times in ten minutes at
// most. Whatever has arrived comes out of the browser's own store.

(() => {
  const NAME = "loaded-again";
  /** In milliseconds, before each new try. */
  const WAITS = [400, 1500, 4000];
  const LATELY = 600_000;
  let isLost = false;

  /** How long to wait before the next try. Nothing when there were enough, or no place to count them. */
  const nextWait = () => {
    try {
      const times = JSON.parse(sessionStorage.getItem(NAME) ?? "[]").filter((time) => Date.now() - time < LATELY);
      sessionStorage.setItem(NAME, JSON.stringify([...times, Date.now()]));
      return navigator.onLine ? WAITS[times.length] : null;
    } catch { return null; }
  };

  const tell = (why = "A part of this page did not arrive. Please load the page again in a minute.") => {
    const words = document.createElement("p");
    words.setAttribute("role", "alert");
    words.className = "bg-ink px-4 py-3 text-center font-bold text-panel";
    words.textContent = why;
    document.body.prepend(words);
  };

  const again = () => {
    if (isLost) return;
    isLost = true;
    const wait = nextWait();
    if (wait) setTimeout(() => location.reload(), wait);
    else if (document.body) tell();
    else addEventListener("DOMContentLoaded", () => tell());
  };

  // A script waits for the style sheet before it, so by now that is here or lost. A lost one has no rules.
  const hasRules = ({ sheet }) => { try { return sheet.cssRules.length > 0; } catch { return false; } };
  if (![...document.querySelectorAll("link[rel=stylesheet]")].every(hasRules)) again();
  // The error of a script goes to its element only, so the window listens on the way down.
  addEventListener("error", ({ target }) => { if (target instanceof HTMLScriptElement) again(); }, true);
  // A module that could not import another one says so itself, with the reason when it knows one.
  addEventListener("file-lost", ({ detail }) => (detail ? tell(detail) : again()));
})();
