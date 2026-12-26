// A visitor may name their landlord, because a home without a number does not tell it. The
// name is found only where somebody says that it is theirs.

import { test } from "node:test";
import assert from "node:assert/strict";
import { SOMEBODY_ELSE, landlordNamed } from "../src/site/js/landlords.js";
import { landlords, upTo } from "./support/town.mjs";

const desks = Object.values(landlords).map(({ about }) => about);
const named = (text, asked) => landlordNamed(text, desks, asked)?.key ?? "";

test("somebody names their landlord", () => {
  for (const [text, key] of [
    ["My landlord is Millrace Housing Co-op", "millrace"], ["my landlord is millrace co-op tho. can u send it to them", "millrace"], ["our landlord's Harbour Row", "harbour_row"], ["We rent from St Brigid’s", "saint_brigids"],
    ["I rent it from saint brigids trust", "saint_brigids"], ["i'm with harbour row btw", "harbour_row"], ["we are tenants of the Millrace co-op", "millrace"], ["My housing association is Saint Brigid's", "saint_brigids"], ["our landlord is actually Harbour Row Homes", "harbour_row"],
  ]) assert.equal(named(text), key, text);
});

test("a landlord that somebody only talks about is not theirs", () => {
  for (const text of [
    "Who is Millrace Housing Co-op?", "Walter's landlord is Millrace", "What does Harbour Row want to know?", "I live in Millrace", "what if my landlord is Millrace?", "is my landlord Harbour Row?", "Would Saint Brigid's take my dog?",
    "Millrace", "Harbour Row said no", "I rent from my uncle in Harbour", "My landlord is nice",
  ]) assert.equal(named(text), "", text);
});

test("when the page has just asked, the name alone will do, and so will what people call it", () => {
  for (const [text, key] of [["Millrace", "millrace"], ["harbour row homes", "harbour_row"], ["it's the trust", "saint_brigids"], ["the co-op", "millrace"], ["St. Brigids", "saint_brigids"]]) assert.equal(named(text, true), key, text);
  for (const text of ["none of those", "it's the council", "a private landlord", "not Millrace, somebody else", "no", "the harbour is nice this time of the year"]) assert.equal(named(text, true), text.startsWith("the harbour") ? "harbour_row" : "", text);
  for (const text of ["none of them", "It's the council.", "a private landlord", "somebody else", "a housing association in the next town", "neither"]) assert.ok(SOMEBODY_ELSE.test(text), text);
});

test("a desk takes in a ring with a home that is not on its public list, and says how it finds it", async () => {
  const notebook = await upTo.signed();
  const { harbour_row: desk, saint_brigids: trust, canal_quarter: union } = landlords;
  const listed = await desk.checkRing(notebook.signedRing(), notebook.papers.code);
  assert.deepEqual([listed.ok, listed.ours, listed.unlisted], [true, ["HR-12"], []]);
  assert.deepEqual((await trust.checkRing(notebook.signedRing(), notebook.papers.code)).ours, ["SB-19"]);
  assert.equal((await union.checkRing(notebook.signedRing(), notebook.papers.code)).ok, true, "the Duartes' home is one of its own");
  const { ring, ...rest } = notebook.signedRing();
  const other = await landlords.millrace.checkRing({ ring, ...rest }, "FNJV-K7XJ");
  assert.equal(other.reason, `The papers are for ring ${notebook.papers.code}, not FNJV-K7XJ.`);
});
