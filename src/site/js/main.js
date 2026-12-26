// The page: puts the notebook, the picture, the steps, the assistant and the visitor's
// questions together.

import { dayWords, spanWords } from "../lib/dates.js";
import { h, fill } from "../lib/dom.js";
import { getJson } from "../lib/get.js";
import { count, countWord } from "../lib/numbers.js";
import { inline, words as inBlocks } from "../lib/assistant/words.js";
import { ChatPanel } from "../lib/assistant/chat-panel.js";
import { Dialogs } from "../lib/assistant/dialogs.js";
import { EngineRoom } from "../lib/assistant/engine-room.js";
import { SettingsDialog } from "../lib/assistant/settings-dialog.js";
import { packLink } from "../lib/ring-terms.js";
import { homeWords, NO_NUMBER } from "../lib/swap-card.js";
import { Activity } from "./activity.js";
import { areas, desks, laws, notebook } from "./app-state.js";
import { demoRoles, ONE_OF_THESE } from "./demo-roles.js";
import { keepCard } from "./keep-card.js";
import { agentAt, findDesk, parcels, readHomes, setDoors } from "./doors.js";
import { lawsFor } from "./law.js";
import { KnownQuestions } from "./nearby.js";
import { OR_ONE_OF_THESE } from "./own-words.js";
import { SOURCES, pageQuestions } from "./about.js";
import { quickAnswers } from "./quick-answers.js";
import { Reading } from "./reading.js";
import { RingTable, ringStrip } from "./ring-table.js";
import { Steps } from "./steps.js";
import { wakeFor } from "./try-desk.js";
import { VISITORS } from "./visitors.js";

const at = (selector) => document.querySelector(selector);
const load = (name) => getJson(new URL(`../data/${name}`, import.meta.url));
const list = new Intl.ListFormat("en-GB", { type: "conjunction" });
/** Between two pieces of work that nobody waits for, so that the page stays quick. */
const breathe = () => new Promise((resolve) => { setTimeout(resolve, 8); });

/**
 * The notebook remembers the visitor's words and the table, so the front agent needs only
 * the last question and its answer. With four messages instead of two, a 4B model answered
 * the wrong question five times out of five.
 */
const LAST_EXCHANGE = 2;

/** What stands in the empty message box before somebody has said anything about their home. */
const EXAMPLE = "I live in a one bedroom flat, four flights up…";

class Page {
  /** What each door in the picture is doing while the agents are out: "knocking" or "answered". */
  doors = new Map();

