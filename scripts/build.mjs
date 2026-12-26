// Builds the five sites for one target:
//
//   node scripts/build.mjs [local|github|own]      into dist/<target>
//
// Then it runs the agentify-website skill's own build script over every site, so the files
// other agents read are checked by the same rules as everybody else's.

import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import path from "node:path";
import { buildCss } from "./css.mjs";
import { ROOT, copyFiles, deskFiles, neededBy, siteFiles } from "./shared-files.mjs";
import { DESKS, TARGETS, folderOf } from "./targets.mjs";
import { FILLED, makeDesk } from "../src/desk-kit/make-desk.js";
import { networkFiles } from "../src/desk-kit/network-files.js";
import { boardCard } from "../src/lib/town-story.js";
import { AgentNetwork, parseHocon, validateNetwork } from "../vendor/agentic-web/runtime/index.js";
import { parseExternalAgent } from "../vendor/agentic-web/runtime/kernel.js";
import { safeName } from "../vendor/agentic-web/runtime/runner.js";

const VENDOR = path.join(ROOT, "vendor/agentic-web");
const NETWORK = "round_the_houses";
/** The pages of the main site, each with what it reads at once besides the modules that it imports. */
const PAGES = {
  "js/main.js": ["site-actions.js", ...["desks", "cast", "swap-law", "readings", "town-numbers"].map((name) => `data/${name}.json`), "agent-manifest.json", `${NETWORK}.network.json`, "links.json"],
  "js/ring-page.js": [],
  "js/swap-day.js": ["data/town.json", "data/swap-day-best.json"],
  "js/make-a-desk.js": [],
};
const runtime = { parseHocon, AgentNetwork, validateNetwork };
const read = (file) => readFile(path.join(ROOT, file), "utf8").then((text) => text.replace(/\r\n/g, "\n"));
const readJson = async (file) => JSON.parse(await read(file));

class Build {
  constructor(target) {
    this.target = target;
    this.places = TARGETS[target];
    if (!this.places) throw new Error(`Unknown target ${target}. Use one of ${Object.keys(TARGETS).join(", ")}.`);
    this.out = path.join(ROOT, "dist", target);
  }

