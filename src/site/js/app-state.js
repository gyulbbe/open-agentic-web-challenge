// The one notebook of this page. The page and the agents' actions import the same one.

import { Notebook } from "./notebook.js";

const load = async (name) => {
  const response = await fetch(new URL(`../data/${name}`, import.meta.url));
  if (!response.ok) throw new Error(`${name} answered ${response.status}.`);
  return response.json();
};

const [desks, cast, laws] = await Promise.all([load("desks.json"), load("cast.json"), load("swap-law.json")]);
const areas = Object.assign({}, ...Object.values(desks).map((desk) => desk.areas));

export const notebook = new Notebook({ desks, areas, cast });
export { areas, desks, laws };