  async start() {
    this.activity = new Activity(at("#activity"), { desks });
    this.table = new RingTable(at("#ring"), { areas });
    this.reading = new Reading(at("#ring"), { areas, onEnd: () => this.draw() });
    this.steps = new Steps(at("#steps"), { notebook, areas, isDemo: () => this.room?.isDemo, onPaste: (field) => this.paste(field), onDoor: (address) => this.addDoor(address), linkFor: (ring) => this.ringLink(ring) });
    this.dialogs = new Dialogs({ explainVisit: (info) => this.explainVisit(info), describe: (item) => this.describe(item), beside: () => inBlocks(notebook.beside, (url) => this.knows(url)) });
    const askVisits = this.dialogs.askVisits.bind(this.dialogs);
    this.dialogs.askVisits = async (visits) => {
      const allowed = await askVisits(visits);
      for (const desk of Object.values(desks)) {
        const isFor = (visit) => visit.ref === agentAt(desk);
        // A no counts as an answer too, so the page does not offer the same new door for ever.
        if (visits.some(isFor)) notebook.asked.add(desk.key);
        if (allowed.some(isFor)) this.doors.set(desk.key, "knocking");
      }
      this.draw();
      return allowed;
    };
    this.room = new EngineRoom({ base: new URL("./", document.baseURI).href, dialogs: this.dialogs, roles: demoRoles((await load("readings.json")).notes, { desks, areas, isKnown: (fact) => notebook.isOnCard(fact), near: () => notebook.near }), note: (text) => this.prepare(text), ownWords: (didSomething) => notebook.ownWords(didSomething), memory: LAST_EXCHANGE, ...parcels(notebook) });
    this.settings = new SettingsDialog(this.room, { siteName: "Round the Houses", onSaved: (message) => this.chat.connected(message) });
    at("#settings").addEventListener("click", () => this.settings.open());
    at("#settings").disabled = false;
    this.chat = new ChatPanel(at("#chat"), {
      room: this.room,
      name: "the assistant",
      greeting: (isDemo) => `Hello. I help tenants swap homes in a ring.\n\n${isDemo ? "Pick somebody from Saltmere above and use their words. Or tell me about your own home and what you need next. I am a script and read simple English. With an AI model of your own, any language works." : "Tell me about your home and what you need next, in any language. Or pick somebody from Saltmere above, and use their words."}`,
      placeholder: EXAMPLE,
      say: (event) => this.activity.words(event, this.room.span(event.id)),
      language: () => notebook.language,
      knows: (url) => this.knows(url),
      onSettings: () => this.settings.open(),
    });
    this.chat.onSaid = (text, typed) => notebook.hear(text, typed);
    this.chat.onAnswer = (_, bubble) => { notebook.takeReceipt(this.room.engine.slyData.ring_receipt); this.answered = bubble; this.offerNearest(bubble); this.settle(); };
    this.chat.onError = () => { this.offerByHand(); this.settle(); };
    this.room.addEventListener("sent", ({ detail: visit }) => this.sent(visit));
    this.room.addEventListener("ready", () => {
      this.activity.follow(this.room);
      this.room.engine.trace.addEventListener("event", ({ detail }) => this.hear(detail));
      this.draw();
    });
    this.room.addEventListener("idle", () => { this.reading.end(); this.draw(); });
    this.room.addEventListener("busy", () => { at("#side").scrollTo({ top: 0 }); this.draw(); });
    const { isBack, doors } = keepCard(notebook);
    this.activity.before(notebook.sent);
    notebook.addEventListener("change", ({ detail }) => this.onChange(detail));
    this.showPeople();
    this.showExample();
    this.showNumbers();
    this.showLaw();
    this.showWebring();
    // Whoever looks at another page of this site keeps the lists and the ring in this tab.
    document.addEventListener("click", ({ target }) => { const link = target.closest?.("a[href$='.html']"); if (link) link.target = notebook.facts.length ? "_blank" : ""; }, { capture: true });
    for (const link of document.querySelectorAll("[data-be]")) link.addEventListener("click", (event) => { event.preventDefault(); this.be(link.dataset.be); });
    this.draw();
    try {
      const connect = await this.room.open();
      if (connect?.message) this.chat.connected(connect.message);
    } catch (error) {
      this.chat.add("note", `The assistant could not start: ${error.message} You can still do every step with the buttons.`);
    }
    // The questions that the page knows. Nobody has to wait for them, and without them the demo voice only offers less.
    load("known-questions.json").then((known) => KnownQuestions.from(known, breathe)).then((known) => { notebook.known = known; }).catch(() => {});
    const door = new URLSearchParams(location.search).get("desk");
    if (door) await this.offerDoor(door);
    // The visitor has let these in before, in this tab.
    for (const address of doors) if (!Object.values(desks).some(({ url }) => url === address)) await this.addDoor(address).catch((error) => this.chat.add("note", error.message));
    const wanted = location.hash.slice(1);
    if (VISITORS[wanted]) this.be(wanted);
    else if (isBack) this.chat.add("note", `${notebook.isHandedIn ? `Your card, your receipt and the ring that ${notebook.receipt.name} has are still here.` : "Your card is still here. Only the lists have to come in again."} To start anew, press “myself” above the picture.`);
  }

  /** The other sites to which an answer may link: the landlords, the sources of the law and of what the page says about itself, our code and the runtime's. */
  knows({ origin, href }) {
    const sources = laws.flatMap((law) => [law, law.moreThanTwo, law.money]).flatMap((part) => part?.url ?? []);
    return [...Object.values(desks), ...[...sources, ...SOURCES].map((url) => ({ url }))].some(({ url }) => new URL(url).origin === origin) || /^https:\/\/github\.com\/(?:gyulbbe\/open-agentic-web-challenge|cognizant-ai-labs\/agentic-web)(?:\/|$)/.test(href);
  }

  /** Before each message: say which doors the agents may knock on, and what the page offers next. */
  prepare(text) {
    notebook.round = notebook.doors;
    notebook.model = this.room.isDemo ? "" : this.room.setup.model || "the one that this site suggests";
    notebook.modelIsLocal = this.room.isLocal;
    setDoors(this.room.engine, desks, notebook.round);
    return notebook.stepForAgents(text, (words) => this.room.inEnglish(words));
  }

