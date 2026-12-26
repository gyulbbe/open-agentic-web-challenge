// What a small model once filed for messages that nobody here had seen. This files the same
// answers again: once at its word, and once through the checks of the page as they are today.
// Neither a model nor a key is needed. The checks were improved with the messages of rounds 1 to
// 5 later, so there the second number shows what they catch, and not how well they do on new
// ones. The blind results stand in docs/MODELS.md.

import { readFileSync } from "node:fs";
import { FIELDS, parseValue, readField } from "../../src/lib/swap-card.js";
import { areas, open } from "./town.mjs";

const read = (file) => JSON.parse(readFileSync(new URL(`../../docs/evidence/unseen/${file}`, import.meta.url), "utf8"));
const { model, rounds } = read("recorded-4b.json");
export { model };

/** Lines that the page fills in by itself. */
const UNCOUNTED = ["home_number", "rooms_needed"];
const NOTHING = /^(?:none|n\/a|unknown|not (?:mentioned|given|specified|stated)\b.*)?$/i;
const plain = (value) => (Array.isArray(value) ? (value.length < Object.keys(areas).length ? [...value].sort().join(" ") : "any") : value === true ? "yes" : value === false ? "no" : /^[a-z]+(?: [a-z]+)+$/.test(value) ? value.split(" ").sort().join(" ") : String(value));
const given = (value) => value !== null && value !== undefined;

/** The facts of one call, as the page gets them. */
const factsOf = (call) => Object.entries(call).filter(([field]) => Object.hasOwn(FIELDS, field)).map(([field, [words, value]]) => ({ field, value, quote: words }));

/** A card that believes everything that the model files. */
class Believer {
  card = {};
  hear() {}
  file(call) {
    for (const { field, value } of factsOf(call)) {
      const read = NOTHING.test(String(value).trim()) && field !== "home_outdoor" ? undefined : parseValue(field, value, areas);
      if (given(read)) this.card[field] = read;
    }
  }
  read(field) { return this.card[field]; }
  get told() { return Object.keys(this.card); }
}

/** The card of the page, with all its checks. */
class Page {
  notebook = open();
  async hear(text) { this.notebook.hear(text); await this.notebook.stepForAgents(text, async () => ""); }
  file(call) {
    const [words, value] = call.not_areas ?? [];
    this.notebook.saveCard(factsOf(call), call.home_number ?? "", value ? { words, value } : undefined);
  }
  read(field) { return readField(this.notebook.card, field); }
  get told() { return this.notebook.facts.map(({ field }) => field); }
}

function mark(card, wanted, sheet) {
  for (const field of card.told) if (!Object.hasOwn(wanted, field) && !UNCOUNTED.includes(field) && !(field === "want_beds_max" && card.read(field) === card.read("want_beds_min"))) sheet.nobodySaid += 1;
  for (const [field, value] of Object.entries(wanted)) {
    const got = card.read(field);
    const slip = !given(got) ? "missed" : plain(got) === plain(value) ? "right" : "wrong";
    sheet[slip] += 1;
    if (slip === "wrong") sheet.slips.push(`${field} is ${plain(got)}, not ${plain(value)}`);
  }
}

/** Files all that the model wrote on its first run of a round. `Card` is how. */
async function play(Card, { round, people, talks }) {
  const messages = read(`round-${round}.json`);
  const sheet = { right: 0, wrong: 0, missed: 0, nobodySaid: 0, slips: [] };
  for (const [at, { says, facts }] of messages.people.entries()) {
    const card = new Card();
    await card.hear(says);
    for (const call of people[at]) card.file(call);
    mark(card, facts, sheet);
  }
  for (const [at, talk] of messages.talks.entries()) {
    const card = new Card();
    for (const [step, calls] of talks[at]) {
      await card.hear(step === "first" ? talk.first : /^then \d$/.test(step) ? talk.then[step.at(-1) - 1] : talk.answers[step]);
      for (const call of calls) card.file(call);
    }
    mark(card, talk.card, sheet);
  }
  return sheet;
}

/** Both ways for all rounds, one after the other. */
export async function replay() {
  const all = [];
  for (const round of rounds) all.push({ round: round.round, page: round.page, cards: round.people.length + round.talks.length, believed: await play(Believer, round), checked: await play(Page, round) });
  return all;
}
