// The agents' hands on this page. Each action is small and says in its description when to
// use it. Its result tells an agent what to pass on: "say" is what happened, with the offer
// that comes next, and "now" is the tool to call before answering. Code writes both, so a
// small model never has to count, plan or guess. When a helper's job ends with a result, that
// result is "final": its "say" goes to the front agent as it stands.

import { count, joined, shares } from "./lib/numbers.js";
import { languageName } from "./lib/language.js";
import { FIELDS, isHomeNumber } from "./lib/swap-card.js";
import { NO_SENSE, WARNINGS, warningWords } from "./lib/quotes.js";
import { ringCode } from "./lib/ring-terms.js";
import { wholeList } from "./js/doors.js";
import { LAW_TOPICS, lookUpLaw, namesNoCountry, placeIn } from "./js/law.js";
import { ABOUT, ABOUT_TOPICS, whoAnswers } from "./js/about.js";
import { noted } from "./js/noted.js";

const YEAR = 2027;
/** The answer to one question holds up to three facts: "third floor, no lift". More are counted, not listed. */
const A_FEW = 3;
const text = (description, maxLength = 200) => ({ type: "string", maxLength, description });
const nothing = { type: "object", properties: {}, additionalProperties: false };

/**
 * One property for each fact, with the words that state it and the value they mean. Models
 * of every size fill this in better than a list of {field, value, quote}: each field has
 * its own line of explanation, and copying the words first leads to the right value.
 */
const stated = (description) => ({
  type: "object",
  additionalProperties: false,
  required: ["words", "value"],
  description,
  properties: { words: text("The few words that state it, copied letter for letter in their own language, never translated."), value: text("What those words mean, in the form asked for.", 80) },
});

/** The properties for all facts that an agent may file, or for all but some, and for more that go `after` one of them. */
function factProperties(areas, { without = [], after = {} } = {}) {
  const more = { area: ` Areas: ${Object.keys(areas).join(", ")}.`, areas: ` Areas: ${Object.keys(areas).join(", ")}.`, date: ` The year is ${YEAR}: March starts on ${YEAR}-03-01, and May ends on ${YEAR}-05-31.` };
  return Object.fromEntries(Object.entries(FIELDS).filter(([name]) => !without.includes(name))
    .flatMap(([name, { hint, kind }]) => [[name, stated(hint + (more[kind] || ""))], ...Object.entries(after[name] ?? {})]));
}
/** A small model cannot work out which areas are left when somebody turns one down. It can say which one that is. */
const NOT_AREAS = { want_areas: { not_areas: stated("Areas they do not want to live in, joined by commas.") } };

/** What a line of the card needs, for somebody who wrote "we are expecting a baby". */
const NEEDS = { count: "a number", yesno: "a yes or a no", date: "a date", area: "the name of an area", areas: "the name of an area", outdoor: "none, a balcony or a garden" };

/** The filled-in properties as a list of facts. */
const factsFrom = (args) => Object.entries(args).filter(([name]) => Object.hasOwn(FIELDS, name)).map(([field, { words, value }]) => ({ field, value, quote: words }));

