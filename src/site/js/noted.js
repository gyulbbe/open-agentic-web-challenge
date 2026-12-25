// What the assistant says after it has written a few facts on the visitor's card. Somebody who
// answers the page's questions one by one hears what was understood, not only that it was.

import { dayWords } from "../lib/dates.js";
import { count } from "../lib/numbers.js";
import { ANY_STAIRS, bedWords, readField } from "../lib/swap-card.js";

const flights = (n) => count(n, "flight of stairs", "flights of stairs");
const either = (yes, no) => (value) => (value ? yes : no);
/** "Two" fills in the fewest and the most bedrooms, so both are said together. */
const bedsNext = (_, { wants }) => bedWords(wants.bedsMin, wants.bedsMax);

/** Each fact in words, behind what it is about. */
const WORDS = {
  "Your home": {
    home_beds: (beds) => bedWords(beds),
    home_area: (area, card, areas) => areas[area],
    home_stairs: (stairs) => (stairs ? flights(stairs) : "no stairs"),
    home_lift: either("a lift", "no lift"),
    home_rent: (rent) => `£${rent} a month`,
    home_pets: either("pets allowed", "no pets allowed"),
    home_outdoor: (kind) => (kind === "none" ? "no outside space" : `a ${kind}`),
  },
  "Your next home": {
    want_beds_min: bedsNext,
    want_beds_max: bedsNext,
    want_areas: (slugs, card, areas) => slugs.map((slug) => areas[slug]).join(" or ") || "any area",
    want_stairs_max: (most) => (most >= ANY_STAIRS ? "any number of stairs" : most ? `${flights(most)} at most` : "no stairs"),
    want_lift_ok: either("a lift is fine", "no lift"),
    want_rent_max: (rent) => `up to £${rent} a month`,
    want_outdoor: either("a balcony or a garden", "outside space not needed"),
  },
  "The move": {
    people: (people) => (people === 1 ? "one person" : `${people} people`),
    want_pets: either("with a pet", "without a pet"),
    move_from: (day) => `from ${dayWords(day)}`,
    move_to: (day) => `until ${dayWords(day)}`,
  },
};

/** What these fields of a card say now, such as "Your home: 3 flights of stairs, no lift." */
export function noted(fields, card, areas) {
  return Object.entries(WORDS).map(([about, words]) => {
    const said = new Set(Object.keys(words).filter((field) => fields.includes(field)).map((field) => words[field](readField(card, field), card, areas)));
    return said.size ? `${about}: ${[...said].join(", ")}.` : "";
  }).filter(Boolean).join(" ");
}
