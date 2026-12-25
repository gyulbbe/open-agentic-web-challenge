// Serves desks that were made on the "Make a desk" page from this browser's own storage, so
// that people can try one before it is on any web host. It answers for the folder try/ and
// leaves every other address alone.

const TRY = new URL("try/", self.registration.scope).href;
const GONE = "This desk was made in another browser, or its files have been cleared. Make it again on the Make a desk page.";
const shelves = () => caches.open("desks-to-try");

async function answer({ url }) {
  const path = url.replace(/[?#].*$/, "");
  const shelf = await shelves();
  return await shelf.match(path.endsWith("/") ? `${path}index.html` : path) ?? new Response(GONE, { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
}

/** Put a desk's files on the shelf. An older try with the same letters goes. */
async function store(folder, files) {
  if (!folder.startsWith(TRY)) return;
  const shelf = await shelves();
  for (const { url } of await shelf.keys()) if (url.startsWith(folder)) await shelf.delete(url);
  await Promise.all(files.map(([path, type, content]) => shelf.put(folder + path, new Response(content, { headers: { "content-type": type } }))));
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
// Every message asks to be served, as a page does that was loaded past this worker, with Shift
// and Reload. A desk's files come along the same way. The worker stores them itself, because
// in WebKit it does not find what the page has stored.
self.addEventListener("message", (event) => event.waitUntil((async () => {
  const { folder, files } = event.data;
  await self.clients.claim();
  if (files) await store(folder, files);
  event.ports[0]?.postMessage("done");
})()));
self.addEventListener("fetch", (event) => { if (event.request.url.startsWith(TRY)) event.respondWith(answer(event.request)); });
