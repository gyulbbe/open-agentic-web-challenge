// Files what a small model wrote on its first runs of our unseen messages once more: at its
// word, and through the checks of the page. It takes some seconds, and no model and no key.
//
//   npm run replay

import "../tests/support/served.mjs";

const { model, replay } = await import("../tests/support/recorded.mjs");
const all = await replay();
const row = (name, { right, wrong, missed, nobodySaid }) => ({ "": name, "facts right": `${right} of ${right + wrong + missed}`, wrong, missed, "nobody said it": nobodySaid });
const sum = (way) => all.map((one) => one[way]).reduce((left, one) => Object.fromEntries(["right", "wrong", "missed", "nobodySaid"].map((key) => [key, (left[key] ?? 0) + one[key]])), {});

console.log(`What ${model} filed for ${all.reduce((sum, { cards }) => sum + cards, 0)} people in ${all.length} rounds of messages that it and we had not seen:`);
console.table([...all.flatMap(({ round, believed, checked }) => [row(`round ${round}, at its word`, believed), row(`round ${round}, after our checks`, checked)]), row("all, at its word", sum("believed")), row("all, after our checks", sum("checked"))].map(({ "": name, ...rest }) => ({ cards: name, ...rest })));
console.log("The checks were improved with the messages of rounds 1 to 5 later. What the page made of each round on the first run stands in docs/MODELS.md.");
