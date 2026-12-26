// Many of the known questions bring their answer along, in data/known-questions.json. Where it
// needs something from the table, its text has a place for it, such as {move}.

import { count } from "../lib/numbers.js";
import { movesOf, rents, theirNames } from "./ring-talk.js";

const homesOn = (lists) => lists.reduce((sum, { homes }) => sum + (Number.isInteger(homes) ? homes : 0), 0);

/** What goes into each place, or "" when the table does not have it yet. */
const PLACES = {
  /** What has happened so far. */
  recap: ({ handed_in: one, best_rings: [best] = [], answers, lists, visitor: { is } }) => {
    const [no] = theirNames({ answers }).filter(({ said }) => said === "no");
    const all = homesOn(lists);
    if (one) return `${one.to} has your ring, under ${one.reference}.${best ? ` ${movesOf(best)}` : ""}`;
    if (best?.said) return `Everybody has said yes to one ring. ${movesOf(best)}`;
    if (best) return `${best.yes_still_counts ? "After the no there is a new ring, and nearly everything stays as it was" : "One ring comes first"}. ${movesOf(best)}`;
    if (no) return `${no.name} said no, so that ring is over. Everybody keeps the home they have, and I look for another one.`;
    if (all) return `Your card is filled in, and ${count(all, "home")} are on the lists that came in. No ring closes yet.`;
    return /\d|studio/.test(is) ? "Your card is filled in. No landlord has been asked for its list yet." : "We are at the very beginning: I know nothing about your home yet.";
  },
  /** The visitor's own move in the best ring. */
  move: ({ best_rings: [best] = [] }) => (best ? `${/^You would get [^.]+/.exec(best.moves)[0]}.` : ""),
  /** All moves of the best ring. */
  moves: ({ best_rings: [best] = [] }) => (best ? movesOf(best) : ""),
  /** The rent now and the one after the move. */
  rent: (facts) => (facts.best_rings?.length ? rents(facts) : "That depends on the ring. You would pay the rent of the home that you move into, and as soon as there is a ring, I can say how much that is."),
  /** What becomes of a ring to which somebody has said no. */
  mend: ({ answers, best_rings: [best] = [] }) => (!theirNames({ answers }).some(({ said }) => said === "no") ? "" : best ? `That is done: there is a new ring, and nearly everything stays as it was. ${movesOf(best)}` : "That is what I try next: I look for a ring that keeps as many of the moves as possible, so that few people have to be asked again."),
  /** How many homes would do for the visitor, and for how many households the visitor's own would. */
  suits: ({ homes_that_suit: sure, homes_that_might: open, households_that_your_home_suits: takers, lists }) => {
    if (sure === undefined) return "";
    return `By what the cards say, ${count(sure, "home")} of the ${homesOn(lists)} would suit you for sure${open ? `, and ${count(open, "more", "more")} might: their cards or notes leave something open` : ""}. Your own home would suit ${count(takers, "household")}. But a home here only gets free when its household finds another one. So I look for rings.`;
  },
};

/** An answer with its places filled in, or "" when the table lacks one of them. */
export function filled(text, facts) {
  let isWhole = true;
  const full = text.replace(/\{(\w+)\}/g, (_, place) => {
    const words = PLACES[place](facts);
    isWhole &&= words !== "";
    return words;
  });
  return isWhole ? full : "";
}
