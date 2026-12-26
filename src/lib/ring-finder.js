// Finds rings of homes: household A moves into B's home, B into C's, and C into A's.
//
// Everything here is ordinary, tested code. No agent decides whether a ring closes. The
// module has no imports from the page, so it runs in a browser, in a worker and in Node.

import { SOFT_TOPICS, copyCard } from "./swap-card.js";

/** A ring needs this many days in which everybody can move. */
export const MIN_SHARED_DAYS = 14;

/** Rings longer than this fall apart too easily to be worth suggesting. */
export const MAX_RING = 5;

/** A search stops at this many rings. Nobody looks through more. */
export const MOST_RINGS = 2000;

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

/** What a landlord's rules for a swap usually are, in numbers. */
const USUAL = { spareRooms: 1, perRoom: 2, stepFreeForNeed: false };
const whole = (value, low, high, usual) => (Number.isInteger(value) && value >= low && value <= high ? value : usual);

/** A stranger's rules. Whatever does not have the right shape gets the usual value. */
export const checkRules = (rules) => ({ spareRooms: whole(rules?.spareRooms, 0, 8, USUAL.spareRooms), perRoom: whole(rules?.perRoom, 1, 8, USUAL.perRoom), stepFreeForNeed: rules?.stepFreeForNeed === true });

/** The fewest and the most bedrooms that a household would take. */
const fewest = (wants) => wants.bedsMin ?? wants.bedsMax;
const most = (wants) => wants.bedsMax ?? wants.bedsMin;

/**
 * Would this household take that home, and would its landlord take them? One question for
 * each topic. The answer is true or false, or null when a fact is missing on either side,
 * and null is never counted as a yes.
 */
const FITS = {
  beds: ({ wants }, home) => (home.beds === null || fewest(wants) === null ? null : home.beds >= fewest(wants) && home.beds <= most(wants)),
  stairs({ wants }, home) {
    if (home.stairs === null || wants.stairsMax === null) return home.stairs === 0 && !home.lift ? true : null;
    if (home.stairs > wants.stairsMax || (home.lift && wants.liftOk === false)) return false;
    // Whoever can climb no stairs is stuck when a lift breaks down, so they have to say that it would do.
    return home.lift && wants.stairsMax === 0 && wants.liftOk === null ? null : true;
  },
  area: ({ wants }, home) => (home.area === null || wants.areas === null ? null : !wants.areas.length || wants.areas.includes(home.area)),
  rent: ({ wants }, home) => (home.rent === null || wants.rentMax === null ? null : home.rent <= wants.rentMax),
  pets: ({ wants }, home) => !wants.pets || home.pets,
  outdoor: ({ wants }, home) => !wants.outdoor || (home.outdoor === null ? null : home.outdoor !== "none"),
  rules({ wants, household: { people, rooms } }, home, { spareRooms, perRoom, stepFreeForNeed }) {
    if (home.beds === null) return null;
    // Some landlords keep homes with no steps for people who cannot manage steps.
    if (stepFreeForNeed && home.stairs === 0 && !home.lift && wants.stairsMax > 0) return false;
    // A studio has no bedroom, but one room to sleep in.
    const sleeping = Math.max(1, home.beds);
    if (people !== null && people > sleeping * perRoom) return false;
    if (rooms !== null && (rooms > sleeping || sleeping - rooms > spareRooms)) return false;
    return people === null && rooms === null ? null : true;
  },
};
const TOPICS = Object.keys(FITS);

/** What the household needs on one topic, what the home offers, and the step between them when it is worth a question. */
const DETAILS = {
  // One bedroom more or fewer than hoped for is worth a question. Two is not.
  beds: ({ wants }, { beds }) => ({ need: [fewest(wants), most(wants)], offer: beds, gap: beds === most(wants) + 1 || beds === fewest(wants) - 1 ? { beds } : undefined }),
  stairs: ({ wants: { stairsMax, liftOk } }, { stairs, lift }) => ({ need: { stairsMax, liftOk }, offer: { stairs, lift }, gap: stairs <= stairsMax + 1 ? { stairs, lift: Boolean(lift) } : undefined }),
  area: ({ wants }, { area }) => ({ need: wants.areas, offer: area, gap: { area } }),
  rent: ({ wants }, { rent }) => ({ need: wants.rentMax, offer: rent, gap: rent - wants.rentMax <= 60 ? { rent } : undefined }),
  pets: ({ wants }, { pets }) => ({ need: Boolean(wants.pets), offer: pets, gap: { pets: false } }),
  outdoor: ({ wants }, { outdoor }) => ({ need: Boolean(wants.outdoor), offer: outdoor, gap: { outdoor: "none" } }),
  rules: ({ household }, home, rules) => ({ need: household, offer: rules }),
};

