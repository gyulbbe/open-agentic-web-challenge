// The papers of a ring: exact terms, a short code people can read out to each other, and
// signatures that each cover one household's own move, word for word.
//
// Keys are made in the browser with WebCrypto. The private half cannot be exported, so a
// yes can only come from the browser it was given in.

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const SIGNING = { name: "ECDSA", namedCurve: "P-256" };
const HASHING = { name: "ECDSA", hash: "SHA-256" };
// No 0, O, 1, I or L: these codes are read out over the phone.
const LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** JSON with its keys in order, so the same facts always give the same text. */
export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const keys = Object.keys(value).filter((key) => value[key] !== undefined).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

/** Bytes to text that is safe in a link. */
export function toBase64Url(bytes) {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The way back from toBase64Url. */
export function fromBase64Url(text) {
  const binary = atob(String(text).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (letter) => letter.charCodeAt(0));
}

async function sha256(text) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
}

/** The exact words one household agrees to: which home it leaves, which it gets, when. */
export function moveTerms(ring, index) {
  const move = ring.moves[index];
  return { v: 1, leave: move.from, get: move.to, from: ring.window.from, to: ring.window.to };
}

/** The exact terms of the whole ring. */
export function ringTerms(ring) {
  return { v: 1, moves: ring.moves.map((_, index) => moveTerms(ring, index)) };
}

/** A short code for a ring, such as "K7PQ-2MX4". Any change to the terms changes it. */
export async function ringCode(ring) {
  const hash = await sha256(canonical(ringTerms(ring)));
  let code = "";
  for (let i = 0; i < 8; i += 1) code += LETTERS[hash[i] % LETTERS.length];
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/** Make a signing key that stays in this browser. */
export async function makeSigner() {
  const pair = await crypto.subtle.generateKey(SIGNING, false, ["sign", "verify"]);
  const key = toBase64Url(await crypto.subtle.exportKey("raw", pair.publicKey));
  return { key, privateKey: pair.privateKey };
}

/** What a household's signature covers: the terms of its own move, its yes, and when it said so. */
export const signedWords = (terms, at) => ({ ...terms, answer: "yes", at });

/**
 * Say yes to one move. The signature covers the move's exact terms and nothing else, so it
 * stands when another part of the ring is mended, and falls when this part changes.
 */
export async function signYes(signer, terms, at = new Date().toISOString()) {
  const signature = await crypto.subtle.sign(HASHING, signer.privateKey, encoder.encode(canonical(signedWords(terms, at))));
  return { home: terms.leave, at, key: signer.key, sig: toBase64Url(signature) };
}

/** The bytes of a public key. There is one spelling for each key, so the same one cannot pass for two. */
function keyBytes(text) {
  const bytes = fromBase64Url(text);
  if (bytes.length !== 65 || bytes[0] !== 4 || toBase64Url(bytes) !== text) throw new Error("This is not the usual spelling of a key.");
  return bytes;
}

/** Check a yes against the exact terms. False for anything that does not fit. */
export async function yesHolds(yes, terms) {
  try {
    if (!yes || yes.home !== terms.leave) return false;
    const key = await crypto.subtle.importKey("raw", keyBytes(yes.key), SIGNING, false, ["verify"]);
    return await crypto.subtle.verify(HASHING, key, fromBase64Url(yes.sig), encoder.encode(canonical(signedWords(terms, yes.at))));
  } catch {
    return false;
  }
}

/**
 * Check a whole ring's papers: it really is one closed ring, everybody moves exactly once,
 * and every household's own signature fits its own move.
 *
 * @returns {Promise<{closed:boolean, signed:string[], missing:string[], problems:string[]}>}
 */
export async function checkPapers({ ring, yeses = [] }) {
  const problems = [];
  const signed = [];
  const missing = [];
  const moves = Array.isArray(ring?.moves) ? ring.moves : [];
  if (moves.length < 2) problems.push("A ring needs at least two homes.");
  const leaving = new Set(moves.map((move) => move.from));
  const getting = new Set(moves.map((move) => move.to));
  if (leaving.size !== moves.length || getting.size !== moves.length) problems.push("Somebody moves twice, or two households get the same home.");
  // Follow the moves from the first home: a ring comes back to it after every home once.
  const next = new Map(moves.map((move) => [move.from, move.to]));
  let here = moves[0]?.from;
  let steps = 0;
  do { here = next.get(here); steps += 1; } while (here !== undefined && here !== moves[0].from && steps < moves.length);
  if (moves.length && (here !== moves[0].from || steps !== moves.length)) problems.push("The moves do not make one closed ring.");
  const keys = new Set();
  for (let i = 0; i < moves.length; i += 1) {
    const yes = yeses.find((one) => one?.home === moves[i].from);
    if (yes && await yesHolds(yes, moveTerms(ring, i))) {
      if (keys.has(yes.key)) problems.push("Two households signed with the same key.");
      keys.add(yes.key);
      signed.push(moves[i].from);
    } else missing.push(moves[i].from);
  }
  return { closed: !problems.length && !missing.length, signed, missing, problems };
}

async function pipe(bytes, transform) {
  const stream = new Blob([bytes]).stream().pipeThrough(transform);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Pack data into the part of a link after "#", which browsers never send to a server. */
export async function packLink(data) {
  const bytes = encoder.encode(JSON.stringify(data));
  if (typeof CompressionStream === "undefined") return `0${toBase64Url(bytes)}`;
  return `1${toBase64Url(await pipe(bytes, new CompressionStream("deflate-raw")))}`;
}

/** Unpack what packLink made. Null when the text is damaged or far too large. */
export async function unpackLink(text) {
  try {
    if (typeof text !== "string" || text.length > 20_000) return null;
    const bytes = fromBase64Url(text.slice(1));
    const plain = text[0] === "1" ? await pipe(bytes, new DecompressionStream("deflate-raw")) : bytes;
    if (plain.length > 200_000) return null;
    return JSON.parse(decoder.decode(plain));
  } catch {
    return null;
  }
}
