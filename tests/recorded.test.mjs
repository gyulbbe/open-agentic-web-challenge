// What a small model filed on its first runs of our unseen messages, once more through the checks
// of the page. A change to the checks that helps one message must not harm all the others.

import { test } from "node:test";
import assert from "node:assert/strict";
import { replay } from "./support/recorded.mjs";

test("the checks catch what a small model gets wrong, on the recorded answers of six rounds", async () => {
  const all = await replay();
  const [believed, checked] = ["believed", "checked"].map((way) => all.map((one) => one[way]).reduce((sum, one) => ({ right: sum.right + one.right, wrong: sum.wrong + one.wrong, missed: sum.missed + one.missed, nobodySaid: sum.nobodySaid + one.nobodySaid })));
  assert.deepEqual(believed, { right: 1485, wrong: 152, missed: 59, nobodySaid: 896 }, "taken at its word, the model stays what it was");
  assert.ok(checked.right >= 1627, `${checked.right} facts are right`);
  assert.ok(checked.wrong <= 12, all.flatMap(({ round, checked: { slips } }) => slips.map((slip) => `round ${round}: ${slip}`)).join("\n"));
  assert.ok(checked.nobodySaid <= 16, `${checked.nobodySaid} facts that nobody told`);
});
