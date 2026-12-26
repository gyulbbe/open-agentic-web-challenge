// The files a site needs besides its own: shared modules, the agentic-web runtime, fonts
// and licences. The build, the command line kit and the "Make a desk" page all use this list.

import { cp, mkdir, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FILLED } from "../src/desk-kit/make-desk.js";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RUNTIME = "vendor/agentic-web/runtime";
const TEMPLATE = "src/desk-kit/template";
/** The runtime's optional loop. We never load it. */
const UNUSED = /agent-runner|langchain/;

const FONTS = [
  ["@fontsource/hammersmith-one", ["hammersmith-one-latin-400-normal"]],
  ["@fontsource/patrick-hand", ["patrick-hand-latin-400-normal", "patrick-hand-latin-ext-400-normal"]],
  ["@fontsource-variable/atkinson-hyperlegible-next", ["atkinson-hyperlegible-next-latin-wght-normal", "atkinson-hyperlegible-next-latin-ext-wght-normal"]],
  ["@fontsource-variable/atkinson-hyperlegible-mono", ["atkinson-hyperlegible-mono-latin-wght-normal"]],
];

/** Where an installed package lies, also when this project was itself installed as one. */
const packageFolder = (name) => path.dirname(fileURLToPath(import.meta.resolve(`${name}/package.json`)));

async function allFiles(folder) {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name));
}

/** Fonts with their licences, and the runtime. */
async function commonFiles() {
  const files = [];
  for (const [name, faces] of FONTS) {
    const folder = packageFolder(name);
    for (const face of faces) files.push([path.join(folder, "files", `${face}.woff2`), `fonts/${face}.woff2`]);
    files.push([path.join(folder, "LICENSE"), `licenses/font-${path.basename(folder)}.txt`]);
  }
  for (const file of await allFiles(path.join(ROOT, RUNTIME))) {
    const name = path.relative(path.join(ROOT, RUNTIME), file).replaceAll("\\", "/");
    if (!UNUSED.test(name)) files.push([file, `runtime/${name}`]);
  }
  files.push([path.join(ROOT, "LICENSE"), "licenses/round-the-houses.txt"]);
  return files;
}

/** Some modules with all that they import, directly or through others. `lies` says where to read one, or nothing for one to leave out. */
async function withImports(entries, lies) {
  const seen = new Set();
  const open = [...entries];
  while (open.length) {
    const name = open.pop();
    const file = !seen.has(name) && lies(name);
    if (!file) continue;
    seen.add(name);
    for (const [, target] of (await readFile(file, "utf8")).matchAll(/(?:from|import)\s*\(?\s*"(\.[^"]+)"/g)) open.push(path.posix.join(path.posix.dirname(name), target));
  }
  return [...seen];
}

/**
 * What lib/start.js brings in for a page, as start.json lists it: all modules that it imports,
 * those of the `others` that it loads later on, and the data among them as they are.
 */
export async function neededBy(page, others, lies) {
  const isModule = (name) => name.endsWith(".js");
  const modules = await withImports([page, ...others.filter(isModule)], (name) => !UNUSED.test(name) && lies(name));
  return [...modules.sort(), ...others.filter((name) => !isModule(name))];
}

/**
 * Files as [from, to] pairs: `from` is a full path, `to` lies in the site's folder.
 * A desk gets its own page modules and only the shared modules that they use.
 */
export async function deskFiles() {
  const own = (await allFiles(path.join(ROOT, TEMPLATE))).map((file) => [file, path.relative(path.join(ROOT, TEMPLATE), file).replaceAll("\\", "/")]).filter(([, name]) => !FILLED.includes(name));
  // No module imports these two. The page itself starts them.
  const modules = await withImports([...own.map(([, name]) => name).filter((name) => name.endsWith(".js")), "lib/again.js", "lib/start.js"], (name) => !name.startsWith("runtime/") && path.join(ROOT, name.startsWith("lib/") ? "src" : TEMPLATE, name));
  return [...own, ...modules.filter((name) => name.startsWith("lib/")).sort().map((name) => [path.join(ROOT, "src", name), name]), ...await commonFiles()];
}

/** The main site gets every shared module, because it also packs desks. */
export async function siteFiles() {
  const lib = path.join(ROOT, "src/lib");
  return [...(await allFiles(lib)).map((file) => [file, `lib/${path.relative(lib, file).replaceAll("\\", "/")}`]), ...await commonFiles()];
}

export async function copyFiles(files, folder) {
  for (const parent of new Set(files.map(([, to]) => path.dirname(path.join(folder, to))))) await mkdir(parent, { recursive: true });
  await Promise.all(files.map(([from, to]) => cp(from, path.join(folder, to))));
}