  static async write(folder, files) {
    for (const [name, text] of files) {
      const file = path.join(folder, name);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, text);
    }
  }

  /** The five sites in one circle, for the link at the foot of every page. */
  webring(name) {
    const all = [{ name: "Round the Houses", url: `${this.places.site}/` }, ...DESKS.map((desk) => ({ name: this.abouts[desk].name, url: `${this.places.desks[desk]}/` }))];
    const at = all.findIndex((one) => one.url === `${this.places.desks[name] || this.places.site}/`);
    return { prev: all.at(at - 1), next: all[(at + 1) % all.length], home: { name: "Saltmere", url: all[0].url } };
  }

  async desk(name) {
    const homes = name === "canal-quarter"
      ? (await readJson(`src/desks/${name}/cards.json`)).map((entry) => boardCard(entry))
      : await readJson(`src/desks/${name}/homes.json`);
    const flex = name === "canal-quarter" ? {} : await readJson(`src/desks/${name}/flex.json`);
    const made = makeDesk({
      about: this.abouts[name], homes, flex, template: this.template, bridgePage: this.bridgePage, runtime,
      ringCallers: name === "canal-quarter" ? [] : [new URL(this.places.site).origin],
      webring: this.webring(name),
    });
    if (made.problems.length) throw new Error(`${name}: ${made.problems.join(" ")}`);
    const folder = path.join(this.out, folderOf(this.target, name));
    await copyFiles(this.shared, folder);
    await Build.write(folder, made.files.set("style.css", this.css));
    return { folder, network: this.abouts[name].key };
  }

  async site() {
    const folder = path.join(this.out, folderOf(this.target, "site"));
    const network = NETWORK;
    const words = { site: this.places.site, origins: [...new Set(Object.values(this.places.desks).map((url) => new URL(url).origin))].map((origin) => `"${origin}"`).join(", ") };
    for (const name of DESKS) {
      const { key } = this.abouts[name];
      const url = `${this.places.desks[name]}/${key}`;
      words[`${key}_url`] = url;
      // The name under which a model sees this partner depends on the partner's address.
      words[`${key}_tool`] = safeName(parseExternalAgent(url, new URL(url).origin).agentName);
    }
    const plain = (text) => text.replace(/<<(\w+)>>/g, (mark, name) => words[name] ?? mark);
    const files = networkFiles({
      name: network, hocon: plain(await read("src/site/network.hocon")), manifest: JSON.parse(plain(await read("src/site/agent-manifest.json"))),
      bridgePage: this.bridgePage, bridgeModule: false, runtime,
    });
    const desks = Object.fromEntries(DESKS.map((name) => {
      const { key, name: label, short, prefix, kind, theme, areas, rules } = this.abouts[name];
      return [key, { key, name: label, short, prefix, kind, theme, areas, rules, url: `${this.places.desks[name]}/`, tool: words[`${key}_tool`], takesRings: name !== "canal-quarter" }];
    }));
    files.set("data/desks.json", `${JSON.stringify(desks, null, 2)}\n`);
    files.set("data/readings.json", await read("src/desks/canal-quarter/readings.json"));
    await copyFiles(await siteFiles(), folder);
    await cp(path.join(ROOT, "src/site"), folder, { recursive: true, filter: (file) => !/network\.hocon$|agent-manifest\.json$/.test(file) });
    await this.kitFiles(folder);
    await Build.write(folder, files.set("style.css", this.css));
    const needed = await Promise.all(Object.entries(PAGES).map(async ([page, others]) => [page, await neededBy(page, others, (name) => path.join(folder, name))]));
    await Build.write(folder, new Map([["start.json", JSON.stringify(Object.fromEntries(needed))]]));
    return { folder, network };
  }

  /** What the "Make a desk" page needs to pack a desk: the kit, and where its files lie on this site. */
  async kitFiles(folder) {
    await cp(path.join(ROOT, "src/desk-kit"), path.join(folder, "kit"), { recursive: true });
    const template = path.join(ROOT, "src/desk-kit/template");
    const files = this.shared.map(([from, to]) => [from.startsWith(template) ? `kit/template/${to}` : to, to]);
    await Build.write(folder, new Map([["kit/bridge.html", this.bridgePage], ["kit/files.json", `${JSON.stringify([...files, ["style.css", "style.css"]])}\n`]]));
  }

  /** Run the skill's build script with --check, which compares our files with its own. */
  static check({ folder, network }) {
    const args = [path.join(VENDOR, "scripts/build_network.mjs"), `${network}.hocon`, "--manifest", "agent-manifest.json", "--check"];
    return new Promise((resolve) => {
      const child = spawn(process.execPath, args, { cwd: folder });
      let text = "";
      child.stdout.on("data", (data) => { text += data; });
      child.stderr.on("data", (data) => { text += data; });
      child.on("close", (code) => resolve({ network, ok: code === 0, notes: text.split("\n").filter((line) => /^(ERROR|WARNING|FAILED)/.test(line) || code !== 0) }));
    });
  }

  async run() {
    await rm(this.out, { recursive: true, force: true });
    this.abouts = Object.fromEntries(await Promise.all(DESKS.map(async (name) => [name, await readJson(`src/desks/${name}/desk.json`)])));
    this.template = Object.fromEntries(await Promise.all(FILLED.map(async (name) => [name, await read(`src/desk-kit/template/${name}`)])));
    this.bridgePage = (await readFile(path.join(VENDOR, "templates/bridge/action-bridge.html"), "utf8")).replace(/\r\n/g, "\n");
    this.shared = await deskFiles();
    this.css = await buildCss(path.join(ROOT, "src/styles/style.css"), [path.join(ROOT, "src")]);
    const made = [await this.site()];
    for (const name of DESKS) made.push(await this.desk(name));
    const checks = await Promise.all(made.map(Build.check));
    for (const { network, ok, notes } of checks) console.log(`${ok ? "ok  " : "FAIL"} ${network}${notes.length ? `\n     ${notes.join("\n     ")}` : ""}`);
    if (checks.some((one) => !one.ok)) process.exitCode = 1;
    else console.log(`Built ${made.length} sites in dist/${this.target}.`);
  }
}

await new Build(process.argv[2] || "local").run();
