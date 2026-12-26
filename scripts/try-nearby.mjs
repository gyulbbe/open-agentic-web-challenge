// How often does the demo voice, which is a script, give the right answer to a question in
// words that it has never seen? data/known-questions.json holds the questions that the page
// can answer, nearly all of them with some twelve other ways to ask them. Coding agents wrote
// those without having seen the code. This asks every one of them at its moment of Maya's
// story, with an index that was made without a quarter of the ways, the asked one among them.
//
//   npm run try-nearby          it takes some minutes, and no model and no key

import "../tests/support/served.mjs";

const { ask, read, upTo } = await import("../tests/support/town.mjs");
const { KnownQuestions } = await import("../src/site/js/nearby.js");

const PARTS = 4;
const known = read("site/data/known-questions.json");
const whole = await KnownQuestions.from(known);
const indexes = [];
for (let part = 0; part < PARTS; part += 1) indexes.push(await KnownQuestions.from(known.map((one) => ({ ...one, ways: one.ways.filter((_, i) => i % PARTS !== part) }))));

/** What the demo voice says at one moment of the story, without the question for the next step. */
async function answer(at, words, index) {
  const notebook = await upTo[at]();
  notebook.known = index;
  const { say, short = say } = await notebook.next();
  const { text } = await ask(notebook, words);
  return { text: text.replace(short, "").replace(say, "").trim(), offers: notebook.near?.asks ?? [] };
}

/** One answer often has a sentence more at its end, so its beginning has to do. */
const LONG_ENOUGH = 48;
const kinds = {
  "the right answer": ({ isRight, text }) => isRight && !text.startsWith("I read that as"),
  "the right answer, after “I read that as …”": ({ isRight }) => isRight,
  "no answer, but the right question to press": ({ text, isOffered }) => isOffered && text.endsWith("Do you mean one of these?"),
  "another answer, with the right question to press below": ({ text, isOffered }) => isOffered && text.endsWith("Or do you mean one of these?"),
  "no answer": ({ text }) => /did not (?:understand|get) that/.test(text),
  "another answer": () => true,
};

const counts = { without: {}, with: {} };
for (const { at, ask: question, ways } of known) {
  const right = (await answer(at, question, whole)).text.slice(0, LONG_ENOUGH);
  for (const [i, way] of ways.entries()) for (const [name, index] of [["without", null], ["with", indexes[i % PARTS]]]) {
    const { text, offers } = await answer(at, way, index);
    const kind = Object.keys(kinds).find((one) => kinds[one]({ text, isRight: right !== "" && text.includes(right), isOffered: offers.includes(question) }));
    counts[name][kind] = (counts[name][kind] ?? 0) + 1;
  }
}
const all = known.reduce((sum, { ways }) => sum + ways.length, 0);
const share = (count = 0) => `${count} (${Math.round((100 * count) / all)}%)`;
console.log(`${all} ways to ask ${known.length} questions. What the demo voice says to them:`);
console.table(Object.fromEntries(Object.keys(kinds).map((kind) => [kind, { "without the index": share(counts.without[kind]), "with it": share(counts.with[kind]) }])));
