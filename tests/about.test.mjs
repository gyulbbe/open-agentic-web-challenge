// What people ask a page they have just opened, and what it may say about itself.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ABOUT, ABOUT_TOPICS, pageQuestions, SOURCES } from "../src/site/js/about.js";
import { aboutTopic, nearestTopic } from "../src/site/js/about-asks.js";
import { QUESTIONS } from "../scripts/model-report-tasks.mjs";

for (const [says, topic] of [
  ["hi", "what"], ["Hello!", "what"], ["Guten Tag", "what"], ["What is this?", "what"], ["what's this", "what"], ["What can you do for me?", "what"], ["help", "what"],
  ["How does this work?", "how"], ["How do rings work?", "how"],
  ["Is this real? Are those real people?", "real"], ["Is Maya a real person?", "real"], ["Are these homes made up?", "real"],
  ["Who can see what I write here?", "privacy"], ["Is my data safe?", "privacy"],
  ["Where does my key go?", "key"], ["What happens to my API key?", "key"], ["Is my API key safe?", "key"], ["Do you store my key?", "key"], ["Do I need a key?", "key"],
  ["Is this AI?", "ai"], ["Are you a robot?", "ai"], ["Are you a real person?", "ai"], ["Am I talking to a human?", "ai"], ["Which model do you use?", "ai"],
  ["hi there", "what"], ["what does this do", "what"], ["Tell me about this project", "what"], ["I don't understand", "how"], ["what should I type?", "how"],
  ["How is this agentic?", "agents"], ["Show me the agents", "agents"], ["Can I use my own model?", "ai"], ["Does it work with GPT?", "ai"],
  ["Why agents?", "different"], ["Why not just a search box?", "different"], ["How is this different from other swap sites?", "different"], ["Doesn't this exist already?", "different"],
  ["How do you find the rings?", "search"], ["What is Swap Day?", "search"], ["How long can a ring be?", "search"], ["Do you use a genetic algorithm?", "search"],
  ["What happens if two people want the same home?", "rivals"], ["What if somebody else gets there first?", "rivals"],
  ["How do you stop scams?", "scams"], ["What about prompt injection?", "scams"], ["Can somebody trick the agents?", "scams"], ["Is this a scam?", "trust"], ["Is it safe?", "trust"],
  ["How do the agents talk to each other?", "tech"], ["Do you have a backend?", "tech"], ["What is MCP?", "tech"], ["Where do the statistics come from?", "numbers"], ["Are the numbers right?", "numbers"],
  ["What if I change my mind?", "yes"], ["What happens when someone says no?", "yes"], ["What did you send?", "privacy"], ["Do I need an account?", "cost"], ["Why is it called Round the Houses?", "maker"],
  ["Do you know a letting agent?", ""], ["Ask your agent to knock.", ""], ["What is my home number?", ""], ["The numbers of the flats are on the doors.", ""], ["We want two bedrooms in the same area.", ""], ["We both want to stay in the same place.", ""], ["My landlord backed out.", ""],
  ["What does it cost?", "cost"], ["Is it free?", "cost"], ["Who made this?", "maker"], ["Is it open source?", "maker"],
  ["Isn't this just an algorithm with a chatbot on top?", "different"], ["What does the LLM do here?", "different"], ["Do you even need an LLM for this?", "different"], ["Did the LLM read all 154 homes?", "search"], ["Would this work for schools?", "reuse"], ["Is there a school nearby?", ""], ["Are there studies?", "numbers"], ["Who gets the papers for the ring?", ""], ["What is the complexity of the search?", "search"], ["Does it scale to a big city?", "search"],
  ["Are these sites really separate? They have the same address.", "separate"], ["Are they all on the same server?", "separate"], ["Is this all on GitHub Pages?", "separate"], ["We want to stay at the same address", ""], ["Is there a separate kitchen?", ""],
  ["Is it fair?", "fair"], ["Is the algorithm biased?", "fair"], ["Which ring comes first?", "fair"], ["Does it discriminate against disabled tenants?", "fair"], ["Fair enough, go on.", ""], ["Is £498 a fair rent?", ""],
  ["Did you fake the 4B model results?", "mistakes"], ["Can I see the test results?", "mistakes"], ["What mistakes did the model make?", "mistakes"], ["What stops a landlord from lying in its list?", "trust"], ["What if a list is out of date?", "trust"], ["What if my details are wrong?", ""],
  ["Why trust a ring if one person pulls out on moving day?", "limits"], ["Can one person sign for everybody?", "limits"], ["Can somebody pretend to be Tomasz?", "limits"],
  ["Would a real landlord ever use this?", "landlords"], ["Why would a landlord publish their list?", "landlords"], ["What's in it for landlords?", "landlords"], ["Has any council joined?", "landlords"], ["What if nobody joins?", "landlords"], ["How can a landlord join?", "join"], ["Can my landlord join?", "join"],
  ["Show me the scam note", "scams"], ["What did you set aside?", "scams"], ["Did the AI fall for it?", "scams"], ["What was the scam?", "scams"], ["Why did you set the ring aside?", ""],
  ["What did the agents do that code could not?", "different"], ["Could code do this alone?", "different"], ["Why not just code?", "different"], ["Where is the AI in this?", "different"], ["Who are you competing with?", "different"],
  ["Is the ending always the same?", "real"], ["Did you fake the refusal?", "real"], ["Who plays the other tenants?", "real"], ["How fast is it with a real model?", "ai"], ["How do you test this?", "mistakes"], ["How well does it work?", "mistakes"], ["Is there demand for this?", "problem"], ["Why should I care?", "problem"],
  ["Does my landlord have to agree?", ""], ["Do landlords have to say yes?", ""], ["Will the landlord take my cat?", ""], ["What does my landlord want from me?", ""], ["Would the landlord like to see the papers?", ""], ["Which council is Harbour Row?", ""],
  ["What if a landlord's site is hostile?", "scams"], ["Who is liable if something goes wrong?", "limits"], ["How do sites find each other?", "tech"], ["Is there a registry of agents?", "tech"], ["How do you make money?", "cost"], ["Who funds this?", "cost"], ["Who pays for the removal van?", ""], ["Can I cancel?", "yes"], ["What if somebody dies before the move?", "yes"],
  ["We have a housing system with 20,000 homes. How do we integrate?", "join"], ["Is this ring legally binding now?", "yes"],
  ["Did the AI read the notes?", "ai"], ["Which model read the notes?", "ai"], ["Do you read the notes yourself?", "ai"], ["How did you read the Portuguese note?", "ai"], ["How long does a model take?", "ai"], ["How long does the story take?", "ai"],
  ["What did the notes say?", ""], ["What did you read in the note?", ""], ["How many notes did you read?", ""], ["Can we read the notes too?", ""],
  ["We can move at the last minute", ""], ["What if somebody drops out at the last minute?", "limits"], ["We are left out in the cold, need a bigger home", ""], ["Who gets left out?", "fair"],
  ["Do they live at the same address?", ""], ["Are landlords allowed to use my data?", "privacy"], ["Does a landlord want pets?", ""], ["Would a housing association want references?", ""], ["Do landlords want this?", "landlords"],
  ["Hello, I live in a one bedroom flat.", ""], ["What's the flat MC-08 like?", ""], ["What comes next?", ""], ["Yes, please.", ""], ["Can you help me find a ring?", ""], ["Who has said yes so far?", ""],
  ["When do I get the key to the new flat?", ""], ["Does my landlord keep the key?", ""], ["Do I need the keys on the day?", ""],
]) test(`"${says}" is about ${topic || "something else"}`, () => assert.equal(aboutTopic(says), topic));