/** Make the page's actions work on one notebook. Tests use a notebook of their own. */
export function actionsFor(notebook, laws) {
  /** What to tell the visitor: what happened, and what the page offers next. After a long answer that gets a paragraph of its own. */
  const say = async (happened = "", offer = undefined) => {
    const next = offer ?? (await notebook.next()).say;
    return `${happened}${!next || !happened ? "" : happened.includes("\n") || happened.length > 200 ? "\n\n" : " "}${next}`;
  };
  const refuse = async (reason) => ({ ok: false, say: await say(reason) });

  const doors = () => Object.values(notebook.desks).map((desk) => ({ landlord: desk.name, link: desk.url, homes: notebook.lists.get(desk.key)?.homes.length ?? "not asked yet" }));

  /** In a mended ring: whose yes to the one before still counts, and who has to answer this one. */
  const afterMending = (ring) => {
    const still = notebook.standing(ring);
    const named = (homes) => homes.map((id) => [notebook.nameOf(id) || id, ...(notebook.nameOf(id) && id !== notebook.card.id ? [`(${id})`] : [])].join(" "));
    return still.length ? { yes_still_counts: named(still), have_to_answer: named(ring.homes.filter((id) => !still.includes(id))) } : {};
  };

  /** The rings on the table, short enough for a small model. Once everybody has signed one, that is the only one that counts. */
  const ringReport = async () => {
    const signed = notebook.papers?.sealed || notebook.isHandedIn ? { said: "everybody in it has said yes" } : {};
    const rings = await Promise.all(notebook.talkedOf.slice(0, 3).map(async (ring) => ({ ring: await ringCode(ring), homes: ring.homes.length, moves: notebook.ringWords(ring), dates: `${ring.window.from ?? "any day"} to ${ring.window.to ?? "any day"}`, ...afterMending(ring), ...signed })));
    const aside = notebook.aside.map(({ code }) => code);
    return { possible_rings: notebook.talkedOf.length, best_rings: rings, ...(aside.length ? { set_aside_by_the_visitor: aside } : {}) };
  };

  /** Who said what to the last ring, and who said no to one before. */
  const answers = () => {
    const { papers, noes, isHandedIn } = notebook;
    if (!papers) return isHandedIn ? "Everybody in the ring that was handed in has said yes." : "Nobody has said yes or no yet, because no ring was put to anybody.";
    const before = noes.filter(({ home }) => !papers.answers.has(home)).map(({ home, name, says }) => ({ home, name, said: "no, to an earlier ring", words: says }));
    // A yes that was kept has no words of its own.
    return [...[...papers.answers].map(([home, one]) => ({ home, name: one.name || "not known yet", said: one.state, ...(one.kept ? { still_counts: "the same move on the same dates as before" } : { words: one.says }) })), ...before];
  };

  /** What a landlord said last, when somebody had a question for it. */
  const lastQuestion = () => {
    const { desk, home, answer, says } = notebook.answers.at(-1);
    return { last_question: { to: notebook.desks[desk]?.name ?? desk, about: home, answer: answer.replace("_", " "), words: says } };
  };

  /** What goes to the visitor's landlord, once everybody has said yes. */
  const PAPERS = "the home numbers, what each home is like, the moves with their dates, and the signatures, but no names";
  const toHandIn = () => ({ to_hand_in: { to: notebook.landlord.name, gets: PAPERS, and_from_the_visitor: "The visitor types their name and tenancy number into that landlord's own window. They never reach this page." } });

  /** What the visitor's landlord has, once a ring is handed in. */
  const handedIn = async () => {
    const { name, code, reference, reply_by: day } = notebook.receipt;
    const now = notebook.isHandedIn ? { next: (await notebook.next()).say } : { out_of_date: "The visitor has changed their card since then, so they have to tell that landlord." };
    return { handed_in: { ring: code, to: name, reference, ...(day ? { answers_by: day } : {}), got: PAPERS, signatures: "That landlord's own window checked every signature again before it gave out the reference.", to_step_back: notebook.toStepBack, ...now } };
  };

  /** What the reader has set aside, and why. Code words it, because the note itself may say anything. */
  const warned = (notes) => notes.filter((one) => one.state === "aside").map((one) => `I set ${one.id} aside: ${warningWords(one.warnings)}.`).join(" ");
  const setAside = () => {
    const words = warned([...notebook.notes.values()]);
    return words ? `${words} Read the note itself under “What the notes say”, below the picture. ` : "";
  };

  /** How many messages have gone to which site. The page lists them word for word. */
  const whatWent = () => {
    const { sent } = notebook;
    return sent.length ? `So far ${count(sent.length, "message has", "messages have")} left this page: ${shares(sent)}. ` : "";
  };

  /** The next note for the reader, or what the whole pile came to. */
  const nextNote = async () => {
    const { note, left, done } = notebook.takeNote();
    if (note) {
      const language = note.lang && note.lang !== "und" ? languageName(note.lang) : "its own language";
      const again = note.again ? " Last time its values were words. Write numbers as digits, dates like 2027-03-01, and otherwise yes or no." : "";
      return { note: { card: note.id, text: note.note }, left, now: `File card ${note.id} with website_file_note before you answer. Copy its words in ${language}.${again}`, fresh: true };
    }
    return { left: 0, say: await say([`I read ${count(done.length, "note")}.`, warned(done)].filter(Boolean).join(" ")), final: true };
  };

  return [
    {
      name: "save_card",
      description: "Save what the visitor says about their own home, household and wishes. Call it when they tell or correct something. Fill in every fact they stated, and leave out what they did not say.",
      effect: "write",
      inputSchema: { type: "object", additionalProperties: false, properties: { home_number: text("The number of their own home, only if they wrote one."), ...factProperties(notebook.areas, { without: ["rooms_needed"], after: NOT_AREAS }) } },
      execute: async ({ home_number: number = "", not_areas: notAreas, ...facts }) => {
        const { dropped, number: known, again, missing } = notebook.saveCard(factsFrom(facts), number, notAreas);
        if (again.length) return { ok: false, now: `The visitor did not write ${joined(again.slice(0, 3).map(({ quote }) => `“${quote}”`))}. Call website_save_card once more with every fact, and copy each of the words from their message letter for letter, ${notebook.foreign ? `in ${notebook.foreign}` : "as they wrote it"}. Translate nothing.` };
        if (missing.length) return { ok: true, saved: [...notebook.filed.keys()], now: `The visitor also says something about ${joined(missing.map((field) => `“${FIELDS[field].label}”`))}. Call website_save_card once more with ${joined(missing)}, and copy their own words for each${notebook.foreign ? ` in ${notebook.foreign}` : ""}. Leave out what they do not say.` };
        // Everything that this message has put on the card, in one call or two.
        const kept = [...notebook.filed.values()];
        if (!kept.length && !known) {
          const { label, kind } = FIELDS[dropped.find(({ why }) => why === NO_SENSE)?.field] ?? {};
          if (kind) return refuse(`I wrote nothing down. “${label}” on your card needs ${NEEDS[kind]}.`);
          // "Nein, das möchte ich noch nicht" tells no fact, and it is an answer.
          const short = await notebook.shortAnswer();
          if (short) return { ok: true, say: short };
          const now = await notebook.withoutFact();
          // An agent that comes back without a fact again would only go on like that.
          return now ? { ok: false, now } : { ...await refuse("I found nothing to write on your card there."), final: true };
        }
        const lost = dropped.filter(({ field }) => !notebook.filed.has(field));
        const left = lost.length ? ` I left out ${count(lost.length, "thing")} that I could not find in those words.` : "";
        const saved = kept.length > A_FEW ? `Saved ${count(kept.length, "fact")} from your own words.` : `Noted. ${noted(kept, notebook.card, notebook.areas)}`;
        const effect = [notebook.effect, notebook.justDown].filter(Boolean).map((one) => ` ${one}`).join("");
        return { ok: true, say: await say(kept.length ? `${saved}${left}${effect}` : `Your home is ${known}.${effect}`), left_out: lost.map(({ field, why }) => `${field}: ${why}`) };
      },
    },
    {
      name: "read_table",
      description: "Read what is on the table now: the visitor's card, the rings, who said yes or no, the landlords with their links, and up to four homes by number. Call it for any question about homes, rings, answers, landlords or what comes next.",
      effect: "read",
      inputSchema: { type: "object", additionalProperties: false, properties: { homes: { type: "array", maxItems: 4, description: "The numbers of homes the visitor asked about, two letters and two digits. Leave it out when they named none.", items: text("A home number.") } } },
      execute: async ({ homes = [] }) => {
        const short = await notebook.shortAnswer();
        if (short) return { ok: true, say: short };
        const offer = await notebook.offer();
        const facts = {
          visitor: { home: notebook.card.id, ...notebook.cardWords() },
          homes: homes.map((id) => String(id).trim().toUpperCase()).filter(isHomeNumber).map((id) => notebook.describeHome(id) || { home: id, is: "not on any list that came in" }),
          lists: doors(),
          ...(notebook.finder || notebook.isHandedIn ? await ringReport() : {}),
          ...(notebook.answers.length ? lastQuestion() : {}),
          ...(notebook.receipt ? await handedIn() : notebook.papers?.sealed && notebook.landlord ? toHandIn() : {}),
          answers: answers(),
        };
        const known = await notebook.ownAnswer(facts);
        const no = !known && await notebook.shortAnswer(true);
        if (no) return { ok: true, say: no };
        const answer = known ? 'If "known" answers what the visitor asked, say just that. If it does not, answer from the other facts' : "Answer the visitor's question from these facts";
        // Nothing comes after the last sentence, because a small model repeats that too.
        return { ok: true, ...facts, ...(known && { known }), answer: `${notebook.foreign && `Write ${notebook.foreign} only. `}${answer}, in one to three short sentences.${offer && ` Then end with this: ${offer}`}` };
      },
    },
    {
      name: "read_doors",
      description: "Read which landlords are on the ring road, each with its link and how many homes it has listed. It says nothing about the visitor.",
      effect: "read",
      inputSchema: nothing,
      execute: async () => ({ ok: true, landlords: doors() }),
    },
    {
      name: "what_if",
      description: "Work out which small change to the visitor's own wishes would open the most rings. Call it when they ask what would help, or when no ring is possible.",
      effect: "read",
      inputSchema: nothing,
      execute: async () => {
        if (!notebook.finder || notebook.gaps().length) return refuse("I can work that out when your card and the lists are here.");
        const { length } = notebook.rings;
        // The search has stopped long before the last ring, so it cannot tell which change opens more.
        if (notebook.many) return { ok: true, say: await say(`At least ${count(length, "ring")} are possible already. You need not give anything.`) };
        const ideas = notebook.whatIf();
        const now = length ? `Now ${count(length, "ring is possible", "rings are possible")}.` : `No ${notebook.aside.length ? "other " : ""}ring is possible yet.`;
        if (!ideas.length) return { ok: true, say: await say(length ? `${now} No single small change opens another.` : "") };
        const [first, gives] = ideas[0].more ? [`Any one of these would open ${length ? "more" : "some"}`, ({ more }) => count(more, length ? "more ring" : "ring")] : ["No small change closes one on what is known. But any one of these makes notes worth reading", ({ notes }) => count(notes, "note")];
        return { ok: true, say: `${now} ${first}:\n${ideas.map((one) => `- Accept ${one.words}: ${gives(one)}`).join("\n")}\n\nCould you live with one of these? Then say so in your own words.` };
      },
    },
    {
      name: "find_rings",
      description: "Look for rings through the visitor's home in the lists that just came in. Call it once, after the partner tools have answered. The lists reach it by themselves.",
      effect: "read",
      inputSchema: nothing,
      slyData: { reads: Object.keys(notebook.desks).map((key) => `swap_list_${key}`), writes: [] },
      execute: async (_, { slyData = {} } = {}) => {
        const { round } = notebook;
        const lists = await Promise.all(round.map((desk) => wholeList(desk, slyData[`swap_list_${desk.key}`])));
        const came = round.filter(({ key }, i) => notebook.takeList(key, lists[i]));
        if (!came.length) return refuse("No list came in.");
        const homes = count(came.reduce((sum, { key }) => sum + notebook.lists.get(key).homes.length, 0), "home");
        if (!notebook.finder) return refuse(`The lists are here, ${homes}, but the visitor's card is not ready.`);
        const silent = round.filter((desk) => !came.includes(desk)).map((desk) => desk.name);
        const { rings } = notebook;
        const pairs = rings.filter((ring) => ring.homes.length === 2).length;
        // With a question still open on the card, "no ring" would only mean "not known yet". And when no note or question could open one, the next step says so itself.
        const none = (await notebook.next()).do === "give" ? "" : ", and no ring is possible on what the lists say";
        const found = notebook.gaps().length ? "" : rings.length ? ` ${notebook.many ? "At least " : ""}${count(rings.length, "ring is possible", "rings are possible")}${pairs ? "" : ", but no plain two-way swap"}.` : ` Nobody in town can swap with you one to one${none}.`;
        return { ok: true, say: await say(`${homes} came in from ${came.length === 1 ? came[0].name : count(came.length, "desk")}.${silent.length ? ` No list came from ${joined(silent)}.` : ""}${found}`), final: true };
      },
    },
    {
      name: "take_note",
      description: "Take the first handwritten note from the pile. Call it once. After that website_file_note brings the others, one by one.",
      effect: "read",
      inputSchema: nothing,
      execute: async () => {
        if (!notebook.notesToRead().length) return refuse("No note needs reading now.");
        notebook.pileNotes();
        return { ok: true, ...await nextNote() };
      },
    },
    {
      name: "file_note",
      description: "File what one note states, and get the next note. Leave words and value empty for what it does not state. Facts and warnings without the note's own words are dropped.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        // A small model that may leave fields out skips the same ones in every note.
        required: ["card", ...Object.keys(FIELDS)],
        properties: {
          card: text("The card's number, such as CQ-05.", 12),
          ...factProperties(notebook.areas),
          ...Object.fromEntries(Object.entries(WARNINGS).map(([kind, { hint }]) => [kind, stated(hint)])),
        },
      },
      execute: async ({ card, ...filed }) => {
        const warnings = Object.keys(WARNINGS).filter((kind) => filed[kind]).map((kind) => ({ kind, quote: filed[kind].words, value: filed[kind].value }));
        const note = notebook.fileNote(String(card).trim().toUpperCase(), factsFrom(filed), warnings);
        // Nothing about the note that was just filed, because the next one is a job of its own.
        return { ok: Boolean(note), ...note ? {} : { why: `There is no note called ${card}.` }, ...await nextNote() };
      },
    },
    {
      name: "use_answer",
      description: "Use the answer that a landlord's site has just given about one of its households. Call it once, straight after the partner tool. The answer reaches it by itself.",
      effect: "write",
      inputSchema: nothing,
      slyData: { reads: ["desk_answer"], writes: [] },
      execute: async (_, { slyData = {} } = {}) => {
        const answer = notebook.useAnswer(slyData.desk_answer);
        if (!answer) return refuse("No answer came in from a landlord.");
        return { ok: true, say: await say(`${answer.who} says: “${answer.says}”`), answer: answer.answer.replace("_", " "), final: true };
      },
    },
    {
      name: "propose_ring",
      description: "Put one ring to every household in it, after the visitor has said yes on the page. Give the ring's code from an earlier result, such as K7PQ-2MX4. Returns who said yes and who said no.",
      effect: "irreversible",
      inputSchema: { type: "object", additionalProperties: false, required: ["ring"], properties: { ring: text("The ring's code.", 12) } },
      execute: async ({ ring: code }) => {
        const ring = await notebook.ringByCode(code);
        if (!ring) return refuse(`Ring ${code} is not possible now.`);
        const papers = await notebook.propose(ring);
        if (papers.dropped) return refuse("Your card changed while the others were answering, so this ring no longer counts.");
        const no = [...papers.answers].filter(([, one]) => one.state === "no").map(([home, one]) => `${one.name} (${home}) says no: “${one.says}”`);
        return { ok: true, say: await say(papers.sealed ? `Ring ${papers.code} is complete.` : `${no.join(" ")} That breaks this ring. The others have said yes.`), everybody_said_yes: papers.sealed, final: true };
      },
    },
    {
      name: "ready_papers",
      description: "Get the signed ring ready for the visitor's own landlord. Call it before you hand a ring in. Returns the partner tool to call and the exact request.",
      effect: "read",
      inputSchema: nothing,
      slyData: { reads: [], writes: ["signed_ring"] },
      execute: async () => {
        const ring = notebook.signedRing();
        if (!ring) return refuse("There is no ring that everybody has signed.");
        const { landlord } = notebook;
        // The page's next step says why, and what to do instead.
        if (!landlord) return refuse("");
        const request = `Please take in ring ${notebook.papers.code}.`;
        return { ok: true, tool: landlord.tool, request, now: `Call ${landlord.tool} with exactly this request: ${request}`, sly_data: { signed_ring: ring } };
      },
    },
    {
      name: "look_up_rights",
      description: "Look up what a country's law says about swapping rented homes. Call it for every question about rights, permission, time limits or money for a swap.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["country", "about"],
        properties: {
          country: text("The country or city they named, such as Sweden or Berlin. England if they named none.", 40),
          about: { type: "string", enum: LAW_TOPICS, description: "money: any money for a swap or for keys, also whether that is allowed. time: how long a landlord has. grounds: for which reasons a landlord may say no. permission: who must agree. ring: is a swap allowed at all, or one of more than two homes." },
        },
      },
      execute: async ({ country, about }) => {
        const words = notebook.said.at(-1) ?? "";
        return lookUpLaw(laws, placeIn(words) || (namesNoCountry(words) ? "" : country), about);
      },
    },
    {
      name: "explain_page",
      description: "Explain this page and its assistant. Call it for a greeting, and for every question about what this is, whom it helps, how it works, what is real or made up, who sees the visitor's words, which AI or agents work here, how rings are found, how this differs from other services, what it does about scams, what a yes means, what happens to an API key, what it costs, who made it or how a landlord can join.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["about"],
        properties: { about: { type: "string", enum: ABOUT_TOPICS, description: "what: what this page does and what you can do, also for a greeting. problem: which problem it solves, and for whom. how: how it works, step by step. real: what is real and what is made up. ai: whether an AI, a script or a person answers, which models work, and in which languages. agents: which agents there are and what each does. different: what is new here, how it differs from other swap services, and why it needs agents. search: how rings are found, how long they can be, and Swap Day. rivals: what happens when two people want the same home. mistakes: what happens when a model is wrong, which parts are code, and what our tests found. fair: whether it is fair, and which ring comes first. limits: what a ring or this page cannot do. scams: what happens to dishonest notes, which ones were set aside here, and what if somebody tries to trick the agents. tech: what it is built on, and how the sites talk to each other. separate: whether the sites are really separate, though they share one web address. numbers: where the statistics come from. trust: why they can trust it, and whether it is safe. yes: what a yes means, and what happens when somebody says no. landlords: why a landlord would join, and whether a real one has. join: how a landlord or a group gets a door here. privacy: where the visitor's words and card go. key: what happens to an API key, and whether one is needed. reuse: which parts other people can use for their own projects. cost: what it costs. maker: who made it, its code and its name." } },
      },
      execute: async ({ about }) => {
        notebook.explained.add(about);
        notebook.curious = true;
        const first = { ai: () => `${whoAnswers(notebook.model)} `, privacy: whatWent, scams: setAside }[about]?.() ?? "";
        return { ok: true, say: await say(`${first}${ABOUT[about]}`, await notebook.offer()) };
      },
    },
  ].map((action) => ({ availability: "local-only", ...action }));
}

export async function registerActions(actions) {
  const { notebook, laws } = await import("./js/app-state.js");
  for (const action of actionsFor(notebook, laws)) actions.register(action);
}