  // --- Whose move is it ------------------------------------------------------------------

  /** The agents work, or somebody waits for them to load. */
  get isBusy() { return this.room.isBusy || this.chat.isEarly; }

  /** Begin as somebody from Saltmere, or as yourself. */
  async be(who) {
    at("#table").scrollIntoView();
    if (this.isBusy) return;
    notebook.begin(who);
    this.room.forget();
    this.activity.clear();
    this.chat.clear();
    this.showPeople();
    if (VISITORS[who]) { this.chat.focus(); await this.chat.send(VISITORS[who].says); this.draw(); return; }
    this.chat.add("them", `Tell me where you live now: bedrooms, stairs or a lift, the area, the rent. Then what you need next, and when you could move. You can also fill in the card by hand.\n\n${list.format(Object.values(areas))} are the areas here.`);
    this.chat.input.focus();
  }

  showPeople() {
    const button = (who, label, title) => h("button", { type: "button", class: `chip ${notebook.who === who ? "border-ink bg-ink text-panel" : ""}`, "aria-pressed": String(notebook.who === who), title, onclick: () => this.be(who) }, label);
    fill(at("#people"), h("span", { class: "font-bold" }, "I am"), Object.entries(VISITORS).map(([who, { name, line }]) => button(who, name, line)), button("own", "myself", "Use your own home and words"));
  }

  // --- The picture and the next step --------------------------------------------------------

  /** A door opens when its own list comes in. It does not wait for the others. */
  hear({ kind, keys = [] }) {
    if (kind !== "sly_data_accepted") return;
    for (const key of keys) if (key.startsWith("swap_list_")) this.doors.set(key.slice("swap_list_".length), "answered");
    this.draw();
  }

  /** The agents are back. */
  settle() {
    this.busy = "";
    this.doors.clear();
    this.draw();
  }

  onChange({ what, byHand, id }) {
    if (what === "proposed") this.busy = what;
    if (what === "reading" || what === "note") {
      if (id) this.reading.show(notebook.notes.get(id), notebook.pile);
      else this.reading.end();
    }
    // In the chat the answer says it. A change by hand has no answer.
    if (byHand && notebook.effect && notebook.effect !== this.lastEffect) this.chat.add("note", notebook.effect);
    if (!byHand) this.steps.leaveForm();
    this.lastEffect = notebook.effect;
    if (what === "sealed") this.turning = true;
    if (what === "begin") { this.turning = false; this.reading.clear(); }
    this.draw();
  }

  /** Draw everything that depends on the notebook. Calls close together make one drawing. */
  draw() {
    this.drawing ??= Promise.resolve().then(async () => {
      this.drawing = null;
      const next = await notebook.next();
      const sight = this.ringInSight(next);
      this.drawTable(sight);
      this.drawInChat(sight);
      this.drawNext(next, next.papers && await this.ringLink(notebook.papers.ring));
      this.steps.render();
      const { list: offers, states } = this.suggestions(next);
      this.chat.suggest(this.isBusy ? [] : offers, states);
      this.chat.input.placeholder = !notebook.facts.length ? EXAMPLE : next.do === "card" ? "Say it in your own words…" : next.do === "done" ? "Ask anything else…" : "Say yes or no, or ask a question…";
    });
    return this.drawing;
  }

  /** The ring that lies on the table, with what each household has said. Null before there is one. */
  ringInSight(next) {
    const { papers, best, card: { id: mine } } = notebook;
    // A reload has brought back the ring that the landlord has, and everybody has signed that one.
    if (!papers && notebook.isHandedIn) return { ring: best, mine, cardOf: (id) => notebook.homeInRing(id), code: notebook.receipt.code, papers: { answers: new Map(best.homes.map((id) => [id, { state: "yes" }])) } };
    // A ring that somebody has just said no to stays on the table until the turn is over.
    const live = papers && (!papers.broken || this.busy === "proposed");
    const ring = live ? papers.ring : best;
    if (!ring || !notebook.finder) return null;
    return { ring, mine, cardOf: (id) => notebook.finder.card(id) || notebook.card, code: live ? papers.code : next.code || (ring.state === "nearly" ? "Nearly" : ""), papers: live ? papers : null };
  }

