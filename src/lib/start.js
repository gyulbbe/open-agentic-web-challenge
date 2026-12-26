// Brings in the many small files of a page all at once and then starts it. Otherwise a
// browser finds each of them in the one before, round after round, and stops for good when
// the host loses one. Here every file is asked for up to three times (see get.js). The
// browser then takes the modules out of its own store. The page names its first module in
// data-page, and start.json, beside the page, lists what comes with it.

import { get, getJson } from "./get.js";

/** In milliseconds. After that the browser has to find the rest itself. */
const WITHIN = 8000;

const { page } = document.querySelector("script[data-page]").dataset;
const here = (name) => new URL(name, document.baseURI);
/** Bring in one file. Some web servers do not know what an .mjs file is, and no browser runs one that is not called a script. */
const bring = async (name) => {
  const response = await get(here(name), { priority: "low" });
  await response.arrayBuffer();
  return /\.mjs$/.test(name) && !/script/i.test(response.headers.get("content-type")) ? "wrong type" : "here";
};
const everything = async () => (await Promise.allSettled((await getJson(here("start.json")))[page].map(bring))).some(({ value }) => value === "wrong type");

const isWrong = await Promise.race([everything().catch(() => false), new Promise((resolve) => { setTimeout(resolve, WITHIN); })]);
// To load the page again would not help, so whoever has put it there hears what will.
if (isWrong) dispatchEvent(new CustomEvent("file-lost", { detail: "This web server sends .mjs files with the wrong type, so the page cannot start. It has to send them as text/javascript." }));
else try { await import(here(page)); } catch (error) { dispatchEvent(new CustomEvent("file-lost")); throw error; }
