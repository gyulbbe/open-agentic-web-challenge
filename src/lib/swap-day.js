// One day on which a whole town moves. Rings compete for the same homes, because a home
// can only be in one of them, so the question is which rings to pick. Choosing the best set
// is a hard problem (packing cycles of limited length), so a small evolutionary search looks
// for a good one, and an exact calculation says how many moves no plan could ever beat.

/** Repeatable random numbers between 0 and 1. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Every ring in the town, each once, with the days on which it could move. */
export function everyRing(finder, { max = 5 } = {}) {
  const rings = new Map();
  for (const { id } of finder.cards) {
    for (const ring of finder.rings(id, { max, limit: 50_000 })) {
      if (!rings.has(ring.id)) rings.set(ring.id, { id: ring.id, homes: ring.homes.map((home) => finder.index.get(home)), worst: ring.worst, ...ring.window });
    }
  }
  return [...rings.values()];
}

/** The rings that could move on one day. */
export const ringsOn = (rings, day, { max = 5 } = {}) => rings.filter((ring) => ring.homes.length <= max && (!ring.from || ring.from <= day) && (!ring.to || ring.to >= day));

/**
 * Evolve a plan. Two parents have a child: wherever their rings compete for the same homes,
 * it takes the rings of the parent who did better there. Then one to three new rings push in
 * by chance. Others follow if no household is lost by it, or now and then if only one is. A
 * child that is at least as good takes the place of a parent, so that different families of
 * plans live side by side.
 *
 * On every day of the made-up town this reaches the best plan there is, which an exact
 * solver has worked out: see scripts/prove-swap-day.mjs.
 *
 * @param {{homes:number[], worst:number}[]} rings from ringsOn
 * @param {{homes:number, parents?:0|1|2}} options `parents` shows what the evolution is worth.
 *   With one parent a child is a changed copy. With none, every plan is made from nothing, so
 *   the same number of plans is tried by chance alone.
 * @yields {{generation:number, best:object[], moved:number}} after every generation
 */
export function* evolve(rings, { homes, seed = 7, size = 96, generations = 160, risk = 0.1, parents = 2 } = {}) {
  const random = seeded(seed);
  const any = (n) => Math.floor(random() * n);
  // Every household that moves counts one. Between plans that move equally many, the kinder
  // one wins: all the kindness together stays below one household.
  const worth = rings.map((ring) => ring.homes.length * (1 + (0.99 * ring.worst) / homes));
  const long = rings.map((ring) => ring.homes.length);
  const inTheWay = new Int32Array(homes);

  /** Let rings into a plan. Earlier ones have the first choice, and each sees who is in its way. */
  const grow = (genes, fresh = 0) => {
    const holder = new Int32Array(homes).fill(-1);
    const put = (ring, value) => { for (const home of rings[ring].homes) holder[home] = value; };
    // This runs ten million times for one day, so it makes no new lists.
    const push = (ring, always) => {
      const own = rings[ring].homes;
      let rivals = 0;
      let lost = 0;
      for (let i = 0; i < own.length; i += 1) {
        const other = holder[own[i]];
        if (other === ring) return;
        let known = other < 0;
        for (let k = 0; k < rivals && !known; k += 1) known = inTheWay[k] === other;
        if (!known) { inTheWay[rivals] = other; rivals += 1; lost += long[other]; }
      }
      if (!always && lost > long[ring] && (lost > long[ring] + 1 || random() > risk)) return;
      for (let k = 0; k < rivals; k += 1) put(inTheWay[k], -1);
      put(ring, ring);
    };
    for (const ring of genes) put(ring, ring);
    for (let i = 0; i < fresh; i += 1) push(any(rings.length), true);
    for (let i = 0; i < rings.length; i += 1) push(any(rings.length));
    for (let ring = 0; ring < rings.length; ring += 1) if (rings[ring].homes.every((home) => holder[home] < 0)) put(ring, ring);
    const plan = [...new Set(holder)].filter((ring) => ring >= 0);
    return { plan, holder, moved: plan.reduce((sum, ring) => sum + long[ring], 0), value: plan.reduce((sum, ring) => sum + worth[ring], 0) };
  };

  /** The better half of two plans, part by part. Parts are rings that hang together by shared homes. */
  const cross = (one, two) => {
    const child = [];
    const seen = new Set();
    for (const start of one.plan) {
      if (seen.has(start)) continue;
      const sides = [new Set([start]), new Set()];
      const open = [[start, 0]];
      while (open.length) {
        const [ring, side] = open.pop();
        for (const home of rings[ring].homes) {
          const other = (side ? one : two).holder[home];
          if (other >= 0 && !sides[1 - side].has(other)) { sides[1 - side].add(other); open.push([other, 1 - side]); }
        }
      }
      for (const ring of sides[0]) seen.add(ring);
      for (const ring of sides[1]) seen.add(ring);
      const [a, b] = sides.map((side) => [...side].reduce((sum, ring) => sum + worth[ring], 0));
      child.push(...sides[a === b ? any(2) : a > b ? 0 : 1]);
    }
    return [...child, ...two.plan.filter((ring) => !seen.has(ring))];
  };

  const people = Array.from({ length: size }, () => grow([]));
  for (let generation = 0; ; generation += 1) {
    const best = people.reduce((top, one) => (one.value > top.value ? one : top));
    yield { generation, best: best.plan.map((ring) => rings[ring]), moved: best.moved };
    if (generation >= generations || !rings.length) return;
    for (let born = 0; born < size; born += 1) {
      const a = any(size);
      const b = parents > 1 ? any(size) : a;
      const child = parents ? grow(parents > 1 ? cross(people[a], people[b]) : people[a].plan, 1 + any(3)) : grow([]);
      const place = people[a].value < people[b].value ? a : b;
      if (child.value >= people[place].value && !people.some((one) => one.value === child.value)) people[place] = child;
    }
  }
}