  drawTable(sight) {
    if (!sight) { this.table.showDesks({ card: notebook.card, desks: Object.values(desks), lists: notebook.lists, doors: this.doors }); return; }
    this.table.showRing(sight.ring, { ...sight, turning: this.turning });
    this.turning = false;
  }

  /** The answer that has brought a new ring, or news of it, shows it too. Only a narrow screen needs that (see ringStrip). */
  drawInChat(sight) {
    const { answered } = this;
    if (!answered || this.isBusy) return;
    this.answered = null;
    const strip = sight && ringStrip(sight.ring, sight);
    const looks = strip?.getAttribute("aria-label") ?? "";
    if (strip && looks !== this.shown) { answered.append(strip); this.chat.toEnd(); }
    this.shown = looks;
  }

  /** The known questions that come closest to the last one, to press, right under the words that announce them. */
  offerNearest(bubble) {
    const words = [...bubble.children].find(({ textContent: text }) => text.endsWith(ONE_OF_THESE) || text === OR_ONE_OF_THESE);
    if (!words || !notebook.near) return;
    if (words.textContent === OR_ONE_OF_THESE) words.classList.add("text-sm", "text-soft");
    words.after(h("div", { class: "my-2 flex flex-wrap gap-2" }, notebook.near.asks.map((ask) => h("button", { type: "button", class: "chip text-left", onclick: () => { this.chat.focus(); this.chat.send(ask); } }, ask))));
    this.chat.toEnd();
  }

  /** The next step in a sentence, with its button. `papers` is the link to a signed ring that the visitor hands in themselves. */
  drawNext(next, papers) {
    const busy = this.isBusy;
    // Nobody can begin as somebody else while the agents work for the one before.
    for (const button of document.querySelectorAll("#people button")) button.disabled = busy;
    const { refusals } = notebook;
    const no = refusals.length ? `${list.format(refusals)} said no. ` : "";
    const work = this.chat.isEarly ? "One moment. The agents are still loading." : this.reading.isOn ? "An agent reads the notes, one at a time. It cannot send anything, whatever a note says." : "The agents are at work. The chat shows what they are doing.";
    const says = busy ? work : next.do === "card" && !notebook.facts.length ? "Start with your card: say it in the chat, or fill it in by hand below." : no + next.say;
    this.nextHadFocus ||= at("#next").contains(document.activeElement);
    // A screen reader reads this aloud whenever it changes, so the same words are not written twice.
    if (busy && at("#next").textContent === says) return;
    fill(at("#next"), h("p", { class: "text-lg leading-snug" }, inline(says)), busy ? null : h("div", { class: "mt-3 flex flex-wrap items-center gap-3 empty:hidden" }, this.nextButtons(next, papers)));
    if (busy) return;
    // The button for the next step takes the place of the one that was pressed.
    if (this.nextHadFocus && document.activeElement === document.body) at("#next button")?.focus({ preventScroll: true });
    this.nextHadFocus = false;
  }

  nextButtons(next, papers) {
    const quiet = (label, onclick) => h("button", { type: "button", class: "button-quiet", onclick }, label);
    const read = [...notebook.notes.values()].filter((note) => note.state !== "unread");
    const aside = read.filter((note) => note.state === "aside").length;
    const isDone = next.do === "done";
    return [
      next.button ? h("button", { type: "button", class: "button", onclick: () => this.chat.send(next.message, { own: false, states: Boolean(next.states) }) }, next.button) : null,
      papers ? h("a", { class: "button", href: papers, target: "_blank", rel: "noopener" }, "Open the papers") : null,
      read.length && !notebook.papers ? quiet(`See the ${count(read.length, "note")}${aside ? `, ${countWord(aside)} set aside` : ""}`, () => this.steps.showNotes()) : null,
      // Whoever has gone through the story with the script can now see a model do it.
      isDone && VISITORS[notebook.who] ? (this.room.isDemo
        ? h("button", { type: "button", class: "button", onclick: () => this.settings.open() }, "Play it with a real model")
        : quiet("Play it again", () => this.be(notebook.who))) : null,
      isDone ? quiet("Watch it turn", () => { this.turning = true; this.draw(); }) : null,
    ];
  }

