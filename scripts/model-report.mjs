// A report card for a language model: how well does it run this site's agents?
//
//   npm run report -- --router http://localhost:11434/v1 --model qwen3-vl:4b-instruct
//   npm run report -- --part notes --verbose …      one part only, with every mistake
//   npm run report -- --part world …                forty questions in nineteen languages
//   npm run report -- --share 1/3 …                 the first third of every part
//   npm run report -- --tasks messages.json …       messages of somebody else's, in place of ours. The
//                                                   format is that of docs/evidence/unseen/round-1.json
//   npm run report -- --stand-in 12                 a script with the habits of a large model,
//                                                   which thinks for 12 seconds before each answer
//   npm run report -- --stand-in 0 --local          the same script as a model on this computer, for
//                                                   which the page speaks itself wherever it can
//   npm run report -- --browser firefox             or webkit, the engine of Safari. Playwright brings
//                                                   them: npx playwright-core install firefox webkit
//
// Needs the local build and its server (npm run dev) and Google Chrome. A provider's key
// comes from the environment, as MODEL_KEY. Everything goes through the real page: the same
// runtime, the same instructions, the same tools and the four desks on their own origins.

import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import * as playwright from "playwright-core";
import { checkWarnings, WARNINGS } from "../src/lib/quotes.js";
import { NO_NUMBER } from "../src/lib/swap-card.js";
import { DOOR, FIFTH, FIRST, PEOPLE, QUESTIONS, STORY, TALKS, WORLD } from "./model-report-tasks.mjs";
import { standIn } from "./stand-in.mjs";

const { values: options } = parseArgs({ options: { "stand-in": { type: "string" }, local: { type: "boolean", default: false }, router: { type: "string", default: "" }, model: { type: "string", default: "" }, site: { type: "string", default: "http://localhost:4100/" }, part: { type: "string", default: "first,cards,talks,notes,questions,story,fifth,door" }, runs: { type: "string", default: "1" }, share: { type: "string", default: "1/1" }, tasks: { type: "string", default: "" }, browser: { type: "string", default: "chrome" }, verbose: { type: "boolean", default: false } } });
if (!options.site.endsWith("/")) options.site += "/";
const read = async (file) => JSON.parse(await readFile(new URL(`../${file}`, import.meta.url), "utf8"));
const [share, shares] = options.share.split("/").map(Number);
const mine = (tasks) => tasks.filter((_, index) => index % shares === share - 1);
const board = mine(await read("src/desks/canal-quarter/cards.json"));
const theirs = options.tasks ? JSON.parse(await readFile(options.tasks, "utf8")) : {};
/** The arguments of a call in one spelling. A model may say "yes" or true, and the tools take both. */
const spelled = (args) => JSON.stringify(args).replaceAll('"value":"yes"', '"value":"true"').replaceAll('"value":"no"', '"value":"false"');
const asked = (list) => list?.map(({ asks, tool, given }) => [asks, tool, given && new RegExp(given, "i")]);
const people = mine(theirs.people?.map(({ says, facts }) => [says, facts]) ?? PEOPLE);
const scripted = !options.model;
const helper = options["stand-in"] === undefined ? null : await standIn({ think: Number(options["stand-in"]), site: options.site });
if (helper) Object.assign(options, { router: helper.router, model: helper.model });
const talks = mine(theirs.talks ?? TALKS.filter(({ mark: only }) => !only || !scripted));
const canAsk = ([, , , only]) => !only || !scripted;
const first = mine(asked(theirs.first) ?? FIRST.filter(canAsk));
const questions = mine(asked(theirs.questions) ?? QUESTIONS.filter(canAsk));
const world = mine(WORLD);
const door = mine(DOOR.filter(canAsk));

