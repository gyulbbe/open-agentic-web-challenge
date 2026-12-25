// Serves desks that were made on the "Make a desk" page from this browser's own storage, so
// that people can try one before it is on any web host. It answers for the folder try/ and
// leaves every other address alone.

const TRY = new URL("try/", self.registration.scope).href;
const GONE = "This desk was made in another browser, or its files have been cleared. Make it again on the Make a desk page.";

async function answer({ url }) {
  const path = url.replace(/[?#].*$/, "");
  const shelf = await caches.open("desks-to-try");
  return await shelf.match(path.endsWith("/") ? `${path}index.html` : path) ?? new Response(GONE, { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
// A page that was loaded past this worker, with Shift and Reload, asks to be served again.
self.addEventListener("message", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => { if (event.request.url.startsWith(TRY)) event.respondWith(answer(event.request)); });