/**
 * The most households that could possibly move, if rings could be of any length and dates
 * only had to fit between neighbours. Solved exactly as an assignment problem, so no plan
 * can beat it.
 */
export function mostMoves(finder) {
  const n = finder.cards.length;
  // Staying costs 1 and moving costs 0. A move that is not possible costs too much to pick.
  const cost = Array.from({ length: n }, (_, i) => { const row = new Array(n).fill(1e6); row[i] = 1; for (const move of finder.movesOf(i)) if (move.kind === "ready") row[move.to] = 0; return row; });
  const u = new Array(n + 1).fill(0);
  const v = new Array(n + 1).fill(0);
  const match = new Array(n + 1).fill(0);
  const way = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i += 1) {
    match[0] = i;
    let column = 0;
    const least = new Array(n + 1).fill(Infinity);
    const done = new Array(n + 1).fill(false);
    do {
      done[column] = true;
      const row = match[column];
      let step = Infinity;
      let nextColumn = 0;
      for (let j = 1; j <= n; j += 1) {
        if (done[j]) continue;
        const gap = cost[row - 1][j - 1] - u[row] - v[j];
        if (gap < least[j]) { least[j] = gap; way[j] = column; }
        if (least[j] < step) { step = least[j]; nextColumn = j; }
      }
      for (let j = 0; j <= n; j += 1) if (done[j]) { u[match[j]] += step; v[j] -= step; } else least[j] -= step;
      column = nextColumn;
    } while (match[column] !== 0);
    do { const before = way[column]; match[column] = match[before]; column = before; } while (column);
  }
  let moves = 0;
  for (let j = 1; j <= n; j += 1) if (match[j] !== j) moves += 1;
  return moves;
}

/** The best plan when only two-way swaps are allowed, by trying every choice. */
export function bestPairs(rings, homes) {
  const pairs = rings.filter((ring) => ring.homes.length === 2);
  const partners = Array.from({ length: homes }, () => []);
  for (const ring of pairs) { const [a, b] = ring.homes; partners[a].push([b, ring]); partners[b].push([a, ring]); }
  const seen = new Uint8Array(homes);
  const plan = [];
  for (let start = 0; start < homes; start += 1) {
    if (seen[start] || !partners[start].length) continue;
    const group = [start];
    seen[start] = 1;
    for (const home of group) for (const [other] of partners[home]) if (!seen[other]) { seen[other] = 1; group.push(other); }
    plan.push(...matchGroup(group, partners));
  }
  return plan;
}

function matchGroup(group, partners) {
  const used = new Set();
  let best = [];
  const walk = (at, chosen, skipped) => {
    while (at < group.length && used.has(group[at])) at += 1;
    if (at === group.length) { if (chosen.length > best.length) best = [...chosen]; return; }
    // Even if everybody left found a partner, this branch could not win any more.
    if (chosen.length + (group.length - used.size - skipped) / 2 <= best.length) return;
    const home = group[at];
    for (const [other, ring] of partners[home]) {
      if (used.has(other) || group.indexOf(other) < at) continue;
      used.add(home).add(other);
      chosen.push(ring);
      walk(at + 1, chosen, skipped);
      chosen.pop();
      used.delete(home);
      used.delete(other);
    }
    walk(at + 1, chosen, skipped + 1);
  };
  walk(0, [], 0);
  return best;
}
