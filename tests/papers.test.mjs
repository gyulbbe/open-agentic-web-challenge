// Signatures, codes and links: a yes counts for one exact move, and nothing else.

import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPapers, makeSigner, moveTerms, packLink, ringCode, signedWords, signYes, unpackLink, yesHolds } from "../src/lib/ring-terms.js";

const ring = {
  moves: [{ from: "A-1", to: "B-2" }, { from: "B-2", to: "C-3" }, { from: "C-3", to: "A-1" }],
  window: { from: "2027-02-01", to: "2027-04-15" },
};
const signAll = (one) => Promise.all(one.moves.map(async (_, i) => signYes(await makeSigner(), moveTerms(one, i))));

test("a ring that everybody signed holds", async () => {
  const papers = await checkPapers({ ring, yeses: await signAll(ring) });
  assert.deepEqual(papers, { closed: true, signed: ["A-1", "B-2", "C-3"], missing: [], problems: [] });
});

test("anybody can check a signature without our code, from the words that the papers page shows", async () => {
  const terms = moveTerms(ring, 0);
  const { key, sig, at } = await signYes(await makeSigner(), terms, "2026-12-27T10:00:00.000Z");
  const bytes = (text) => Buffer.from(text, "base64url");
  const theirs = await crypto.subtle.importKey("raw", bytes(key), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  const holds = (words) => crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, theirs, bytes(sig), new TextEncoder().encode(JSON.stringify(words, Object.keys(words).sort())));
  assert.equal(await holds(signedWords(terms, at)), true);
  assert.equal(await holds({ ...signedWords(terms, at), to: "2027-04-16" }), false, "one day later is another move");
  assert.deepEqual(Object.keys(signedWords(terms, at)).sort(), ["answer", "at", "from", "get", "leave", "to", "v"], "no name, no address, no rent");
});

test("a yes does not carry over to another home or to other dates", async () => {
  const yes = await signYes(await makeSigner(), moveTerms(ring, 0));
  assert.equal(await yesHolds(yes, moveTerms(ring, 0)), true);
  assert.equal(await yesHolds(yes, { ...moveTerms(ring, 0), get: "C-3" }), false);
  assert.equal(await yesHolds(yes, { ...moveTerms(ring, 0), to: "2027-06-30" }), false);
  assert.equal(await yesHolds({ ...yes, at: "2027-01-01T00:00:00.000Z" }, moveTerms(ring, 0)), false);
});

test("a yes stands when another part of the ring is mended", async () => {
  const yeses = await signAll(ring);
  const mended = { ...ring, moves: [ring.moves[0], { from: "B-2", to: "D-4" }, { from: "D-4", to: "A-1" }] };
  const papers = await checkPapers({ ring: mended, yeses });
  assert.deepEqual(papers.signed, ["A-1"]);
  assert.deepEqual(papers.missing, ["B-2", "D-4"]);
});

test("two swaps side by side, a double booking or a shared key are not one ring", async () => {
  const pairs = { ...ring, moves: [{ from: "A", to: "B" }, { from: "B", to: "A" }, { from: "C", to: "D" }, { from: "D", to: "C" }] };
  assert.match((await checkPapers({ ring: pairs, yeses: await signAll(pairs) })).problems[0], /one closed ring/);
  const double = { ...ring, moves: [{ from: "A", to: "B" }, { from: "C", to: "B" }] };
  assert.match((await checkPapers({ ring: double })).problems[0], /two households/);
  const signer = await makeSigner();
  const same = await Promise.all(ring.moves.map((_, i) => signYes(signer, moveTerms(ring, i))));
  assert.match((await checkPapers({ ring, yeses: same })).problems[0], /same key/);
});

test("the code changes with any change to the ring, and has no letters people mix up", async () => {
  const code = await ringCode(ring);
  assert.match(code, /^[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
  assert.equal(await ringCode(structuredClone(ring)), code);
  assert.notEqual(await ringCode({ ...ring, window: { ...ring.window, to: "2027-04-16" } }), code);
});

test("a ring survives its trip through a link, and a damaged link is refused", async () => {
  const packed = await packLink({ ring, yeses: await signAll(ring) });
  const back = await unpackLink(packed);
  assert.equal((await checkPapers(back)).closed, true);
  assert.equal(await unpackLink(`${packed.slice(0, 40)}!!`), null);
  assert.equal(await unpackLink("x".repeat(30_000)), null);
});
