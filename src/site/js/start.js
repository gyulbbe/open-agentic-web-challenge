// Brings in the hundred small files of this page all at once and then starts it. Otherwise a
// browser finds each of them in the one before, in eight rounds, and stops for good when the
// host loses one. Here every file is asked for up to three times (see get.js). The browser
// then takes the modules out of its own store.

import { get, getJson } from "../lib/get.js";

/** In milliseconds. After that the browser has to find the rest itself. */
const WITHIN = 8000;

const here = (name) => new URL(name, import.meta.url);
const everything = async () => Promise.allSettled((await getJson(here("start.json"))).map(async (name) => (await get(here(`../${name}`), { priority: "low" })).arrayBuffer()));

await Promise.race([everything().catch(() => {}), new Promise((resolve) => { setTimeout(resolve, WITHIN); })]);
try { await import("./main.js"); } catch (error) { dispatchEvent(new Event("file-lost")); throw error; }