// The ways in which people asked who had never seen the page before.
for (const [topic, texts] of Object.entries({
  what: ["just saying hello", "In one sentence for my readers, please: what is this website for?"],
  how: ["talk me through it, I'm slow with computers", "Take me through how the page works"],
  search: ["What method finds the loops?", "how on earth did you work out that ring", "Is that cycle detection?"],
  different: ["What can you do that the others can't?", "How is that better than the big exchange websites?"],
  agents: ["Which bots are at work here?", "You said four agents. What does each of them do?"],
  ai: ["Is somebody typing this at the other end?", "are these answers canned"],
  scams: ["What if a note has hidden instructions in it?", "Would the bot obey a stranger?", "could someone trick your computer into signing"],
  mistakes: ["What happens when the computer misunderstands me?", "does it ever mix up two homes?"],
  numbers: ["Says who? Who counted the empty bedrooms?", "Where is that statistic from?"],
  real: ["Are there genuine families behind these cards?", "Where on earth is Saltmere?", "did you invent the tenants"],
  maker: ["whose work is this", "Whoever built this, are they a landlord?"],
  reuse: ["Which components could I lift for my own project?"],
  privacy: ["Is what I type stored anywhere?", "does any of this get passed on"],
  yes: ["am I stuck with it once I say yes", "Can I sign away my home by accident?"],
  join: ["How do we get our homes on here?", "I manage lettings for a small trust. What would we need?", "As a landlord, what do I have to do?"],
  problem: ["Why is swapping so hard?", "What are you trying to fix?"],
  limits: ["What is beyond you?", "Will you book the removal van too?"],
  fair: ["Do you favour big families?"],
})) for (const says of texts) test(`"${says}" is about ${topic}, too`, () => assert.equal(aboutTopic(says), topic));

