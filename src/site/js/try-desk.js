// Puts a desk that was made in this browser under try/, where the service worker (sw.js)
// serves it like a real site: with its own page, its own agent and an address that the ring
// road can ask. Nobody else can open that address.

const SITE = new URL("../", import.meta.url).href;
const TYPES = { html: "text/html", js: "text/javascript", mjs: "text/javascript", json: "application/json", css: "text/css", svg: "image/svg+xml", woff2: "font/woff2" };
const typeOf = (path) => `${TYPES[path.split(".").at(-1)] ?? "text/plain"}; charset=utf-8`;
/** How long the worker may take, in milliseconds. */
const PATIENCE = 8000;

/** Some browsers have no service workers, or none in a private window, and some refuse the question. */
export const canTry = () => { try { return Boolean(navigator.serviceWorker && globalThis.caches); } catch { return false; } };

/** Tell the worker something, and wait until it is done. From then on it serves this page too. */
async function tell(message) {
  const { serviceWorker } = navigator;
  const { active } = await serviceWorker.ready;
  await new Promise((resolve, reject) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = resolve;
    setTimeout(reject, PATIENCE, new Error("The browser does not answer."));
    active.postMessage(message, [port2]);
  });
  if (!serviceWorker.controller) await new Promise((resolve) => { serviceWorker.addEventListener("controllerchange", resolve, { once: true }); });
}

/** The worker of this version, once it is at work. An older one does not know what to store. */
async function newest() {
  const registration = await navigator.serviceWorker.register(`${SITE}sw.js`);
  // Without this a browser may keep the worker of an earlier visit for a day.
  await registration.update().catch(() => {});
  const next = registration.installing ?? registration.waiting;
  if (next) await new Promise((resolve) => { next.addEventListener("statechange", () => { if (/^(?:activated|redundant)$/.test(next.state)) resolve(); }); });
}

/**
 * Store a desk's files and return its address. An older try with the same letters goes.
 *
 * @param {string} prefix the letters in front of the desk's home numbers
 * @param {Map<string, string|Uint8Array>} files path to content
 */
export async function tryDesk(prefix, files) {
  await newest();
  const folder = `${SITE}try/${prefix.toLowerCase()}/`;
  await tell({ folder, files: [...files].map(([path, content]) => [path, typeOf(path), content]) });
  return folder;
}

/** Before the page reads an address under try/, the worker has to serve this page. */
export async function wakeFor(address) {
  if (address.startsWith(`${SITE}try/`) && canTry() && await navigator.serviceWorker.getRegistration(SITE) && !navigator.serviceWorker.controller) await tell({});
}