  /** Messages to press instead of typing them, and which of them say something about the visitor. */
  suggestions(next) {
    // The page's question for their card comes first, when they have begun with their own.
    const answers = notebook.who === "own" || notebook.facts.length ? quickAnswers(next.field, Object.values(areas)) : [];
    if (answers.length) return { list: answers, states: answers };
    if (next.whoTakes) { const theirs = next.whoTakes.slice(0, 3).map((name) => `My landlord is ${name}.`); return { list: theirs, states: theirs }; }
    const more = [];
    if (next.message) more.push(next.message);
    if (next.do === "propose") more.push("Show me another ring.");
    if (notebook.finder && !["card", "give", "stuck"].includes(next.do) && !notebook.papers) more.push("What if I gave a little?");
    // Somebody who asks about the page gets the next such questions to press.
    if (!notebook.facts.length || notebook.curious) more.push(...pageQuestions(notebook.explained, 2));
    if (!notebook.facts.length) more.push("Is a ring of four legal in England?");
    return { list: more.slice(0, 3), states: next.states ? [next.message] : [] };
  }

  // --- What the visitor is asked ---------------------------------------------------------------

  /** What one visit gives away. What goes along is settled in one place, for this sheet and for the visit itself (doors.js). */
  explainVisit({ along, requestText }) {
    if (along.includes("signed_ring")) {
      const papers = `${countWord(notebook.papers.ring.homes.length)} home numbers, what each home is like, the dates and the signatures`;
      return { goes: `These words, and the signed ring: ${papers}.`, not: "Any name, this chat, or the rest of your card.", along: `the signed ring, with ${papers}` };
    }
    if (/\b(?:list|homes\.json)\b/.test(requestText) && !/\d/.test(requestText)) return { goes: "These words, and nothing else.", not: "Your card, your name or this chat.", along: "" };
    // Asking whether a household would take the visitor's home means describing that home.
    const mine = notebook.card.id === NO_NUMBER ? "this home" : notebook.card.id;
    return { goes: !requestText.includes(mine) ? "These words, and nothing else." : mine === notebook.card.id ? "These words. They carry your home's number, but not your name." : "These words. They describe your home, but do not say whose it is.", not: "Anything else that you have told this page.", along: "" };
  }

  /** Keep what goes to another site in the list that everybody can check. */
  sent(visit) {
    notebook.goesTo(visit.peerLabel);
    this.activity.sent(visit.peerLabel, visit.requestText, this.explainVisit(visit).along);
  }

  /** Put an action that cannot be undone into the visitor's words. */
  async describe({ action, arguments: args }) {
    if (action !== "propose_ring") return null;
    const ring = await notebook.ringByCode(args.ring);
    if (!ring) return { refusal: `Ring ${args.ring} is not possible now. Nothing was sent.` };
    const mine = notebook.card.id;
    const move = ring.moves.find((one) => one.from === mine);
    const others = ring.homes.filter((id) => id !== mine);
    const standing = notebook.standing(ring);
    const kept = others.filter((id) => standing.includes(id));
    const asked = others.filter((id) => !standing.includes(id));
    // In a mended ring the visitor's own yes may still stand. Then only the others are asked.
    const again = standing.includes(mine);
    const from = mine === NO_NUMBER ? "your home" : mine;
    return {
      title: again ? `Ask ${list.format(asked)} about ring ${args.ring}?` : `Say yes to ring ${args.ring}, and ask the others?`,
      text: `${again ? `Your own yes still stands: you leave ${from} and get ${move.to}, on the same dates.` : `You would leave ${from} and get ${move.to}: ${homeWords(notebook.finder.card(move.to), areas)}.`}${kept.length ? ` The ${kept.length === 1 ? "yes" : "yeses"} of ${list.format(kept)} still ${kept.length === 1 ? "stands" : "stand"} too.` : ""}${notebook.warning(ring)} A yes here is no contract: every landlord has to agree in writing before anybody moves.`,
      details: h("div", { class: "space-y-3" }, this.steps.moves(ring),
        h("p", {}, `Everybody moves ${spanWords(ring.window)}.`),
        h("p", {}, `In this demo the page answers for ${list.format(asked)}, so nothing leaves it. Real people would get this ring and your yes, signed in this browser, but not your name.`)),
      yes: again ? "Yes, ask them" : "Yes, ask everyone",
      no: "Not this one",
      onNo: () => notebook.setAside(ring, args.ring),
    };
  }

  // --- One more landlord -------------------------------------------------------------------------

