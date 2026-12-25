// Finds rings of homes: household A moves into B's home, B into C's, and C into A's.
//
// Everything here is ordinary, tested code. No agent decides whether a ring closes. The
// module has no imports from the page, so it runs in a browser, in a worker and in Node.

import { SOFT_TOPICS, copyCard } from "./swap-card.js";

/** A ring needs this many days in which everybody can move. */
export const MIN_SHARED_DAYS = 14;

/** Rings longer than this fall apart too easily to be worth suggesting. */
export const MAX_RING = 5;

/** How likely a fact that nobody has read yet is to turn out right. Only used for ranking. */
const GUESS = 0.75;

const DAY = 86_400_000;
const OPEN_START = "0000-01-01";
const OPEN_END = "9999-12-31";

/**
 * The four states of a ring, best first.
 *
 * - ready: every move is fine on paper.
 * - nearly: one household would have to bend on one thing, and somebody can be asked.
 * - unread: it hangs on a note that nobody has read yet.
 * - unclear: everything has been read, and a fact is still missing.
 */
export const STATES = ["ready", "nearly", "unread", "unclear"];
const STATE_ORDER = { ready: 0, nearly: 1, unread: 2, unclear: 3 };

/** The kinds of move that each state of ring may use. */
const KINDS = {
  ready: ["ready"],
  nearly: ["ready", "nearly"],
  unread: ["ready", "unread", "unclear"],
  unclear: ["ready", "unclear"],
};

/**
 * Check one move, topic by topic: would `mover` take `target`'s home, and would its
 * landlord take them?
 *
 * `ok` is true, false or null. Null means a fact is missing on either side, and it is
 * never counted as a yes.
 *
 * @param mover the card of the household that would move
 * @param target the card of the home it would move into
 * @param rules the target landlord's rules: {spareRooms, perRoom, stepFreeForNeed}
 * @returns {{topic:string, ok:boolean|null, need:*, offer:*, gap?:object}[]}
 */
export function checkMove(mover, target, rules = {}) {
  const { wants, household } = mover;
  const { home } = target;
  const checks = [];
  const add = (topic, ok, need, offer, gap) => checks.push(gap && ok === false ? { topic, ok, need, offer, gap } : { topic, ok, need, offer });

  const low = wants.bedsMin ?? wants.bedsMax;
  const high = wants.bedsMax ?? wants.bedsMin;
  if (home.beds === null || low === null) add("beds", null, [low, high], home.beds);
  else {
    const ok = home.beds >= low && home.beds <= high;
    // One bedroom more or fewer than hoped for is worth a question. Two is not.
    const near = home.beds === high + 1 || home.beds === low - 1;
    add("beds", ok, [low, high], home.beds, near ? { beds: home.beds } : undefined);
  }

  if (home.stairs === null || wants.stairsMax === null) {
    add("stairs", home.stairs === 0 && !home.lift ? true : null, wants, { stairs: home.stairs, lift: home.lift });
  } else {
    const liftFine = !home.lift || wants.liftOk !== false;
    const ok = home.stairs <= wants.stairsMax && liftFine;
    const near = home.stairs <= wants.stairsMax + 1;
    add("stairs", ok, { stairsMax: wants.stairsMax, liftOk: wants.liftOk }, { stairs: home.stairs, lift: home.lift },
      near ? { stairs: home.stairs, lift: Boolean(home.lift) } : undefined);
  }

  if (home.area === null || wants.areas === null) add("area", null, wants.areas, home.area);
  else add("area", !wants.areas.length || wants.areas.includes(home.area), wants.areas, home.area, { area: home.area });

  if (home.rent === null || wants.rentMax === null) add("rent", null, wants.rentMax, home.rent);
  else {
    const over = home.rent - wants.rentMax;
    add("rent", over <= 0, wants.rentMax, home.rent, over <= 60 ? { rent: home.rent } : undefined);
  }

  if (!wants.pets) add("pets", true, false, home.pets);
  else add("pets", home.pets, true, home.pets, { pets: false });

  if (!wants.outdoor) add("outdoor", true, false, home.outdoor);
  else add("outdoor", home.outdoor === null ? null : home.outdoor !== "none", true, home.outdoor, { outdoor: "none" });

  add("rules", ...houseRules(mover, home, rules));
  return checks;
}

