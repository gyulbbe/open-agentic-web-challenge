// Builds the style sheet with Tailwind's own compiler, in plain JavaScript. The Tailwind
// command line loads native add-ons with require(), which crashes Node 22.13 on Windows in
// a folder with letters such as Hangul in its path. This works there, and it needs no
// install scripts.

import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "tailwindcss";

/** Every word in a source file that could be a class name. Tailwind ignores the others. */
function candidates(text) {
  return text.match(/[^\s"'`<>{}=;]*[^\s"'`<>{}=;:.,]/g) || [];
}

async function* sources(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) yield* sources(file);
    else if (/\.(js|html)$/.test(entry.name)) yield file;
  }
}

/** Compile src/styles/style.css for the classes used in these folders. */
export async function buildCss(input, folders) {
  const compiler = await compile(await readFile(input, "utf8"), {
    base: path.dirname(input),
    loadStylesheet: async (id, base) => {
      const file = id === "tailwindcss" ? fileURLToPath(import.meta.resolve("tailwindcss/index.css")) : path.resolve(base, id);
      return { path: file, base: path.dirname(file), content: await readFile(file, "utf8") };
    },
  });
  const found = new Set();
  for (const folder of folders) for await (const file of sources(folder)) for (const word of candidates(await readFile(file, "utf8"))) found.add(word);
  // Comments and indentation are for people; the browser gets neither.
  return compiler.build([...found]).replace(/\/\*[^!][\s\S]*?\*\//g, "").replace(/\n\s+/g, "\n").replace(/\n{2,}/g, "\n");
}