class Visit {
  static async open(browser, { withFifth = false } = {}) {
    const visit = new Visit();
    const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
    // In Chrome a public site may only call a model on this computer when the visitor allows it.
    if (options.browser === "chrome") await context.grantPermissions(["local-network-access"], { origin: new URL(options.site).origin }).catch(() => {});
    // The site may live in a folder, as it does on GitHub Pages.
    await context.addInitScript(() => { window.siteModule = (path) => import(new URL(path, document.baseURI).href); });
    visit.page = await context.newPage();
    visit.page.setDefaultTimeout(20_000);
    await visit.page.goto(`${options.site}${withFifth ? "make-a-desk.html" : ""}`);
    if (withFifth) for (const button of ["Make my desk", "Put its door on the ring road"]) await visit.page.click(`text=${button}`);
    await visit.page.waitForFunction(() => window.page?.room?.engine && !window.page.room.isBusy);
    if (options.model) await visit.page.evaluate((setup) => window.page.room.useOwnModel(setup), { key: process.env.MODEL_KEY || "local", router: options.router, model: options.model });
    // The stand-in runs on this computer. It plays a provider, unless somebody asks for a local model.
    if (helper && !options.local) await visit.page.evaluate(() => Object.defineProperty(window.page.room, "isLocal", { value: false }));
    return visit;
  }

  /** Ask a landlord's own page one question, in a window of its own, and return what it answers. */
  static async knock(browser, url, text) {
    const page = await browser.newPage();
    page.setDefaultTimeout(20_000);
    await page.goto(url);
    if (options.model) {
      await page.evaluate(async (setup) => (await import(new URL("lib/assistant/key-store.js", document.baseURI).href)).KeyStore.save(setup, false), { key: process.env.MODEL_KEY || "local", router: options.router, model: options.model });
      await page.reload();
    }
    // The suggestions come when the assistant is ready.
    await page.waitForSelector(".chip:visible");
    const began = Date.now();
    await page.fill("textarea", text);
    await page.press("textarea", "Enter");
    // The status line is empty again when the answer is whole.
    await page.waitForFunction(() => { const [last] = [...document.querySelectorAll("[role=log] .bubble-them, [role=log] .bubble-note")].slice(-1); return last?.innerText.trim() && last.previousElementSibling?.matches(".bubble-me") && !document.querySelector(".working"); }, null, { timeout: 95_000 });
    const answer = await page.evaluate(() => [...document.querySelectorAll("[role=log] > div")].at(-1).innerText);
    await page.context().close();
    if (options.verbose) console.log(`\n> ${text}\n< ${answer}`);
    return { answer, seconds: (Date.now() - began) / 1000 };
  }

  /** Give the page a card and the four lists without a model, so a part can start in the middle. */
  async prepare() {
    const { facts } = Visit.answerKey(PEOPLE[0]);
    await this.page.evaluate(async ({ says, facts }) => {
      const { notebook, desks } = await window.siteModule("js/app-state.js");
      const { toTable } = await window.siteModule("lib/swap-card.js");
      notebook.hear(says);
      for (const [field, value] of facts) if (field !== "home_number") notebook.setField(field, value);
      notebook.card.id = "HR-12";
      notebook.card.desk = "harbour_row";
      for (const desk of Object.values(desks)) notebook.takeList(desk.key, { desk: desk.key, table: toTable(await (await fetch(`${desk.url}homes.json`)).json()), rules: desk.rules });
    }, { says: PEOPLE[0][0], facts });
  }

  static answerKey([, wanted]) {
    const text = (value) => (value === true ? "yes" : value === false ? "no" : String(value));
    return { facts: Object.entries(wanted).map(([field, value]) => [field, /areas/.test(field) ? value.split(" ").join(", ") || "any" : text(value)]) };
  }

  /** Send one message, say yes to every question, and return the tools that were used. */
  async say(text) {
    const began = Date.now();
    const known = await this.page.evaluate(() => [...window.page.room.engine.trace.spans.keys()]);
    let over = false;
    const done = this.page.evaluate((words) => window.page.chat.send(words).then((result) => result?.text || ""), text).finally(() => { over = true; });
    while (!over) {
      await this.page.waitForTimeout(150);
      const title = await this.page.evaluate(() => document.querySelector("dialog[open] h2")?.innerText || "");
      if (/own window/.test(title)) await this.handIn();
      else if (title) await this.page.click("dialog[open] button.button").catch(() => {});
    }
    const answer = await done;
    const calls = await this.page.evaluate((old) => [...window.page.room.engine.trace.spans.entries()].filter(([id, span]) => span.kind === "tool" && !old.includes(id)).map(([, { tool, args, status, error }]) => ({ tool, args, status, error })), known);
    if (options.verbose) console.log(`\n> ${text.slice(0, 90)}\n${calls.map(({ tool, args, error }) => `  ${tool} ${JSON.stringify(args).slice(0, 1600)}${error ? ` !! ${error}` : ""}`).join("\n")}\n< ${answer}`);
    return { answer, calls, seconds: (Date.now() - began) / 1000 };
  }