/** What a landlord's rules for a swap usually are, in numbers. */
const USUAL = { spareRooms: 1, perRoom: 2, stepFreeForNeed: false };
const whole = (value, low, high, usual) => (Number.isInteger(value) && value >= low && value <= high ? value : usual);

/** A stranger's rules. Whatever does not have the right shape gets the usual value. */
export const checkRules = (rules) => ({ spareRooms: whole(rules?.spareRooms, 0, 8, USUAL.spareRooms), perRoom: whole(rules?.perRoom, 1, 8, USUAL.perRoom), stepFreeForNeed: rules?.stepFreeForNeed === true });

/** Would the landlord of this home accept this household? Null when nobody stated enough. */
function houseRules(mover, home, rules) {
  const { people, rooms } = mover.household;
  const limits = { ...USUAL, ...rules };
  const { spareRooms, perRoom, stepFreeForNeed } = limits;
  if (home.beds === null) return [null, { people, rooms }, limits];
  // Some landlords keep homes with no steps for people who cannot manage steps.
  if (stepFreeForNeed && home.stairs === 0 && !home.lift && mover.wants.stairsMax > 0) return [false, { people, rooms }, limits];
  if (people !== null && people > home.beds * perRoom) return [false, { people, rooms }, limits];
  if (rooms !== null && home.beds - rooms > spareRooms) return [false, { people, rooms }, limits];
  if (rooms !== null && rooms > home.beds) return [false, { people, rooms }, limits];
  return [people === null && rooms === null ? null : true, { people, rooms }, limits];
}

/**
 * How well a move suits the household, from 0 to 1. It only ranks moves that already
 * pass, so it never turns a no into a yes.
 */
export function scoreMove(mover, target) {
  const { wants } = mover;
  const { home } = target;
  let score = 1;
  if (wants.areas?.length > 1 && home.area) score -= Math.min(0.2, 0.08 * Math.max(0, wants.areas.indexOf(home.area)));
  if (wants.rentMax && home.rent) score -= 0.18 * Math.min(1, home.rent / wants.rentMax);
  if (home.stairs) score -= 0.05 * Math.min(4, home.stairs);
  if (home.lift && wants.stairsMax === 0) score -= 0.03;
  if (!wants.outdoor && home.outdoor && home.outdoor !== "none") score += 0.04;
  const low = wants.bedsMin ?? wants.bedsMax;
  if (low !== null && home.beds !== null && home.beds > low) score -= 0.03;
  return Math.max(0, Math.min(1, score));
}

function later(a, b) { return a > b ? a : b; }
function earlier(a, b) { return a < b ? a : b; }

/** Days from the first date to the last, counting both. */
export function daysBetween(from, to) {
  if (from <= OPEN_START || to >= OPEN_END) return Infinity;
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY) + 1;
}

/** The days in which every one of these households could move. */
export function sharedWindow(cards) {
  let from = OPEN_START;
  let to = OPEN_END;
  for (const card of cards) {
    from = later(from, card.from ?? OPEN_START);
    to = earlier(to, card.to ?? OPEN_END);
  }
  const days = from > to ? 0 : daysBetween(from, to);
  return { from: from === OPEN_START ? null : from, to: to === OPEN_END ? null : to, days };
}

/**
 * A town of cards that can be searched for rings. Build it once per set of cards. Moves
 * are worked out for one mover at a time, when a search first needs them.
 */
export class RingFinder {
  /**
   * @param {object[]} cards the swap cards of every household, the visitor's included
   * @param {Record<string,object>} rules each desk's house rules, by desk key
   * @param {{answerers?: Set<string>, unread?: Set<string>}} context `answerers` lists the
   *   desks that answer questions, `unread` the cards with a note nobody has read yet
   */
  constructor(cards, rules = {}, { answerers = new Set(), unread = new Set() } = {}) {
    this.cards = cards;
    this.rules = Object.fromEntries(Object.entries(rules).map(([desk, own]) => [desk, checkRules(own)]));
    this.answerers = answerers;
    this.unread = unread;
    this.index = new Map(cards.map((card, i) => [card.id, i]));
    this.moves = new Array(cards.length);
  }

