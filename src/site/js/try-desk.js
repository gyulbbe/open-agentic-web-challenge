// Puts a desk that was made in this browser under try/, where the service worker (sw.js)
// serves it like a real site: with its own page, its own agent and an address that the ring
// road can ask. Nobody else can open that address.

const SITE = new URL("../", import.meta.url).href;
const TYPES = { html: "text/html", js: "text/javascript", mjs: "text/javascript", json: "application/json", css: "text/css", svg: "image/svg+xml", woff2: "font/woff2" };

/** Some browsers have no service workers, or none in a private window. */
export const canTry = () => Boolean(navigator.serviceWorker && globalThis.caches);

/** Make sure that the worker serves this page too. */
async function awake() {
  const { serviceWorker } = navigator;
  const { active } = await serviceWorker.ready;
  if (serviceWorker.controller) return;
  await new Promise((resolve) => { serviceWorker.addEventListener("controllerchange", resolve, { once: true }); active.postMessage("serve me"); });
}

/**
 * Store a desk's files and return its address. An older try with the same letters goes.
 *
 * @param {string} prefix the letters in front of the desk's home numbers
 * @param {Map<string, string|Uint8Array>} files path to content
 */
export async function tryDesk(prefix, files) {
  await navigator.serviceWorker.register(`${SITE}sw.js`);
  await awake();
  const folder = `${SITE}try/${prefix.toLowerCase()}/`;
  const shelf = await caches.open("desks-to-try");
  for (const { url } of await shelf.keys()) if (url.startsWith(folder)) await shelf.delete(url);
  await Promise.all([...files].map(([path, content]) => shelf.put(folder + path, new Response(content, { headers: { "content-type": `${TYPES[path.split(".").at(-1)] ?? "text/plain"}; charset=utf-8` } }))));
  return folder;
}

/** Before the page reads an address under try/, the worker has to be awake. */
export async function wakeFor(address) {
  if (address.startsWith(`${SITE}try/`) && canTry() && await navigator.serviceWorker.getRegistration(SITE)) await awake();
}
