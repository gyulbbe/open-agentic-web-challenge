// How many households could find a swap? A landlord can ask this about a spreadsheet before
// anything is published. The numbers about Saltmere come from the same count.

import { areaKey } from "./areas.js";
import { count } from "./numbers.js";
import { MAX_RING, RingFinder } from "./ring-finder.js";
import { copyCard, FIELDS, LONGEST_LIST, openQuestions } from "./swap-card.js";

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
    const place = (slug) => (areas[slug] ? areaKey(areas[slug]) : slug);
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
 * Which homes can join no ring yet, because their cards leave open what every match needs, and
 * what that is. The most frequent gap comes first. Then the households that may or may not take
 * a lift. "" when nothing of that is open.
 */
export function gapWords(homes) {
  const open = homes.map((card) => openQuestions(card)).filter(({ length }) => length);
  const times = new Map();
  for (const { field } of open.flat()) times.set(field, (times.get(field) ?? 0) + 1);
  const names = [...times].sort(([, a], [, b]) => b - a).map(([field]) => `${FIELDS[field].label.toLowerCase()} (${field})`);
  const cards = (n) => (n === 1 ? "its card does" : "their cards do");
  const lifts = homes.filter(({ wants }) => wants.stairsMax === 0 && wants.liftOk === null).length;
  return [
    open.length ? `${count(open.length, "home")} can join no ring yet, because ${cards(open.length)} not say: ${names.join("; ")}.` : "",
    lifts ? `${count(lifts, "household")} can take no stairs, and ${cards(lifts)} not say whether a lift would do (want_lift_ok). Until then, homes with a lift are left out for ${lifts === 1 ? "it" : "them"}.` : "",
  ].filter(Boolean).join(" ");
}

/** What a landlord with a very long list should know. "" when every home on it will be found. */
export const lengthWords = ({ length }) => (length > LONGEST_LIST ? `A page that asks for this list looks through its first ${count(LONGEST_LIST, "home")} only. Make one desk for each area, so that the other ${count(length - LONGEST_LIST, "home")} can be found too.` : "");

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
