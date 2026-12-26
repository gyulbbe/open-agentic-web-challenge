// What is on the table now, as facts that an agent can answer from: the visitor's card, the
// rings, who said what, and what the landlord has. Short enough for a small model.

import { isHomeNumber } from "../lib/swap-card.js";
import { ringCode } from "../lib/ring-terms.js";

/** The landlords with their links. This says nothing about the visitor. */
export const doors = (notebook) => Object.values(notebook.desks).map((desk) => ({ landlord: desk.name, link: desk.url, homes: notebook.lists.get(desk.key)?.homes.length ?? "not asked yet" }));

/** In a mended ring: whose yes to the one before still counts, and who has to answer this one. */
const afterMending = (notebook, ring) => {
  const still = notebook.standing(ring);
  const named = (homes) => homes.map((id) => [notebook.nameOf(id) || id, ...(notebook.nameOf(id) && id !== notebook.card.id ? [`(${id})`] : [])].join(" "));
  if (!still.length) return {};
  const before = [...notebook.papers.answers.keys()];
  const left = before.filter((id) => !ring.homes.includes(id)).map((id) => `${notebook.papers.answers.get(id).name || "the household"} (${id})`);
  return { yes_still_counts: named(still), have_to_answer: named(ring.homes.filter((id) => !still.includes(id))), new_in_it: ring.homes.filter((id) => !before.includes(id)), no_longer_in_it: left };
};

/** How many homes would do for the visitor, and for how many households the visitor's own would. */
const suiting = ({ finder, card }) => {
  if (!finder?.card(card.id)) return {};
  const { sure, homes, open, takers } = finder.suiting(card.id);
  const [cheapest] = homes.filter(({ home }) => home.rent !== null).sort((one, other) => one.home.rent - other.home.rent);
  return { homes_that_suit: sure, ...(cheapest && { cheapest_that_suits: { home: cheapest.id, rent: cheapest.home.rent } }), homes_that_might: open, households_that_your_home_suits: takers };
};

/** How the visitor's rent compares with that of all other homes on the lists that have as many bedrooms. */
const rentsBeside = (notebook) => {
  const { beds, rent } = notebook.card.home;
  const rents = notebook.cards().slice(1).filter(({ home }) => home.beds === beds && home.rent !== null).map(({ home }) => home.rent);
  return rent === null || !rents.length ? {} : { rents_of_homes_your_size: { homes: rents.length, cheaper: rents.filter((one) => one < rent).length, from: Math.min(...rents), to: Math.max(...rents) } };
};

/** The rings on the table, short enough for a small model. Once everybody has signed one, that is the only one that counts. */
const ringReport = async (notebook) => {
  const signed = notebook.papers?.sealed || notebook.isHandedIn ? { said: "everybody in it has said yes" } : {};
  const rings = await Promise.all(notebook.talkedOf.slice(0, 3).map(async (ring) => ({ ring: await ringCode(ring), homes: ring.homes.length, moves: notebook.ringWords(ring), dates: `${ring.window.from ?? "any day"} to ${ring.window.to ?? "any day"}`, ...afterMending(notebook, ring), ...signed })));
  const aside = notebook.aside.map(({ code }) => code);
  const { talkedOf: [best], card } = notebook;
  if (best) rings[0].your_new_landlord = notebook.whoLets(best.moves.find(({ from }) => from === card.id)?.to);
  return { ...suiting(notebook), ...rentsBeside(notebook), possible_rings: notebook.talkedOf.length, ...(rings.length > 1 && { fewest_homes: Math.min(...notebook.talkedOf.map(({ homes }) => homes.length)) }), best_rings: rings, ...(aside.length ? { set_aside_by_the_visitor: aside } : {}) };
};

/** Who said what to the last ring, and who said no to one before. */
const answers = (notebook) => {
  const { papers, noes, isHandedIn } = notebook;
  if (!papers) return isHandedIn ? "Everybody in the ring that was handed in has said yes." : "Nobody has said yes or no yet, because no ring was put to anybody.";
  const before = noes.filter(({ home }) => !papers.answers.has(home)).map(({ home, name, says }) => ({ home, name, said: "no, to an earlier ring", words: says }));
  // A yes that was kept has no words of its own.
  return [...[...papers.answers].map(([home, one]) => ({ home, name: one.name || "not known yet", said: one.state, ...(one.kept ? { still_counts: "the same move on the same dates as before" } : { words: one.says }) })), ...before];
};

/** What a landlord said last, when somebody had a question for it. */
const lastQuestion = (notebook) => {
  const { desk, home, answer, asked, says } = notebook.answers.at(-1);
  return { last_question: { to: notebook.desks[desk]?.name ?? desk, about: home, ...(asked && { question: asked }), answer: answer.replace("_", " "), words: says } };
};

/** What goes to the visitor's landlord, once everybody has said yes. */
const PAPERS = "the home numbers, what each home is like, the moves with their dates, and the signatures, but no names";
const toHandIn = (notebook) => ({ to_hand_in: { to: notebook.landlord.name, gets: PAPERS, and_from_the_visitor: "The visitor types their name and tenancy number into that landlord's own window. They never reach this page." } });

/** What the visitor's landlord has, once a ring is handed in. */
const handedIn = async (notebook) => {
  const { name, code, reference, reply_by: day } = notebook.receipt;
  const now = notebook.isHandedIn ? { next: (await notebook.next()).say } : { out_of_date: "The visitor has changed their card since then, so they have to tell that landlord." };
  return { handed_in: { ring: code, to: name, reference, ...(day ? { answers_by: day } : {}), got: PAPERS, signatures: "That landlord's own window checked every signature again before it gave out the reference.", to_step_back: notebook.toStepBack, ...now } };
};

/** All of it, with up to four homes by number. */
export const tableFacts = async (notebook, homes = []) => ({
  visitor: { home: notebook.card.id, ...notebook.cardWords() },
  homes: homes.slice(0, 4).map((id) => String(id).trim().toUpperCase()).filter(isHomeNumber).map((id) => notebook.describeHome(id) || { home: id, is: "not on any list that came in" }),
  lists: doors(notebook),
  ...(notebook.finder || notebook.isHandedIn ? await ringReport(notebook) : {}),
  ...(notebook.answers.length ? lastQuestion(notebook) : {}),
  ...(notebook.receipt ? await handedIn(notebook) : notebook.papers?.sealed && notebook.landlord ? toHandIn(notebook) : {}),
  answers: answers(notebook),
});
