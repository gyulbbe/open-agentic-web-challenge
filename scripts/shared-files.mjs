// The files a site needs besides its own: shared modules, the agentic-web runtime, fonts
// and licences. The build, the command line kit and the "Make a desk" page all use this list.

import { cp, mkdir, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FILLED } from "../src/desk-kit/make-desk.js";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RUNTIME = "vendor/agentic-web/runtime";
const TEMPLATE = "src/desk-kit/template";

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

/** Fonts with their licences, and the runtime without the optional loop that we never load. */
async function commonFiles() {
  const files = [];
  for (const [name, faces] of FONTS) {
    const folder = packageFolder(name);
    for (const face of faces) files.push([path.join(folder, "files", `${face}.woff2`), `fonts/${face}.woff2`]);
    files.push([path.join(folder, "LICENSE"), `licenses/font-${path.basename(folder)}.txt`]);
  }
  for (const file of await allFiles(path.join(ROOT, RUNTIME))) {
    const name = path.relative(path.join(ROOT, RUNTIME), file).replaceAll("\\", "/");
    if (!/agent-runner|langchain/.test(name)) files.push([file, `runtime/${name}`]);
  }
  files.push([path.join(ROOT, "LICENSE"), "licenses/round-the-houses.txt"]);
  return files;
}

/** The shared modules that some modules import, directly or through others. */
async function importedModules(entries) {
  const seen = new Set();
  const open = [...entries];
  while (open.length) {
    const name = open.pop();
    if (seen.has(name) || name.startsWith("runtime/")) continue;
    seen.add(name);
    const text = await readFile(path.join(ROOT, name.startsWith("lib/") ? "src" : TEMPLATE, name), "utf8");
    for (const [, target] of text.matchAll(/(?:from|import)\s*\(?\s*"(\.[^"]+)"/g)) open.push(path.posix.join(path.posix.dirname(name), target));
  }
  return [...seen].filter((name) => name.startsWith("lib/"));
}

/**
 * Files as [from, to] pairs: `from` is a full path, `to` lies in the site's folder.
 * A desk gets its own page modules and only the shared modules that they use.
 */
export async function deskFiles() {
  const own = (await allFiles(path.join(ROOT, TEMPLATE))).map((file) => [file, path.relative(path.join(ROOT, TEMPLATE), file).replaceAll("\\", "/")]).filter(([, name]) => !FILLED.includes(name));
  const modules = await importedModules(own.map(([, name]) => name).filter((name) => name.endsWith(".js")));
  return [...own, ...modules.sort().map((name) => [path.join(ROOT, "src", name), name]), ...await commonFiles()];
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
