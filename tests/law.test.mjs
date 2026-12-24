// Every legal answer comes from this table, so its quotes must be the ones in the evidence file.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LAW_TOPICS, lawsFor, lookUpLaw } from "../src/site/js/law.js";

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
  for (const { country } of laws) for (const about of LAW_TOPICS) assert.doesNotMatch(lookUpLaw(laws, country, about).say, /undefined|null|\s\s/, `${country} ${about}`);
});