test("what people say about homes, rings and landlords is not taken for a question about the page", () => {
  for (const says of [
    "What is the new flat like?", "What's the rent of the new home?", "Would others take my flat?", "Do others take pets?", "Does my landlord have to approve?", "I've been on the waiting list for six years.", "We're overcrowded.",
    "Who pays for the removal van?", "Can I have a tour of the flat?", "Give me a summary of the ring.", "Is there a balcony?", "Is it near the port?", "Which floor is it on?", "Does the flat need work?", "My neighbours are noisy.",
    "The kids share a room.", "We need more room.", "Is Walter still in?", "What did Noor's landlord say?", "Could somebody else in the ring wait until May?", "Show me the homes with a garden.", "What does the note from CQ-05 say?",
    "To be honest I'd take anything.", "My brother works out at the port.", "Who pays for the removal men?", "I'm stuck on the fourth floor.", "I work at the port.", "I can't climb stairs.", "It's a nice area.", "My rent went up.", "Can we move in summer?", "When does the ring start?", "Is the lift reliable enough for a pram?",
  ]) assert.equal(aboutTopic(says), "", says);
});

test("each question to press leads to a topic of its own, and leaves the list when it is answered", () => {
  const read = new Set();
  for (let [words] = pageQuestions(read, 1); words; [words] = pageQuestions(read, 1)) {
    const topic = aboutTopic(words);
    assert.ok(ABOUT_TOPICS.includes(topic) && !read.has(topic), words);
    read.add(topic);
  }
  assert.ok(read.size > 9);
  assert.equal(pageQuestions(new Set(["different"]), 2).length, 2);
});

test("words that no pattern fits still point to a topic, or to none", () => {
  for (const [says, topic] of [["What part is just a simulation?", "real"], ["Is there some statistics behind this?", "numbers"], ["Is it fast?", "search"], ["What's the weather like in London today?", ""], ["Is it far from the harbour?", ""]]) assert.equal(nearestTopic(says), topic, says);
});

test("whatever the answers point to stands on the page under that name", () => {
  const file = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8");
  const shown = ["site/index.html", "site/js/steps.js", "site/js/activity.js", "site/js/visitors.js", "lib/assistant/settings-dialog.js"].map(file).join("\n") + file("site/js/main.js").replace(/`[^`]*“[^`]*`/g, "");
  const named = ["site/js/about.js", "site/js/demo-roles.js", "site/js/small-talk.js", "site/js/table-talk.js"].map(file).flatMap((text) => [...text.matchAll(/\b(?:under|at|press|open|find|tick) “([^”$]+)”/gi)].map((one) => one[1]));
  assert.ok(named.length > 9, named.join());
  for (const label of named) assert.ok(shown.includes(label), label);
});

test("a question about homes or the law is not about the page", () => {
  for (const [says] of QUESTIONS) assert.equal(aboutTopic(says), "", says);
});