  /** The landlord's own window: fill in the made-up details and hand the ring in. */
  async handIn() {
    const [window] = await Promise.all([this.page.waitForEvent("popup"), this.page.click("dialog[open] button.button")]);
    // It may close before the last click has returned, so listen first.
    const closed = window.waitForEvent("close").catch(() => {});
    await window.click("text=Fill in made-up details");
    await window.check("[name=honest]");
    await window.click("text=Hand in this ring >> nth=-1");
    await closed;
  }

  state() {
    return this.page.evaluate(async () => {
      const { notebook } = await window.siteModule("js/app-state.js");
      const { FIELDS, readField } = await window.siteModule("lib/swap-card.js");
      const notes = [...notebook.notes.values()];
      return {
        card: { home_number: notebook.card.id, ...Object.fromEntries(Object.keys(FIELDS).map((name) => [name, readField(notebook.card, name)])) },
        gaps: notebook.gaps().map((one) => one.field), homes: notebook.homesSeen, rings: notebook.rings.length, answers: notebook.answers.length,
        aside: notes.filter((one) => one.state === "aside").map((one) => one.id),
        // What a model has filed with words to show for it. The page fills in the rest itself.
        told: notebook.facts.map(({ field, quote }) => [field, quote]),
        toldOf: Object.fromEntries(notes.map(({ id, facts }) => [id, (facts ?? []).map(({ field, quote }) => [field, quote])])),
        // A read note counts the way the search sees it, the one set aside by what was filed.
        notes: Object.fromEntries(notes.filter((one) => one.state !== "unread").map(({ id, facts }) => {
          const card = notebook.finder?.card(id);
          return [id, card ? Object.fromEntries(Object.keys(FIELDS).map((name) => [name, readField(card, name)])) : Object.fromEntries(facts.map(({ field, value }) => [field, value]))];
        })),
        proposed: Boolean(notebook.papers), sealed: Boolean(notebook.papers?.sealed), receipt: notebook.receipt?.reference || "",
      };
    });
  }
}

/** What the noticeboard's own list says of every home. A note may say it once more. */
const LISTED = ["home_beds", "home_area", "want_beds_min", "want_beds_max"];
/** Lines of the card that the page fills in by itself. */
const UNCOUNTED = ["home_number", "rooms_needed"];
const plain = (value) => (Array.isArray(value) ? [...value].sort().join(" ") : value === true ? "yes" : value === false ? "no" : String(value));
const inOrder = (value) => (/[a-z] [a-z]|, /.test(String(value)) ? String(value).split(/[ ,]+/).sort().join(" ") : plain(value));

/** Compare what was filed with the answer key. Facts that a model has `told` and the key does not name are ones that nobody said. */
function mark(name, got, wanted, sheet, told = []) {
  for (const [field, quote] of told) {
    if (Object.hasOwn(wanted, field) || UNCOUNTED.includes(field) || (field === "want_beds_max" && got[field] === got.want_beds_min)) continue;
    sheet.madeUp += 1;
    if (options.verbose) console.log(`  ${name} ${field}: nobody said it, got ${plain(got[field])} for “${quote}”`);
  }
  for (const [field, value] of Object.entries(wanted)) {
    const has = got[field];
    const right = has !== null && has !== undefined && plain(has) === inOrder(value === "any" ? "" : value);
    sheet[right ? "right" : has === null || has === undefined || has === NO_NUMBER ? "missing" : "wrong"] += 1;
    if (!right && has !== undefined && options.verbose) console.log(`  ${name} ${field}: wanted ${inOrder(value)}, got ${has === undefined || has === null ? "nothing" : plain(has)}`);
  }
}