  /** Put a landlord's desk on the ring road, for as long as this tab is open. Throws a sentence for the visitor. */
  async addDoor(address) {
    if (this.room.isBusy) throw new Error("The agents are at work. Add the door when they have finished.");
    await wakeFor(address);
    const desk = await findDesk(address, desks);
    notebook.addDesk(desk);
    // The agents' actions name the desks, so the network has to be loaded again.
    await this.room.reload();
    const isDone = notebook.isHandedIn || notebook.papers?.sealed;
    this.chat.add("note", isDone ? h("p", {}, `${desk.name} has a door on the ring road now. The ring on the table is complete, so nobody knocks there for it. `, h("button", { type: "button", class: "link", onclick: () => this.be(VISITORS[notebook.who] ? notebook.who : "maya") }, `Begin again as ${VISITORS[notebook.who]?.name ?? "Maya"}`), " to try the new door.")
      : `${desk.name} has a door on the ring road now. Nobody has knocked on it yet.`);
  }

  /** A link may bring a landlord's address along. Another site is read only after a yes. */
  async offerDoor(address) {
    // A desk that was just made on this site's own page lies in this site's folder.
    const here = new URL("./", document.baseURI).href;
    const own = address.startsWith(here) && new URL(address).href.startsWith(here);
    const answer = own ? "yes" : await Dialogs.ask({
      title: "One more landlord?",
      body: [h("p", {}, "This link wants to put another landlord's door on the ring road:"), h("p", { class: "bg-sunk p-2 font-mono text-sm break-all" }, address), h("p", {}, "If you agree, this page reads the desk's public file there. Nothing about you goes along.")],
      buttons: [{ value: "yes", label: "Add this door" }, { value: "", label: "Not now", quiet: true }],
    });
    if (answer === "yes") await this.addDoor(address).catch((error) => this.chat.add("note", error.message));
  }

  // --- Without the assistant ---------------------------------------------------------------------

  /** Offer to do the same step with plain code, when the model or the network fails. */
  async offerByHand() {
    const next = await notebook.next();
    if (!["knock", "propose"].includes(next.do)) return;
    this.chat.add("note", h("p", {}, "You can also ", h("button", { type: "button", class: "link", onclick: () => this.byHand(next) }, "do this step without the assistant"), "."));
  }

  async byHand(next) {
    if (next.do === "propose") {
      if (await this.dialogs.confirm([{ action: "propose_ring", origin: location.origin, arguments: { ring: next.code } }])) await notebook.propose(next.ring);
      return;
    }
    const visits = notebook.doors.map((desk) => ({ ref: agentAt(desk), peerLabel: desk.name, peerOrigin: desk.url.replace(/^https?:\/\/|\/$/g, ""), requestText: "GET homes.json", along: [], desk }));
    for (const visit of await this.dialogs.askVisits(visits)) {
      const { desk } = visit;
      try {
        this.sent(visit);
        notebook.takeList(desk.key, { desk: desk.key, table: await readHomes(desk), rules: desk.rules });
      } catch { this.chat.add("note", `${desk.name} did not answer.`); }
    }
    this.settle();
  }

  async paste(field) {
    const count = notebook.pasteAdverts(field.value);
    if (!count) { field.setCustomValidity("Paste at least one advert of a sentence or two."); field.reportValidity(); return; }
    field.value = "";
    await this.chat.send(`Read the ${count === 1 ? "advert" : `${count} adverts`} I pasted.`);
  }

  async ringLink(ring) {
    return `${new URL("ring.html", document.baseURI).href}#${await packLink(notebook.ringForLink(ring))}`;
  }

  // --- The rest of the page --------------------------------------------------------------------------