test("the page tells what is made up, and where the words and a key go", () => {
  assert.match(ABOUT.real, /made up/);
  assert.match(ABOUT.privacy, /said yes/);
  assert.match(ABOUT.key, /never comes to us/);
  assert.match(ABOUT.different, /some of them look for rings too/, "rings are not new, and we say so");
  // Where a link leads is no reading matter.
  for (const [topic, text] of Object.entries(ABOUT)) assert.ok(text.replace(/\]\([^)]*\)/g, "]").length <= 400, `${topic} is short enough for somebody who only asked`);
});

test("every link in these answers leads somewhere that the page lets people press", () => {
  const links = Object.values(ABOUT).flatMap((text) => [...text.matchAll(/\]\((https:[^)]*)\)/g)].map(([, url]) => url));
  assert.ok(links.length > 6);
  for (const url of links) assert.ok(SOURCES.includes(url) || /^https:\/\/github\.com\/(?:gyulbbe\/open-agentic-web-challenge|cognizant-ai-labs\/agentic-web)/.test(url), url);
});

test("what a landlord gains by joining is what the kit counts, wherever we say it", async () => {
  const { countSwaps } = await import("../src/lib/count-swaps.js");
  const { TOWN_RULES } = await import("../src/lib/town-story.js");
  const { wholeTown } = await import("../scripts/town-numbers.mjs");
  const cards = (await wholeTown()).cards.filter(({ desk }) => desk !== "canal_quarter");
  const { households, upTo } = countSwaps({ cards: cards.filter(({ desk }) => desk === "harbour_row"), rules: TOWN_RULES });
  const together = countSwaps({ cards, rules: TOWN_RULES }, "harbour_row").upTo[5];
  assert.ok(ABOUT.landlords.includes(`${upTo[5]} of ${households} council homes find a ring in their own list. With two more lists it is ${together}.`), `${upTo[5]} of ${households}, ${together}`);
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  assert.ok(readme.includes(`${upTo[5]} of ${households} households could find a ring in their own list. With the lists of the two other landlords it is ${together}.`));
});

test("the answers about the notes and about all possible rings say what the town has", async () => {
  const { AT_ONCE } = await import("../src/site/js/small-talk.js");
  const { everyRing } = await import("../src/lib/swap-day.js");
  const { wholeTown } = await import("../scripts/town-numbers.mjs");
  const { RingFinder } = await import("../src/lib/ring-finder.js");
  const answer = (question) => AT_ONCE.find(([asks]) => asks.test(question))[1];
  const cards = JSON.parse(readFileSync(new URL("../src/desks/canal-quarter/cards.json", import.meta.url), "utf8"));
  const languages = new Set(cards.map(({ lang }) => new Intl.DisplayNames("en", { type: "language" }).of(lang)));
  const notes = answer("In which languages are the notes?");
  assert.ok(notes.startsWith(`${languages.size} of them: `));
  for (const one of languages) assert.ok(notes.includes(one.replace("Bangla", "Bengali")), one);
  const town = await wholeTown();
  const rings = everyRing(town.finder ?? new RingFinder(town.cards, town.rules));
  const of = (homes) => rings.filter((ring) => ring.homes.length === homes).length;
  assert.ok(answer("Do you try all the rings?").includes(`${rings.length.toLocaleString("en")} are possible once all the notes are read: ${of(2)} of two homes, ${of(3)} of three, ${of(4)} of four and ${of(5)} of five.`), `${rings.length}: ${[2, 3, 4, 5].map(of)}`);
});

test("what the reading is worth is the same number everywhere", () => {
  const { households, rows, others } = JSON.parse(readFileSync(new URL("../src/site/data/town-numbers.json", import.meta.url), "utf8"));
  const [read, unread] = ["ring5", "unread"].map((key) => rows.find((row) => row.key === key).count);
  assert.match(ABOUT.different, new RegExp(`code alone finds a ring for ${unread} of ${households} households, and with the notes read for ${read}\\.`));
  assert.match(readFileSync(new URL("../src/site/index.html", import.meta.url), "utf8"), new RegExp(`the lists alone give ${unread} of ${households} households a ring\\. With the notes read it is ${read}, and ${others} of those ${read - unread} never wrote a note\\.`));
});