/**
 * Check one move, topic by topic, with the reasons.
 *
 * @param mover the card of the household that would move
 * @param target the card of the home it would move into
 * @param rules the target landlord's rules: {spareRooms, perRoom, stepFreeForNeed}
 * @returns {{topic:string, ok:boolean|null, need:*, offer:*, gap?:object}[]}
 */
export function checkMove(mover, { home }, rules) {
  const limits = checkRules(rules);
  return TOPICS.map((topic) => {
    const ok = FITS[topic](mover, home, limits);
    const { need, offer, gap } = DETAILS[topic](mover, home, limits);
    return gap && ok === false ? { topic, ok, need, offer, gap } : { topic, ok, need, offer };
  });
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

/** A date as the number of a day, so that code can count with it. */
const dayNumber = (date) => Math.round(Date.parse(`${date}T00:00:00Z`) / DAY);

/** Days from the first date to the last, counting both. */
export const daysBetween = (from, to) => (from <= OPEN_START || to >= OPEN_END ? Infinity : dayNumber(to) - dayNumber(from) + 1);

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
    this.movers = new Map();
    // Each household's first and last day as numbers. A big town has millions of pairs to compare.
    this.first = cards.map(({ from }) => (from ? dayNumber(from) : -Infinity));
    this.last = cards.map(({ to }) => (to ? dayNumber(to) : Infinity));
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
    const soft = SOFT_TOPICS.filter((topic) => this.canAsk(mover, topic));
    const found = [];
    for (let j = 0; j < this.cards.length; j += 1) {
      if (i === j || Math.min(this.last[i], this.last[j]) - Math.max(this.first[i], this.first[j]) + 1 < MIN_SHARED_DAYS) continue;
      const target = this.cards[j];
      const rules = this.rules[target.desk] ?? USUAL;
      let wrong = "";
      let missing = 0;
      let out = false;
      // Most homes drop out early: at the second thing wrong, or at one that nobody can be asked about.
      for (let t = 0; t < TOPICS.length && !out; t += 1) {
        const ok = FITS[TOPICS[t]](mover, target.home, rules);
        if (ok === null) missing += 1;
        else if (!ok) { out = wrong !== "" || !soft.includes(TOPICS[t]); wrong = TOPICS[t]; }
        out ||= wrong !== "" && missing > 0;
      }
      if (out) continue;
      const move = { to: j, kind: "ready", score: scoreMove(mover, target) };
      if (wrong) {
        move.wrong = checkMove(mover, target, rules).find(({ topic }) => topic === wrong);
        if (!move.wrong.gap) continue;
        move.kind = "nearly";
      } else if (missing) {
        move.kind = this.unread.has(mover.id) || this.unread.has(target.id) ? "unread" : "unclear";
        move.missing = missing;
      }
      found.push(move);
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
  rings(id, { state = "ready", max = MAX_RING, limit = MOST_RINGS, without = new Set() } = {}) {
    const start = this.index.get(id);
    if (start === undefined) return [];
    const kinds = KINDS[state];
    // Reading notes cannot settle what two other homes leave open. The visitor can still tell what their own card leaves open.
    const hopeless = (move, from) => state === "unread" && move.kind === "unclear" && from !== start && move.to !== start;
    const wayHome = this.wayHome(start, without, kinds);
    // Once the one "nearly" move is used up, only plain moves can lead home.
    const plainWay = state === "nearly" ? this.wayHome(start, without, ["ready"]) : wayHome;
    const rings = [];
    const path = [start];
    const steps = [];
    let length = 2;
    let reach;
    let reachPlain;
    const walk = (kind, from, to) => {
      for (const move of this.movesOf(path.at(-1))) {
        if (rings.length >= limit) return;
        const next = kinds.includes(move.kind) && joinKinds(kind, move.kind);
        if (!next || hopeless(move, path.at(-1))) continue;
        if (path.length === length) {
          if (move.to === start && next === state) rings.push(this.describe(path, [...steps, move], state));
          continue;
        }
        const left = next === "nearly" ? reachPlain : reach;
        if ((left.get(move.to) ?? Infinity) > length - path.length || path.includes(move.to)) continue;
        if (without.has(this.cards[move.to].id)) continue;
        const newFrom = Math.max(from, this.first[move.to]);
        const newTo = Math.min(to, this.last[move.to]);
        if (newTo - newFrom + 1 < MIN_SHARED_DAYS) continue;
        path.push(move.to);
        steps.push(move);
        walk(next, newFrom, newTo);
        path.pop();
        steps.pop();
      }
    };
    for (; length <= max && rings.length < limit; length += 1) {
      [reach, reachPlain] = [wayHome(length - 1), plainWay(length - 1)];
      walk("ready", this.first[start], this.last[start]);
    }
    return rings.sort(betterRing);
  }

  /** How many homes would do for this household, how many might once their cards or notes say more, and how many households its own home would do for. */
  suiting(id) {
    const i = this.index.get(id);
    const moves = this.movesOf(i);
    const homes = moves.filter(({ kind }) => kind === "ready").map(({ to }) => this.cards[to]);
    return { sure: homes.length, homes, open: moves.filter(({ kind }) => kind === "unread" || kind === "unclear").length, takers: this.moversInto(["ready"])[i].length };
  }

  /**
   * The homes that come closest to what a household wants, best first: those with nothing `against` them,
   * and then those with one thing. A home whose card or note leaves something open is not among them.
   *
   * @returns {{card: object, against: string}[]} `against` is a topic, "dates" or ""
   */
  nearest(id) {
    const i = this.index.get(id);
    const mover = this.cards[i];
    return this.cards.flatMap((card, j) => {
      const points = j === i ? [] : checkMove(mover, card, this.rules[card.desk] ?? USUAL);
      const against = points.filter(({ ok }) => ok === false).map(({ topic }) => topic);
      if (Math.min(this.last[i], this.last[j]) - Math.max(this.first[i], this.first[j]) + 1 < MIN_SHARED_DAYS) against.push("dates");
      return !points.length || against.length > 1 || points.some(({ ok }) => ok === null) ? [] : [{ card, against: against[0] ?? "", score: scoreMove(mover, card) }];
    }).sort((a, b) => (a.against !== "") - (b.against !== "") || b.score - a.score || (a.card.id < b.card.id ? -1 : 1)).map(({ card, against }) => ({ card, against }));
  }

  /** Who could move into each home by moves of these kinds. It is the same for every search, so it is worked out once. */
  moversInto(kinds) {
    const key = kinds.join();
    if (!this.movers.has(key)) {
      const into = this.cards.map(() => []);
      for (let i = 0; i < this.cards.length; i += 1) for (const move of this.movesOf(i)) if (kinds.includes(move.kind)) into[move.to].push(i);
      this.movers.set(key, into);
    }
    return this.movers.get(key);
  }

  /**
   * How many moves each household is away from the start, going round the right way. Most
   * searches end with short rings, so it looks as far as it is asked to, and no further.
   *
   * @returns {(most:number) => Map<number, number>} the households up to so many moves away
   */
  wayHome(start, without, kinds) {
    const into = this.moversInto(kinds);
    const steps = new Map([[start, 0]]);
    let edge = [start];
    let depth = 0;
    return (most) => {
      while (depth < most && edge.length) {
        depth += 1;
        const next = [];
        for (const node of edge) {
          for (const from of into[node]) {
            if (steps.has(from) || without.has(this.cards[from].id)) continue;
            steps.set(from, depth);
            next.push(from);
          }
        }
        edge = next;
      }
      return steps;
    };
  }

  /** Turn a closed path into the plain record the page, the agents and the tests share. */
  describe(path, steps, state) {
    const cards = path.map((i) => this.cards[i]);
    const moves = steps.map((step, n) => {
      const move = { from: cards[n].id, to: this.cards[step.to].id, kind: step.kind, score: round(step.score) };
      if (step.wrong) move.wrong = { topic: step.wrong.topic, need: step.wrong.need, offer: step.wrong.offer, gap: step.wrong.gap };
      if (step.missing) move.missing = checkMove(cards[n], this.cards[step.to], this.rules[this.cards[step.to].desk]).filter(({ ok }) => ok === null).map(({ topic }) => topic);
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

  /** The same homes, with another card for one household. Its home stays as it is, and so do the moves of all others. */
  withCard(card) {
    const finder = new RingFinder(this.cards.map((one) => (one.id === card.id ? card : one)), this.rules, this);
    finder.moves = this.moves.slice();
    finder.moves[this.index.get(card.id)] = undefined;
    return finder;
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
      return { idea, finder: this.withCard(card) };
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
