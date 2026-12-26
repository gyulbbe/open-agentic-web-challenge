// The one notebook of this page. The page and the agents' actions import the same one.

import { getJson } from "../lib/get.js";
import { Notebook } from "./notebook.js";

const load = (name) => getJson(new URL(`../data/${name}`, import.meta.url));

const [desks, cast, laws] = await Promise.all([load("desks.json"), load("cast.json"), load("swap-law.json")]);
const areas = Object.assign({}, ...Object.values(desks).map((desk) => desk.areas));

export const notebook = new Notebook({ desks, areas, cast, laws });
export { areas, desks, laws };
