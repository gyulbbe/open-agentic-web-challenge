// Every legal answer comes from this table, so its quotes must be the ones in the evidence file.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LAW_TOPICS, lawTopic, lawsFor, lookUpLaw, placeIn } from "../src/site/js/law.js";
import { PEOPLE, STORY, TALKS } from "../scripts/model-report-tasks.mjs";

const read = (file) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));
const laws = read("src/site/data/swap-law.json");
const evidence = read("docs/evidence/swap_law.source.json");
const SAME = ["quote", "quoteEn", "cite", "url"];

test("every quote and link is the one we checked", () => {
  assert.equal(laws.length, evidence.length);
  for (const [i, law] of laws.entries()) {
    assert.equal(law.code, evidence[i].code);
    assert.equal(law.readOn, evidence[i].readOn);
    for (const key of SAME) {
      assert.equal(law[key], evidence[i][key], `${law.country} ${key}`);
      assert.equal(law.moreThanTwo[key] ?? null, evidence[i].moreThanTwo[key] ?? null, `${law.country} more than two ${key}`);
      assert.equal(law.money[key] ?? null, evidence[i].moneyBan?.[key] ?? null, `${law.country} money ${key}`);
    }
  }
});

test("a law we did not check never looks checked", () => {
  for (const [i, { country, money }] of laws.entries()) if (/^not checked/.test(evidence[i].moneyBan?.status)) assert.equal(money.status, "not checked", country);
});

test("people find a country by the name they use", () => {
  for (const [name, code] of [["England", "GB-ENG"], ["the UK", "GB-ENG"], ["Berlin", "DE-BE"], ["Germany", "DE"], ["Northern Ireland", "GB-NIR"], ["Ireland", "IE"], ["Vienna", "AT"], ["south korea", "KR"], ["Oslo", "NO"]]) assert.equal(lawsFor(laws, name)[0]?.code, code, name);
  const { ok, say } = lookUpLaw(laws, "Spain");
  assert.equal(ok, false);
  assert.match(say, /Spain.*Sweden/);
});

test("the answer about money says what the law says", () => {
  assert.match(lookUpLaw(laws, "England", "money").say, /Money: Never pay.*premium was paid.*Ground 6.*not legal advice/);
  assert.match(lookUpLaw(laws, "Sweden", "money").say, /crime.*our translation/);
  assert.match(lookUpLaw(laws, "Germany", "money").say, /we have not checked/);
  assert.match(lookUpLaw(laws, "Scotland", "time").say, /One month\. No answer counts as a yes/);
  assert.doesNotMatch(lookUpLaw(laws, "Scotland", "time").say, /The words/, "the words we quote are about the right, not about the month");
  for (const { country } of laws) for (const about of LAW_TOPICS) assert.doesNotMatch(lookUpLaw(laws, country, about).say, /undefined|null|\s\s/, `${country} ${about}`);
});

test("the answer about a no names the reasons, and arrears are none in England", () => {
  assert.match(lookUpLaw(laws, "England", "grounds").say, /only on the grounds in the Act\. Reasons to say no: A possession order.*much larger than the newcomer needs.*Rent arrears are none of them.*England, old and new tenancies mixed: Unpaid rent.*\[Housing Act 1985 Sch\.3\]\(\S+schedule\/3\), read on 26 December 2026\..*not legal advice/);
  assert.match(lookUpLaw(laws, "Germany", "grounds").say, /Reasons to say no: A landlord needs none\./);
  for (const [i, { country, grounds, groundsAt }] of laws.entries()) {
    assert.ok(grounds, country);
    assert.ok(evidence[i].refusalGrounds.length || /found none/.test(grounds), country);
    if (groundsAt) assert.deepEqual(groundsAt, evidence[i].refusalGroundsAt);
  }
});