  /** The ring in the headline, which goes round by itself. */
  showExample() {
    const card = (id, desk, beds, stairs, lift, area, outdoor, mine) => ({ id, desk, mine, home: { beds, stairs, lift, area, rent: null, pets: true, outdoor } });
    const homes = { "HR-12": card("HR-12", "harbour_row", 1, 4, false, "harbour", "none", true), "CQ-05": card("CQ-05", "canal_quarter", 2, 0, true, "canalside", "balcony"), "MC-08": card("MC-08", "millrace", 3, 1, false, "ropewalks", "garden"), "SB-07": card("SB-07", "saint_brigids", 1, 0, false, "hill", "garden") };
    const names = { "HR-12": "Maya", "CQ-05": "The Duartes", "MC-08": "Walter", "SB-07": "Tomasz" };
    const picture = new RingTable(at("#show"), { areas });
    const show = (turning) => picture.showRing({ homes: Object.keys(homes), window: { from: "2027-02-01", to: "2027-04-15" } }, { cardOf: (id) => homes[id], mine: "HR-12", names, code: "Four homes", turning });
    show(false);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => { if (!document.hidden && !at("#show").matches(":hover")) show(true); }, 6000);
  }

  async showNumbers() {
    const { households, rows, sameDay } = await load("town-numbers.json");
    const words = { own: "A two-way swap inside their own landlord's list", pair: "A two-way swap with anybody in town", ring3: "A ring of up to three", ring4: "A ring of up to four", ring5: "A ring of up to five", unread: "The same, if nobody reads the notes" };
    fill(at("#numbers"), h("table", { class: "w-full border-separate border-spacing-y-1.5 text-left" },
      h("caption", { class: "pb-2 text-left font-bold" }, `Of ${households} made-up households in Saltmere, how many can find a swap?`),
      h("tbody", {}, rows.map(({ key, count }) => h("tr", {}, h("th", { scope: "row", class: "w-[45%] pr-4 align-middle text-[0.97rem] leading-tight font-normal" }, words[key]),
        h("td", { class: "align-middle" }, h("div", { class: "flex items-center gap-2" }, h("div", { class: `h-7 rounded-r-sm ${/ring/.test(key) ? "bg-accent" : "bg-soft"}`, style: { width: `${(count / households) * 84}%` } }), h("strong", {}, count))))))),
    h("p", { class: "mt-2 text-sm text-soft" }, "Counted by the same code that looks for your ring, as if nobody else were moving. When everybody moves on one day, rings compete for the same homes: then it is ", h("strong", {}, sameDay.most), ` at most, on the best of ${sameDay.days} Mondays. That is `, h("a", { class: "link", href: "swap-day.html" }, "Swap Day"), ". Two of the 154 cards are scams and are left out. A made-up town proves the arithmetic, not how a real town behaves."));
  }

  showLaw() {
    const select = at("#country");
    const places = new Map();
    // The first record of a country is its main rule and gives the name.
    for (const law of laws) if (!places.has(law.code)) places.set(law.code, law.country);
    fill(select, [...places].map(([code, name]) => h("option", { value: code }, name)));
    const show = () => {
      const [law, second] = lawsFor(laws, select.value);
      const quote = (part, title) => (part?.quote ? h("figure", { class: "border-l-4 border-ink pl-4" }, h("figcaption", { class: "font-bold" }, title), h("blockquote", { class: "mt-1" }, `“${part.quoteEn || part.quote}”`), h("p", { class: "mt-1 text-sm" }, h("a", { class: "link", href: part.url, target: "_blank", rel: "noopener noreferrer" }, part.cite), part.quoteEn ? ". Our translation." : "")) : null);
      const row = (term, text) => h("div", { class: "grid gap-x-4 py-2 sm:grid-cols-[10rem_1fr]" }, h("dt", { class: "font-bold" }, term), h("dd", {}, text));
      fill(at("#law-words"), h("dl", { class: "mb-5 divide-y divide-line border-y-2 border-ink" }, row("More than two", law.moreThanTwo.status), row("For whom", law.tenants), row("Who must agree", law.whoMustAgree), row("Time limit", law.timeLimit), row("Money", law.money.status === "not checked" ? "We have not checked." : law.money.status)),
        h("div", { class: "space-y-4" }, quote(law.moreThanTwo, "On more than two homes"), quote(law, "The rule"), quote(law.money, "On money"), second ? quote(second.moreThanTwo, second.country) : null),
        h("p", { class: "mt-4 text-sm text-soft" }, `Read on ${dayWords(law.readOn)}.`));
    };
    select.addEventListener("change", show);
    show();
  }

  showWebring() {
    const all = Object.values(desks);
    fill(at("#webring"), "◀ ", h("a", { class: "link", href: all.at(-1).url }, all.at(-1).name), " | ", h("a", { class: "link", href: all[Math.floor(Math.random() * all.length)].url }, "A random door in the Saltmere ring"), " | ", h("a", { class: "link", href: all[0].url }, all[0].name), " ▶");
  }
}

window.page = new Page();
await window.page.start();