  /** The card with this id, or undefined. */
  card(id) {
    return this.cards[this.index.get(id)];
  }

  /**
   * Every home household `i` could move to, with the state each move is in (STATES). A
   * move with two things wrong, or one that nobody can be asked about, is left out.
   */
  movesOf(i) {
    if (this.moves[i]) return this.moves[i];
    const mover = this.cards[i];
    const found = [];
    for (let j = 0; j < this.cards.length; j += 1) {
      if (i === j) continue;
      const target = this.cards[j];
      const window = sharedWindow([mover, target]);
      if (window.days < MIN_SHARED_DAYS) continue;
      const checks = checkMove(mover, target, this.rules[target.desk]);
      let wrong = null;
      let wrongs = 0;
      let missing = 0;
      for (const check of checks) {
        if (check.ok === false) { wrongs += 1; wrong = check; }
        if (check.ok === null) missing += 1;
      }
      if (wrongs > 1) continue;
      if (wrongs === 1) {
        if (!missing && wrong.gap && SOFT_TOPICS.includes(wrong.topic) && this.canAsk(mover, wrong.topic)) {
          found.push({ to: j, kind: "nearly", checks, wrong, score: scoreMove(mover, target) });
        }
      } else if (missing) {
        const kind = this.unread.has(mover.id) || this.unread.has(target.id) ? "unread" : "unclear";
        found.push({ to: j, kind, checks, missing, score: scoreMove(mover, target) });
      } else {
        found.push({ to: j, kind: "ready", checks, score: scoreMove(mover, target) });
      }
    }
    this.moves[i] = found;
    return found;
  }

  /** Can anybody be asked whether this household would bend on this topic? */
  canAsk(card, topic) {
    if (card.mine) return true;
    return this.answerers.has(card.desk) && (card.ask || []).includes(topic);
  }

  /**
   * Find the rings of one state that pass through one household.
   *
   * It looks for two-way swaps first, then rings of three, and so on, so a limit only
   * ever cuts off the longest rings.
   *
   * @param {string} id the household every ring must include
   * @param {{state?:string, max?:number, limit?:number, without?:Set<string>}} options
   * @returns {object[]} the rings, best first
   */
  rings(id, { state = "ready", max = MAX_RING, limit = 2000, without = new Set() } = {}) {
    const start = this.index.get(id);
    if (start === undefined) return [];
    const kinds = KINDS[state];
    const reach = this.stepsHome(start, max, without, kinds);
    // Once the one "nearly" move is used up, only plain moves can lead home.
    const reachPlain = state === "nearly" ? this.stepsHome(start, max, without, ["ready"]) : reach;
    const rings = [];
    const path = [start];
    const steps = [];
    let length = 2;
    const walk = (kind, from, to) => {
      for (const move of this.movesOf(path.at(-1))) {
        if (rings.length >= limit) return;
        const next = kinds.includes(move.kind) && joinKinds(kind, move.kind);
        if (!next) continue;
        if (path.length === length) {
          if (move.to === start && next === state) rings.push(this.describe(path, [...steps, move], state));
          continue;
        }
        const left = next === "nearly" ? reachPlain : reach;
        if ((left.get(move.to) ?? Infinity) > length - path.length || path.includes(move.to)) continue;
        const card = this.cards[move.to];
        if (without.has(card.id)) continue;
        const newFrom = later(from, card.from ?? OPEN_START);
        const newTo = earlier(to, card.to ?? OPEN_END);
        if (newFrom > newTo || daysBetween(newFrom, newTo) < MIN_SHARED_DAYS) continue;
        path.push(move.to);
        steps.push(move);
        walk(next, newFrom, newTo);
        path.pop();
        steps.pop();
      }
    };
    const me = this.cards[start];
    for (; length <= max && rings.length < limit; length += 1) walk("ready", me.from ?? OPEN_START, me.to ?? OPEN_END);
    return rings.sort(betterRing);
  }