test("whatever somebody asks, a ban on paying is in the answer", () => {
  for (const about of ["ring", "permission", "time", "grounds"]) assert.match(lookUpLaw(laws, "England", about).say, /Money: Never pay or take money for a swap\./, about);
  assert.doesNotMatch(lookUpLaw(laws, "Scotland", "ring").say, /Money/, "this Act says nothing about it");
});

test("code hears which part of the law an English question is about", () => {
  for (const [topic, texts] of Object.entries({
    money: ["Somebody offers me £300 if I give them my keys. Is that allowed?", "May I pay somebody to swap with me?", "Can I ask for £1,000 for my flat in the swap?", "A man wants a £450 holding fee.", "He asked me for £200 up front.", "Is it legal to give them money for moving out?", "They want a deposit before they show me the flat. Should I pay?", "Can I sell my swap?", "Is key money allowed in Sweden?"],
    time: ["How long can my landlord take to answer?", "How many days does the council have to decide?", "how long does it take?", "They have not replied for two months. What does the law say?", "What if my landlord never answers?", "Is there a time limit?"],
    grounds: ["Can my landlord refuse?", "what if my landlord refuses", "My landlord says no. Can they do that?", "On what grounds can a landlord actually turn this down at this stage? Arrears I know about. What else?", "for what reasons may the council reject a swap?"],
    permission: ["Do I need to ask the council first?", "What are my rights?", "Does my landlord have to agree?"],
    ring: ["What does the law say?", "is it legal", "Is a swap between four homes allowed in England?", "Is this even legal?", "Can we do this legally if four families swap at once?"],
    "": ["May is fine", "My landlord agreed", "How long does it take you to find a ring?", "How long does a model take?", "How long does reading a note take?", "How long does the demo take?", "How much is the rent in CQ-05?", "Would I pay more than now?", "What does it cost?", "Actually I pay £431 a month.", "I can give £560 at most.", "I want to swap my flat, can pay up to £600", "They ask £520 a month, can I afford it?", "Is CQ-05 allowed to have a cat?", "Is my dog allowed there?", "How long until the move?", "Who has to say yes now?", "Can you ask my landlord?", "Is this real?"],
  })) for (const text of texts) assert.equal(lawTopic(text), topic, text);
  const theirs = [...PEOPLE.map(([says]) => says), ...TALKS.flatMap(({ first, answers, then }) => [first, ...Object.values(answers), ...then]), ...STORY.map(([, says]) => says)];
  for (const text of theirs) assert.equal(lawTopic(text), "", text);
});

test("so it does when nobody says law, and when the question mark is missing", () => {
  for (const [topic, texts] of Object.entries({
    money: ["he wants two hundred quid for his place, can he do that", "Could I throw in £200 to make them say yes?", "Would it be ok to slip her some cash?", "is it alright to bung him a few quid for the swap"],
    time: ["Is there a deadline for the landlord?", "How long can the council sit on my form?", "by what date do they have to decide", "Can they just drag it out?"],
    grounds: ["Can my landlord turn us down?", "On what grounds can they say no?", "what excuses do they have to say no"],
    permission: ["Do I need that in writing?", "do i need my housing association's ok", "Have I got a right to exchange?", "Does anyone else legally have to agree?"],
    ring: ["Is a chain of five lawful?", "is there anything in law about three-way swaps"],
    "": ["My landlord charges £520 a month. Is there anything cheaper?", "Does the council own this home?", "I asked for £500 at most", "They want two bedrooms", "Could you put £480 on my card?", "How long is the walk to the harbour?"],
  })) for (const text of texts) assert.equal(lawTopic(text), topic, text);
});

test("a place that the visitor wrote counts more than the model's translation of it", () => {
  for (const [text, place] of [["Darf man in Berlin auch zu dritt tauschen?", "berlin"], ["We're in Northern Ireland.", "northern ireland"], ["What about the Netherlands?", "the netherlands"], ["Is it the same in Wales as in England?", ""], ["Can my landlord refuse?", ""], ["Franceska asks", ""]]) assert.equal(placeIn(text), place, text);
});
