// How many households could find a swap? A landlord can ask this about a spreadsheet before
// anything is published. The numbers about Saltmere come from the same count.

import { MAX_RING, RingFinder } from "./ring-finder.js";
import { copyCard } from "./swap-card.js";

/**
 * Put the lists of several desks together. Each desk has short words of its own for its
 * areas, so what counts here is the area's name.
 *
 * @param {{key:string, areas:Record<string,string>, rules:object, homes:object[]}[]} desks
 * @returns {{cards:object[], rules:Record<string,object>}}
 */
export function joinLists(desks) {
  const taken = new Set();
  const cards = desks.flatMap(({ key, areas, homes }) => {
    const place = (slug) => areas[slug]?.trim().toLowerCase() ?? slug;
    return homes.filter(({ id }) => !taken.has(id) && taken.add(id)).map((home) => {
      const card = copyCard(home);
      card.desk = key;
      card.home.area = place(card.home.area);
      card.wants.areas = card.wants.areas?.map(place) ?? null;
      return card;
    });
  });
  return { cards, rules: Object.fromEntries(desks.map(({ key, rules }) => [key, rules])) };
}

/**
 * Count the households that a swap reaches, each one as if nobody else were moving.
 *
 * @param {{cards:object[], rules:Record<string,object>}} lists every household that takes part
 * @param {string} [desk] count only this desk's households. The others still take part
 * @returns {{households:number, upTo:Record<number, number>}} `upTo[3]` counts those with a ring of two or three homes
 */
export function countSwaps({ cards, rules }, desk) {
  const finder = new RingFinder(cards, rules);
  const counted = desk ? cards.filter((card) => card.desk === desk) : cards;
  // The finder looks for the shortest rings first, so one ring is enough.
  const smallest = counted.map(({ id }) => finder.rings(id, { limit: 1 })[0]?.homes.length ?? Infinity);
  const upTo = {};
  for (let homes = 2; homes <= MAX_RING; homes += 1) upTo[homes] = smallest.filter((size) => size <= homes).length;
  return { households: counted.length, upTo };
}
