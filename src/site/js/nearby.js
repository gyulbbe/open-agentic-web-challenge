// Which of the known questions come closest to what a visitor has asked? The demo voice
// offers them when it does not understand, and answers for the first one when that stands
// out. How often this is right: scripts/try-nearby.mjs.
//
// Each known question stands in data/known-questions.json with words that say what it is
// about, and nearly always with some twelve other ways to ask it. Together they make one list
// of weighted words, and so does the visitor's question. The more they have in common, the
// closer they are.

import { inOurWords } from "../lib/spelling.js";

/** The moments of a visit, in order. A question is known from its own moment on. */
export const MOMENTS = ["start", "card", "lists", "ring", "no", "mended", "signed", "handed"];
/** Once everybody has signed, few still ask about the no and the mending. */
const [NO, SIGNED] = [MOMENTS.indexOf("no"), MOMENTS.indexOf("signed")];

const SAME = new Map(Object.entries({
  home: "flat house apartment property place accommodation dwelling pad",
  landlord: "council councils association authority trust co-op coop brigid brigids owner owners",
  pay: "cost costs price fee fees charge charges charged expense paid payment payments pays money cash",
  people: "person persons household households family families tenant tenants folk folks everybody everyone someone somebody anyone anybody strangers",
  ai: "model models llm llms gpt robot bot machine computer artificial intelligence",
  script: "program scripted canned hardcoded",
  check: "verify verified verifies checks checked inspect inspection examine validate",
  sign: "signature signatures signed signing signs",
  note: "notes advert adverts posting postings",
  law: "legal legally lawful laws illegal act allowed permitted",
  room: "rooms bedroom bedrooms bed beds",
  stairs: "stair steps floor floors flight flights storey lift elevator",
  children: "kid kids child son sons daughter daughters boy boys girl girls",
  begin: "start starts started starting begins beginning",
  wrong: "mistake mistakes error errors incorrect",
  month: "january jan february februari feb march april apr june july august september sept october november december",
}).flatMap(([word, others]) => others.split(" ").map((other) => [other, word])));

/** The words alone, however somebody has written them. */
export const bare = (text) => text.toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}']+/gu, " ").trim();

const root = (word) => SAME.get(word) ?? ((short) => SAME.get(short) ?? short)(word.replace(/(?:'s|s')$/, "").replace(/(?<=[a-z]{3})(?:ie[sd]|ing|ed|es|ly|s)$/, (end) => (end.startsWith("ie") ? "y" : "")));
const wordsOf = (text) => (inOurWords(text).toLowerCase().replace(/[’`]/g, "'").replace(/\b(what|who|how|where|when|that|it|there|here|he|she)'s\b/g, "$1 is").replace(/n't\b|\bcannot\b/g, " not").replace(/'(?:m|re|ve|d|ll)\b/g, " ").match(/[a-z]+(?:'s)?|\d+/g) ?? []).map(root);

/** Words, pairs of words and pieces of four letters, and how often each is there. */
function piecesOf(text) {
  const words = wordsOf(text);
  const pieces = new Map();
  const add = (piece, times) => pieces.set(piece, (pieces.get(piece) ?? 0) + times);
  words.forEach((word, i) => { add(word, 1); if (i) add(`${words[i - 1]} ${word}`, 0.5); });
  const line = ` ${words.join(" ")} `;
  for (let i = 0; i + 4 <= line.length; i += 1) add(`#${line.slice(i, i + 4)}`, PIECES);
  return pieces;
}
const PIECES = 0.35;

const long = (weights) => Math.sqrt([...weights.values()].reduce((sum, weight) => sum + weight * weight, 0)) || 1;

/** How many questions go into the index at a time. */
const AT_ONCE = 8;

/** The index of all known questions. It takes a tenth of a second to make, and then a millisecond for each answer. */
export class KnownQuestions {
  known = [];
  /** The answers of the questions that bring one along. */
  says = new Map();

  /**
   * @param {{at:string, until?:string, ask:string, about:string, ways:string[], say?:string}[]} known `until` is the last moment at which somebody can still ask that
   * @param {() => Promise<void>} [breathe] lets the page do something else in between
   */
  static async from(known, breathe = async () => {}) {
    const index = new KnownQuestions();
    const texts = [];
    const spread = new Map();
    for (const [i, { ask, about, ways, say }] of known.entries()) {
      if (i % AT_ONCE === 0) await breathe();
      if (say) index.says.set(ask, say);
      const own = [about, ask, ...ways].map(piecesOf);
      for (const piece of new Set(own.flatMap((pieces) => [...pieces.keys()]))) spread.set(piece, (spread.get(piece) ?? 0) + 1);
      texts.push(own);
    }
    // A word that many questions share says little about any of them.
    index.rare = (piece) => Math.log(1 + known.length / (spread.get(piece) ?? 1));
    for (const [i, { at, until = "handed", ask }] of known.entries()) {
      if (i % AT_ONCE === 0) await breathe();
      const middle = new Map();
      // The words that say what a question is about count as much as five ways to ask it.
      texts[i].forEach((pieces, n) => { for (const [piece, weight] of index.weigh(pieces)) middle.set(piece, (middle.get(piece) ?? 0) + weight * (n ? 1 : 5)); });
      for (const [piece, weight] of middle) middle.set(piece, weight ** 0.7);
      index.known.push({ ask, at, moment: MOMENTS.indexOf(at), last: MOMENTS.indexOf(until), middle, long: long(middle) });
    }
    return index;
  }

  weigh(pieces) {
    const weights = new Map([...pieces].map(([piece, times]) => [piece, Math.sqrt(times) * this.rare(piece)]));
    const size = long(weights);
    for (const [piece, weight] of weights) weights.set(piece, weight / size);
    return weights;
  }

  /** True for a known question in its very words. */
  has(text) {
    const words = bare(text);
    return this.known.some(({ ask }) => bare(ask) === words);
  }

  /**
   * @param {string} text what the visitor has asked
   * @param {string} at the moment of the visit
   * @param {(question:{ask:string, at:string}) => boolean} fits leaves out what makes no sense now
   * @returns {{ask:string, close:number}[]} the closest first
   */
  nearest(text, at, fits = () => true) {
    const now = MOMENTS.indexOf(at);
    const words = bare(text);
    const weights = this.weigh(piecesOf(text));
    return this.known.filter((one) => one.moment <= now && now <= one.last && fits(one))
      .map(({ ask, moment, middle, long: size }) => {
        let common = 0;
        // A question to press comes back in its very words.
        if (bare(ask) === words) return { ask, close: 1 };
        for (const [piece, weight] of weights) common += weight * (middle.get(piece) ?? 0);
        return { ask, close: common / size + (moment === now ? 0.05 : now >= SIGNED && moment >= NO ? -0.03 : 0) };
      })
      .sort((a, b) => b.close - a.close);
  }
}