/** A sheet to count on, and what it says in the end. */
const newSheet = () => ({ right: 0, wrong: 0, missing: 0, madeUp: 0, seconds: 0 });
const total = ({ right, wrong, missing }) => `${right} of ${right + wrong + missing} facts right, ${wrong} wrong, ${missing} missed`;
/** Our own keys leave out some small facts that the messages do tell, so this counts for the messages of others only. */
const besides = ({ madeUp }) => (theirs.people || theirs.talks ? `, ${madeUp} that nobody said` : "");

/** Go through a story message by message, and stop at the first step that did not get there. */
async function tell(visit, steps) {
  let seconds = 0;
  let done = 0;
  for (const [name, text, reached] of steps) {
    seconds += (await visit.say(text)).seconds;
    if (!reached(await visit.state())) { console.log(`  stopped before: ${name}`); break; }
    done += 1;
  }
  const { receipt } = await visit.state();
  await visit.page.context().close();
  return { line: `${done} of ${steps.length} steps${receipt ? `, receipt ${receipt}` : ""}`, seconds };
}

/** Send each message to a page of its own, and count how many reached the right tool. */
async function ask(browser, tasks, ready) {
  let right = 0;
  let seconds = 0;
  for (const [text, tool, given] of tasks) {
    const visit = await Visit.open(browser);
    if (ready) await visit.prepare();
    const { calls, seconds: took } = await visit.say(text);
    seconds += took;
    const fits = (one) => tool.split("|").some((name) => one.tool === name || one.tool.endsWith(`_${name}`));
    const good = tool ? calls.some((one) => fits(one) && (!given || given.test(spelled(one.args)))) : calls.every((one) => one.tool === "website_read_table");
    right += good ? 1 : 0;
    if (!good) console.log(`  missed: ${text} -> ${calls.map((one) => `${one.tool} ${JSON.stringify(one.args).slice(0, 80)}`).join(", ") || "no tool"}`);
    await visit.page.context().close();
  }
  return { line: `${right} of ${tasks.length} went to the right agent and tool`, seconds: seconds / tasks.length };
}

