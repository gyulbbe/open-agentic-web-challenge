// Serves the five sites of the local build, each on a port of its own, so that they are as
// separate from each other as on five domains.
//
//   node scripts/serve.mjs            after npm run build:local, or both at once: npm run dev
//   PORT=5000 npm run dev             on five other ports

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ROOT } from "./shared-files.mjs";
import { DESKS, TARGETS, folderOf } from "./targets.mjs";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".hocon": "text/plain; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png",
};

function serve(name, address) {
  const root = path.join(ROOT, "dist/local", folderOf("local", name));
  const server = createServer(async (request, response) => {
    // The same open header that GitHub Pages sends, so other sites can read the files.
    const headers = { "access-control-allow-origin": "*", "cache-control": "no-cache" };
    try {
      let file = path.join(root, decodeURIComponent(new URL(request.url, address).pathname));
      if (file !== root && !file.startsWith(root + path.sep)) throw new Error("outside");
      if (!path.extname(file)) file = path.join(file, "index.html");
      const body = await readFile(file);
      response.writeHead(200, { ...headers, "content-type": TYPES[path.extname(file)] || "application/octet-stream" }).end(body);
    } catch {
      response.writeHead(404, { ...headers, "content-type": "text/plain; charset=utf-8" }).end("Not found");
    }
  });
  const { port } = new URL(address);
  server.on("error", ({ code, message }) => {
    console.error(code === "EADDRINUSE" ? `Port ${port} is taken by another program. Set PORT to the first of five free ports in a row, such as 5000, and run "npm run dev" again.` : `${name}: ${message}`);
    process.exit(1);
  });
  server.listen(Number(port), "127.0.0.1", () => console.log(`${name.padEnd(14)} ${address}/`));
}

serve("site", TARGETS.local.site);
for (const name of DESKS) serve(name, TARGETS.local.desks[name]);