  /** How many moves each household is away from the start, going round the right way. */
  stepsHome(start, max, without, kinds) {
    const into = new Map();
    for (let i = 0; i < this.cards.length; i += 1) {
      if (without.has(this.cards[i].id)) continue;
      for (const move of this.movesOf(i)) {
        if (!kinds.includes(move.kind)) continue;
        if (!into.has(move.to)) into.set(move.to, []);
        into.get(move.to).push(i);
      }
    }
    const steps = new Map([[start, 0]]);
    let edge = [start];
    for (let depth = 1; depth < max && edge.length; depth += 1) {
      const next = [];
      for (const node of edge) {
        for (const from of into.get(node) || []) {
          if (steps.has(from)) continue;
          steps.set(from, depth);
          next.push(from);
        }
      }
      edge = next;
    }
    return steps;
  }

  /** Turn a closed path into the plain record the page, the agents and the tests share. */
  describe(path, steps, state) {
    const cards = path.map((i) => this.cards[i]);
    const moves = steps.map((step, n) => {
      const move = { from: cards[n].id, to: this.cards[step.to].id, kind: step.kind, score: round(step.score) };
      if (step.wrong) move.wrong = { topic: step.wrong.topic, need: step.wrong.need, offer: step.wrong.offer, gap: step.wrong.gap };
      if (step.missing) move.missing = step.checks.filter((check) => check.ok === null).map((check) => check.topic);
      return move;
    });
    const ring = {
      id: ringId(cards.map((card) => card.id)),
      state,
      homes: cards.map((card) => card.id),
      moves,
      window: sharedWindow(cards),
      // The ring most likely to close is the one whose least lucky household is happiest.
      worst: round(Math.min(...steps.map((step) => step.score))),
    };
    if (state === "unread") ring.toRead = ring.homes.filter((id) => this.unread.has(id));
    if (state === "nearly") {
      const move = moves.find((one) => one.wrong);
      ring.question = { home: move.from, about: move.to, ...move.wrong, desk: this.card(move.from).desk };
    }
    return ring;
  }

  /**
   * The notes most worth reading for this household: the ones that stand between it and
   * the rings most likely to close. Every fact still missing makes a ring less likely, so
   * a ring that hangs on one note beats a prettier ring that hangs on three.
   *
   * @returns {{id:string, ring:object, chance:number}[]} each note with its likeliest ring
   */
  notesToRead(id, { most = 6, max = 4, without = new Set() } = {}) {
    const best = new Map();
    for (const ring of this.rings(id, { state: "unread", max, limit: 20_000, without })) {
      const missing = ring.moves.reduce((sum, move) => sum + (move.missing?.length || 0), 0);
      const value = ring.worst * GUESS ** missing;
      for (const home of ring.toRead) {
        if (value > (best.get(home)?.chance ?? -Infinity)) best.set(home, { id: home, ring, chance: round(value) });
      }
    }
    return [...best.values()].sort((a, b) => b.chance - a.chance || (a.id < b.id ? -1 : 1)).slice(0, most);
  }

  /**
   * What would open up if the visitor gave a little: each small softening of their own
   * needs, with the number of closed rings it would add. When none of them closes a ring
   * on what is known, they are the ones that make a note worth reading, with the number of
   * those `notes`. `without` are homes whose household has already said no.
   */
  ifYouGave(id, { max = MAX_RING, areas = {}, without = new Set() } = {}) {
    const mine = this.card(id);
    const ideas = [...softenings(mine, Object.keys(areas))].map(({ change, ...idea }) => {
      const card = copyCard(mine);
      change(card);
      const finder = new RingFinder(this.cards.map((one) => (one.id === id ? card : one)), this.rules, this);
      // Other households' moves out are the same, except into this home, which did not change.
      finder.moves = this.moves.slice();
      finder.moves[this.index.get(id)] = undefined;
      return { idea, finder };
    });
    const before = this.rings(id, { max, without }).length;
    const opening = ideas.map(({ idea, finder }) => { const rings = finder.rings(id, { max, without }).length; return { ...idea, rings, more: rings - before }; }).filter(({ more }) => more > 0);
    if (opening.length) return opening.sort((a, b) => b.more - a.more);
    const notes = (finder) => finder.notesToRead(id, { most: Infinity, without }).length;
    const waiting = notes(this);
    return ideas.map(({ idea, finder }) => ({ ...idea, rings: before, more: 0, notes: notes(finder) })).filter((one) => one.notes > waiting).sort((a, b) => b.notes - a.notes);
  }