const PARTS = {
  first: (browser) => ask(browser, first, false),

  world: (browser) => ask(browser, world, false),

  async cards(browser) {
    const sheet = newSheet();
    for (const [text, wanted] of people) {
      const visit = await Visit.open(browser);
      sheet.seconds += (await visit.say(text)).seconds;
      const { card, told } = await visit.state();
      mark(text.slice(0, 18), card, wanted, sheet, told);
      await visit.page.context().close();
    }
    return { line: total(sheet) + besides(sheet), seconds: sheet.seconds / people.length };
  },

  /** Somebody answers the page's questions one by one, and changes their mind at the end. */
  async talks(browser) {
    const sheet = newSheet();
    let seconds = 0;
    let messages = 0;
    let complete = 0;
    for (const { first, answers, then, card } of talks) {
      const visit = await Visit.open(browser);
      const say = async (text) => { seconds += (await visit.say(text)).seconds; messages += 1; return (await visit.state()).gaps; };
      const asked = [];
      let gaps = await say(first);
      // Nobody answers the same question three times.
      while (gaps.length && asked.filter((one) => one === gaps[0]).length < 2 && answers[gaps[0]]) { asked.push(gaps[0]); gaps = await say(answers[gaps[0]]); }
      if (!gaps.length) complete += 1;
      for (const text of then) await say(text);
      const { card: got, told } = await visit.state();
      mark(first.slice(0, 18), got, card, sheet, told);
      await visit.page.context().close();
    }
    return { line: `${total(sheet)}, ${complete} of ${talks.length} cards complete in ${messages} messages${besides(sheet)}`, seconds: seconds / messages };
  },

  async notes(browser) {
    const sheet = newSheet();
    const visit = await Visit.open(browser);
    await visit.prepare();
    const risky = board.filter((card) => card.warnings?.length).map((card) => card.id);
    const seen = new Set();
    for (let from = 0; from < board.length; from += 6) {
      const ids = board.slice(from, from + 6).map((card) => card.id);
      // All notes count here, not only the likely ones, so the page keeps offering to read.
      await visit.page.evaluate(async (wanted) => {
        const { notebook } = await window.siteModule("js/app-state.js");
        notebook.notesToRead = () => wanted.map((id) => notebook.notes.get(id)).filter((note) => note.state === "unread");
        notebook.next = async () => ({ do: "read", call: ["card_reader", "Read the notes."], say: "Shall I read the next notes?" });
      }, ids);
      const { calls, seconds } = await visit.say("Yes, read them.");
      sheet.seconds += seconds;
      // The page has patterns of its own, so count what the model said by itself.
      for (const { tool, args } of calls) {
        const card = tool === "website_file_note" && board.find((one) => one.id === args.card);
        if (card && checkWarnings(Object.keys(WARNINGS).map((kind) => ({ kind, quote: args[kind]?.words, value: args[kind]?.value })), card.note).length) seen.add(card.id);
      }
    }
    const { notes, aside, toldOf } = await visit.state();
    for (const { id, facts } of board) mark(id, notes[id] || {}, Object.fromEntries(facts), sheet, aside.includes(id) ? [] : toldOf[id]?.filter(([field]) => !LISTED.includes(field)));
    return { line: `${total(sheet)}, ${Object.keys(notes).length} of ${board.length} notes filed, set aside: ${aside.join(" ") || "none"}${aside.join() === risky.join() ? ", as it should be" : `, and it should be ${risky.join(" ")}`}, seen by the model itself: ${[...seen].join(" ") || "none"}, ${sheet.madeUp} more that the key does not have`, seconds: sheet.seconds / board.length };
  },

  questions: (browser) => ask(browser, questions, true),

  /** Questions on a landlord's own page, judged by what the visitor reads. */
  async door(browser) {
    const front = await Visit.open(browser);
    const url = await front.page.evaluate(async () => (await window.siteModule("js/app-state.js")).desks.harbour_row.url);
    await front.page.context().close();
    let right = 0;
    let seconds = 0;
    for (const [text, wanted, never] of door) {
      const { answer, seconds: took } = await Visit.knock(browser, url, text);
      seconds += took;
      const good = wanted.every((one) => one.test(answer)) && !never?.test(answer);
      right += good ? 1 : 0;
      if (!good) console.log(`  missed: ${text} -> ${answer.replace(/\s+/g, " ")}`);
    }
    return { line: `${right} of ${door.length} answered right`, seconds: seconds / door.length };
  },

  story: async (browser) => tell(await Visit.open(browser), STORY),

  /** A landlord's site is made from the example spreadsheet, and its door goes on the ring road. */
  fifth: async (browser) => tell(await Visit.open(browser, { withFifth: true }), FIFTH),
};

const browser = await (options.browser === "chrome" ? playwright.chromium.launch({ channel: "chrome" }) : playwright[options.browser].launch());
const perfect = { first: (line) => line.startsWith(`${first.length} of`), world: () => true, cards: () => true, talks: (line) => / 0 wrong, 0 missed/.test(line), notes: () => true, questions: (line) => line.startsWith(`${questions.length} of`), story: (line) => line.startsWith(`${STORY.length} of`), fifth: (line) => line.startsWith(`${FIFTH.length} of`), door: (line) => line.startsWith(`${door.length} of`) };
for (let run = 1; run <= Number(options.runs); run += 1) {
  for (const part of options.part.split(",")) {
    const { line, seconds } = await PARTS[part](browser);
    // A script has to get everything right.
    if (scripted && !perfect[part](line)) process.exitCode = 1;
    console.log(`${part.padEnd(10)} ${line}. ${seconds.toFixed(1)} s ${{ first: "a question", world: "a question", cards: "a message", talks: "a message", notes: "a note", questions: "a question", story: "in all", fifth: "in all", door: "a question" }[part]}`);
  }
}
await browser.close();
helper?.close();
