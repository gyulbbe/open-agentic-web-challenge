// What would it bring to join? The count that landlords see before they publish anything.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ABOUT, SHEET } from "../src/desk-kit/example.js";
import { countSwaps, joinLists } from "../src/lib/count-swaps.js";
import { cardsFromCsv } from "../src/lib/csv.js";
import { TOWN_AREAS, TOWN_RULES } from "../src/lib/town-story.js";

const town = JSON.parse(readFileSync(new URL("../src/site/data/town.json", import.meta.url), "utf8"));
const saltmere = Object.keys(TOWN_RULES).map((key) => ({ key, areas: TOWN_AREAS, rules: TOWN_RULES[key], homes: town.filter((card) => card.desk === key) }));

/** The kit's example, with short words of its own for the areas, as a real landlord would have them. */
function example(areas = ABOUT.areas) {
  const { cards, problems } = cardsFromCsv(SHEET, { areas, desk: ABOUT.key });
  assert.deepEqual(problems, []);
  return { key: ABOUT.key, areas, rules: ABOUT.rules, homes: cards };
}

test("the example's households find nothing among themselves, and all of them do with the town", () => {
  assert.deepEqual(countSwaps(joinLists([example()])), { households: 4, upTo: { 2: 0, 3: 0, 4: 0, 5: 0 } });
  assert.deepEqual(countSwaps(joinLists([example(), ...saltmere]), ABOUT.key), { households: 4, upTo: { 2: 1, 3: 4, 4: 4, 5: 4 } });
});

test("areas count by their names, not by a landlord's short words for them", () => {
  const own = Object.fromEntries(Object.values(ABOUT.areas).map((name, i) => [`a${i}`, name.toUpperCase()]));
  assert.equal(countSwaps(joinLists([example(own), ...saltmere]), ABOUT.key).upTo[5], 4);
});

test("a longer ring only adds households, and so does another list", () => {
  for (const { key } of saltmere) {
    const alone = countSwaps(joinLists(saltmere.filter((one) => one.key === key))).upTo;
    const joined = countSwaps(joinLists(saltmere), key).upTo;
    for (const homes of [2, 3, 4, 5]) assert.ok(joined[homes] >= alone[homes] && (homes === 2 || joined[homes] >= joined[homes - 1]), `${key}, up to ${homes}`);
  }
});

test("no home counts twice when two lists give it the same number", () => {
  const [first, second] = [example(), { ...example(), key: "another" }];
  assert.equal(joinLists([first, second]).cards.length, 4);
});
