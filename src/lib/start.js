// Brings in the many small files of a page all at once and then starts it. Otherwise a
// browser finds each of them in the one before, in eight rounds, and stops for good when the
// host loses one. Here every file is asked for up to three times (see get.js). The browser
// then takes the modules out of its own store. The page names its first module in data-page,
// and start.json, beside the page, lists what comes with it.

import { get, getJson } from "./get.js";

/** In milliseconds. After that the browser has to find the rest itself. */
const WITHIN = 8000;

const { page } = document.querySelector("script[data-page]").dataset;
const here = (name) => new URL(name, document.baseURI);
const everything = async () => {
  const names = (await getJson(here("start.json")))[page];
  return Promise.allSettled(names.map(async (name) => (await get(here(name), { priority: "low" })).arrayBuffer()));
};

await Promise.race([everything().catch(() => {}), new Promise((resolve) => { setTimeout(resolve, WITHIN); })]);
try { await import(here(page)); } catch (error) { dispatchEvent(new Event("file-lost")); throw error; }
