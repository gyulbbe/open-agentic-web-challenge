// Which homes on a list fit a few simple wishes? A landlord's desk looks through its own list
// with this, and the main page through all the lists that have come in.

import { count, joined } from "./numbers.js";

/** Each wish: the fact on the card that it is about, whether somebody asked for it, what fits, and what a card leaves open that does not say. */
function asWishes({ beds, beds_min: least, no_steps, ground, lift, area, rent_max: most, pets, outside, garden, balcony }) {
  const spaces = [garden && "garden", balcony && "balcony"].filter(Boolean);
  return [
    ["beds", beds !== undefined, (value) => value === beds, "how many bedrooms there are"],
    ["beds", least !== undefined, (value) => value >= least, "how many bedrooms there are"],
    ["stairs", no_steps, (value) => value === 0, "how you get in"],
    ["stairs", ground, (value, home) => value === 0 && !home.lift, "how you get in"],
    ["stairs", lift, (value, home) => value === 0 && home.lift === true, "how you get in"],
    ["area", area, (value) => value === area, "where the home is"],
    ["rent", most !== undefined, (value) => value <= most, "what the rent is"],
    ["pets", pets, (value) => value, "whether pets are allowed"],
    ["outdoor", outside || spaces.length, (value) => (spaces.length ? spaces.includes(value) : value !== "none"), "what is outside"],
  ].filter(([, isAsked]) => isAsked);
}

/** The cheapest first. A card without a rent comes last. */
export const byRent = (a, b) => (a.home.rent ?? 1e9) - (b.home.rent ?? 1e9);

/**
 * The cards that fit, and those that leave it open: "not stated" is not the same as "no".
 *
 * @param {object[]} cards
 * @param {{beds?:number, beds_min?:number, no_steps?:boolean, ground?:boolean, lift?:boolean, area?:string, rent_max?:number, pets?:boolean, outside?:boolean, garden?:boolean, balcony?:boolean}} wanted
 *   `area` is the short word that stands on the cards. "No steps" may be a lift, and `ground` is a home at street level
 * @returns {{found:object[], unsure:object[], open:string}} `open` tells which cards leave what open, or nothing
 */
export function fitting(cards, wanted) {
  const wishes = asWishes(wanted);
  const open = ({ home }) => wishes.filter(([fact]) => home[fact] === null);
  const fits = cards.filter(({ home }) => wishes.every(([fact, , ok]) => home[fact] === null || ok(home[fact], home)));
  const found = fits.filter((card) => !open(card).length);
  const unsure = fits.filter((card) => open(card).length);
  const unsaid = [...new Set(unsure.flatMap(open).map(([, , , words]) => words))];
  const more = unsure.length > 8 ? ` and ${unsure.length - 8} more` : "";
  return { found, unsure, open: unsure.length ? `${count(unsure.length, found.length ? "more card" : "card")} may fit, but ${unsure.length === 1 ? "does" : "do"} not say ${joined(unsaid)}: ${unsure.slice(0, 8).map(({ id }) => id).join(", ")}${more}.` : "" };
}