  /**
   * Mend a ring after somebody drops out: rings through the same visitor without the
   * people who said no, those that keep the most yeses first. A yes is kept when that
   * household would still make exactly the same move.
   */
  mend(ring, gone, options = {}) {
    const start = ring.homes[0];
    const kept = new Set(ring.moves.map((move) => `${move.from}>${move.to}`));
    const without = new Set(gone);
    const rings = [
      ...this.rings(start, { ...options, state: "ready", without }),
      ...this.rings(start, { max: 4, ...options, state: "nearly", without }),
    ];
    for (const one of rings) one.kept = one.moves.filter((move) => kept.has(`${move.from}>${move.to}`)).length;
    return rings.sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state] || b.kept - a.kept || betterRing(a, b));
  }
}

/** The state of a ring after one more move, or null when the two kinds cannot be mixed. */
function joinKinds(ring, move) {
  if (move === "ready") return ring;
  if (ring === "ready" || ring === move) return ring === "nearly" ? null : move;
  if (ring === "nearly" || move === "nearly") return null;
  return "unread";
}

/** Sort order: closed rings first, then the happiest least-lucky household, then short. */
export function betterRing(a, b) {
  return STATE_ORDER[a.state] - STATE_ORDER[b.state]
    || (b.worst - 0.03 * b.homes.length) - (a.worst - 0.03 * a.homes.length)
    || a.homes.length - b.homes.length
    || (a.id < b.id ? -1 : 1);
}

/** The same ring has one id, whichever household you start reading from. */
export function ringId(homes) {
  let first = 0;
  for (let i = 1; i < homes.length; i += 1) if (homes[i] < homes[first]) first = i;
  return [...homes.slice(first), ...homes.slice(0, first)].join(">");
}

function round(number) {
  return Math.round(number * 1000) / 1000;
}

/** The small steps a household could take towards the others, one at a time. */
function* softenings(card, areas) {
  const { wants } = card;
  if (wants.stairsMax === 0 && wants.liftOk === false) {
    yield { key: "lift", topic: "stairs", value: "lift", change: (c) => { c.wants.liftOk = true; } };
  }
  if (wants.stairsMax !== null && wants.stairsMax < 4) {
    yield { key: "stairs", topic: "stairs", value: wants.stairsMax + 1, change: (c) => { c.wants.stairsMax += 1; } };
  }
  if (wants.rentMax !== null) {
    yield { key: "rent", topic: "rent", value: wants.rentMax + 40, change: (c) => { c.wants.rentMax += 40; } };
  }
  if (wants.areas?.length) {
    for (const area of areas) {
      if (!wants.areas.includes(area)) yield { key: `area:${area}`, topic: "area", value: area, change: (c) => { c.wants.areas.push(area); } };
    }
  }
  if (wants.outdoor) yield { key: "outdoor", topic: "outdoor", value: false, change: (c) => { c.wants.outdoor = false; } };
  if (wants.bedsMax !== null) yield { key: "beds", topic: "beds", value: wants.bedsMax + 1, change: (c) => { c.wants.bedsMax += 1; } };
  if (card.to) {
    const later = new Date(`${card.to}T00:00:00Z`);
    later.setUTCMonth(later.getUTCMonth() + 2);
    const to = later.toISOString().slice(0, 10);
    yield { key: "dates", topic: "dates", value: to, change: (c) => { c.to = to; } };
  }
}
