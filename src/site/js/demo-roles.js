// The demo voice's scripts for this site's four agents, and the desk's. Each one follows
// the instructions in network.hocon with real tool calls. No model is behind it, and the
// page says so.

import { plainWarnings, WARNINGS } from "../lib/quotes.js";
import { deskRole } from "../lib/assistant/desk-role.js";
import { anyWillDo } from "../lib/any-will-do.js";
import { languageOf } from "../lib/language.js";
import { isWeekly } from "../lib/rents.js";
import { inOurWords } from "../lib/spelling.js";
import { plainAnswer, stepsBack } from "../lib/yes-no.js";
import { FIELDS, homeNumbersIn } from "../lib/swap-card.js";
import { aboutTopic } from "./about-asks.js";
import { agreesFirst, agreesTo, askedByName, refusesFirst } from "./agrees.js";
import { homesIn } from "./area-names.js";
import { asksSomething, asksWhatIf, asksWhatNext, onlyAsked, onlyDoubts, ORDERS } from "./asking.js";
import { ANY } from "./filing.js";
import { lawTopic } from "./law.js";
import { stated } from "./others.js";
import { nearestAnswer, OR_ONE_OF_THESE } from "./own-words.js";
import { saysItself } from "./page-line.js";
import { asArguments, asWholeNote, livesIn, onlyAnAmount, readPlainly } from "./plain-reader.js";
import { NO_ANSWER } from "./several.js";
import { aboutTheStep, AT_ONCE, CHANCES, CLEARS, isAtOnce, OFFERED, SMALL_TALK } from "./small-talk.js";
import { asksWhatGoes, meantHome, tableTalk } from "./table-talk.js";
import { isWorry } from "./worries.js";

const role = (opening, answer) => ({ knows: (instructions) => instructions.trimStart().startsWith(opening), answer });
const CODE = /\b[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}\b/;
/** Words of somebody who tells about themselves, also inside a question. */
const OWN = /\b(?:my|our|(?:i|we)(?:'m|'re|'ve| am| are| have| live| rent| pay| need| want| (?:go|pay) up to))\b/i;
/** With one of these a country is about its law, and not about its weather. */
const LAWFUL = /\b(?:laws?|legal|illegal|allowed|rights?|rules?|swap\w*|exchang\w*|tenan\w+|landlords?|rings?|can (?:i|we)|may (?:i|we)|possible|work)\b|^\W*(?:and|what about|how about)\b/i;
const SHOW_ME = /^\W*(?:(?:ok|okay|just|only|please|can you|could you|then|now|and)\W+)*(?:show|list|give|find) (?:me |us )?(?:all |only |just )?(?:the|any|some|every|all|which|what|homes|flats)\b/i;
/** "Don't read the notes" and "nobody should knock" start nothing. */
const NEGATIVE = /\b(?:\w+n['’]t|(?:do|ca|wo|did|should|must)nt|not|never|no|nobody|without)\b/i;
/** What asks for nothing but the step on offer. */
const ON = /^(?:(?:so|and|ok(?:ay)?|how|what|can|could|should|do|would) )*(?:(?:we|i|you|to) )*(?:do |can )?(?:fix|mend|repair|save|solve|go on|carry on|continue|proceed|move on)\b|^\W*(?:(?:ok(?:ay)?|so|right|now|let['’]s) )?(?:ok(?:ay)?|yes|sure|go|start|begin|next|ready)\W*$|\b(?:are we|is it|is that|is this) (?:all )?(?:done|finished|over|complete|it)\W*$|^\W*(?:and |but |so )?(?:(?:to|for) whom?|who (?:to|for))\b|^\W*(?:(?:then|so|ok(?:ay)?|please|can you|just) )*(?:find|get|look for|try) (?:someone|somebody|anyone|anybody) (?:else|different)\b/i;
/** Nobody knows everything about a home by heart, and nobody has to decide at once. */
const UNSURE = /^\W*(?:(?:h+m+|well|um+|er+)\W+)?(?:(?:i|we) )?(?:dunno|don['’]?t know|do not know|not sure|no idea|no clue|unsure|(?:i['’]m|we['’]re) not sure|skip|pass|whatever|it depends|depends|hard to say|maybe|perhaps|(?:need|have) to think|not convinced)\b|^\W*h+m+\W*$|\b(?:not sure|in two minds|undecided)\b[^?]{0,10}$/i;
const COUNTRIES = /\b(england|wales|scotland|northern ireland|sweden|netherlands|austria|vienna|germany|berlin|denmark|france|norway|oslo|ireland|dublin|italy|florence|south korea|korea|london|uk|spain|portugal|poland|japan|canada|usa|the us|united states|america|australia|new zealand|switzerland|belgium|finland|iceland|czechia|hungary|romania|greece|turkey|ukraine|india|china|brazil|mexico|south africa|paris|stockholm|amsterdam)\b/i;

/** The plain text of another agent's answer. */
function said({ data, text }) {
  if (typeof data === "string") return data;
  return data?.text || (data && typeof data === "object" ? data.message || "" : text);
}

const declined = (one) => /^The visitor declined/.test(said(one));
/** Errors that only the makers of the runtime can do something with: "Invalid arguments.want_areas.value." */
const TECHNICAL = /^(?:(?:Invalid|Missing|Unexpected|Unknown|Unsupported|Unsafe|Action|Website action|Policy|Failed to fetch)\b|\w*Error\b)/;
const BROKEN = "That did not work, and nothing was sent. Please say it in other words, or fill it in by hand under “Your card”, below the picture.";
function failure({ data, status, text }) {
  if (status === "cancelled") return "All right, nothing was sent.";
  if (data?.ok === false) return data.say || data.reason;
  const error = /^Error from/.test(text) ? text.replace(/^Error from tool '[^']*':\s*/, "") : "";
  return TECHNICAL.test(error) ? BROKEN : error;
}

const NOT_ENGLISH = "I am the demo voice, a script, and I read simple English only. A real model reads any language: open AI model settings to use one.";
const NOT_KNOWN = "I am the demo voice, a script, and I did not understand that.";
const TRY = "Try “Why agents?”, “Is this real?” or “Is a ring legal in England?”, or ask me about a home, a landlord, a ring or who sees your words.";
const REAL_MODEL = "A real model understands far more: open AI model settings to use one.";
/** So many words are few enough for an answer that only shares one of them, such as "What's in the notes?" */
const SHORT = 7;
/** After one of these the page shows the known questions that come closest, to press. */
export const ONE_OF_THESE = "Do you mean one of these?";
/** Words of somebody who wants to know something, and does not answer the page's own question. */
const WANTS_TO_KNOW = /\?\s*$|^\W*(?:please )?(?:how|what|why|when|who|where|which|is|are|can|could|do|does|will|would|give|tell|show|describe|explain|list)\b/i;
/** "What else do you need from me?" */
const WHAT_ELSE = /^(?!.*\bcan you\b).*\b(?:what|anything)\b.*\b(?:else|more|missing|left|still)\b.*\b(?:you|need|know|say|tell|do|card)\b|\bwhat(?:['’]s| is)(?: still)? missing\b|\b(?:is|was) that (?:all|enough|it|everything)\b|\bis (?:my card|it) (?:complete|ready|full)\b/i;
/** The field that one of the page's questions asks for, if it is about the card. */
const asksForFact = (question) => Object.values(FIELDS).find(({ ask }) => ask && question.startsWith(ask));
/** "I don't mind" answers the page's question about areas or stairs, when that was its last one. */
function anyOfThem(request, question) {
  const field = anyWillDo(request) && Object.keys(ANY).find((name) => question.includes(FIELDS[name].ask));
  return field ? [{ field, value: ANY[field], quote: request.trim() }] : [];
}
/** What is enough for an answer to one of the page's questions about the card. */
const ENOUGH = { count: "A number is enough.", area: "One name is enough.", areas: "One name is enough, or “anywhere”." };

/** "42 bedrooms" */
const COUNTED = /\b\d{2,} ?-?(?:bed(?:room)?s?|rooms?|flights?|floors?|stairs|storeys?)\b/i;
/** What to say to words that no rule here knows. The second time it is short, and while the page asks for a fact it says what would do. */
function lost(request, question, before, { asks: offers = [], isClose = false }) {
  const { kind, max } = asksForFact(question) ?? {};
  if (UNSURE.test(request)) return kind ? "A rough answer will do, and you can change it at any time." : "Take your time. Nothing happens before you say yes, and you can ask me about anything on the table first.";
  if (kind && stepsBack(request) && /\b(?:undo|back|mind)\b/i.test(request)) return "Just say it again the right way, such as “My rent is £451”. You can also change it by hand under “Your card”, below the picture.";
  if (plainAnswer(request) === "no") return kind ? "All right. If you would rather watch first, press “Maya” above the picture." : "All right.";
  const [figure] = /[\d,]*\d(?:\.\d+)?/.exec(request) ?? [];
  if (kind === "count" && (onlyAnAmount(request) || (figure > max && COUNTED.test(request)))) return `${figure} is more than I can write down there. I can count up to ${max}.`;
  if (onlyAnAmount(request)) { const amount = figure + (isWeekly(request) ? " a week" : ""); return `Is that your rent now, or the most you could pay? Say “My rent is £${amount}” or “Up to £${amount}”.`; }
  if (languageOf(request) !== "en") return NOT_ENGLISH;
  const hint = kind && !isClose && !WANTS_TO_KNOW.test(request) ? ENOUGH[kind] : offers.length ? ONE_OF_THESE : TRY;
  return /did not understand|did not get that/.test(before) ? `Sorry, I am only a script, and I did not get that either. ${hint}` : hint === ONE_OF_THESE ? `${NOT_KNOWN} ${REAL_MODEL} ${hint}` : `${NOT_KNOWN} ${hint} ${REAL_MODEL}`;
}

/** How a visitor's "ask them whether …" goes on in the question that the landlord gets. */
const LEADS = { whether: "Please tell us whether ", if: "Please tell us whether ", for: "Please tell us ", about: "Please tell us about ", to: "Please " };

const SEVERAL = /^\W*(?:(?:the|just|only) )*(?:two|three|four|five|six|several|more|all|both|a few|many|\d+)\b/i;

/** What the page still wants done, by a helper: "call door_knocker with this request: Fetch the lists." */
const STILL_TO_DO = /\bcall (door_knocker|card_reader) with this request: (.+?\.)$/;

const frontDoor = (isKnown, near) => role("You are the assistant of Round the Houses.", ({ request, note, results, earlier }) => {
  const last = results.at(-1);
  const asks = asksSomething(request);
  /** The questions that the page knows and that come closest to this one, and its answer when the first of them stands out. */
  const nearest = near() ?? {};
  const { isIt } = nearest;
  const closest = nearestAnswer(nearest);
  /** What the page's patterns say may miss the question. Then the closest ones stand below it, before the step on offer. */
  const orElse = (says) => {
    if (!asks || !nearest.isOther || !nearest.asks.length) return says;
    const [, answer, offer = ""] = /^([^]+?)(\n\n[^\n]+\?”?)?$/.exec(says);
    return `${answer}\n\n${OR_ONE_OF_THESE}${offer}`;
  };
  if (last) {
    const wrong = failure(last);
    if (wrong) return { text: wrong };
    const { data, tool } = last;
    // What somebody asks beside a fact is not passed over in silence.
    const open = data.also_asked?.length ? `You also asked: “${data.also_asked[0]}” ${NO_ANSWER}` : "";
    if (open && data.say) return { text: `${open}\n\n${data.say}` };
    if (/_(?:look_up_rights|explain_page)$/.test(tool)) return { text: orElse(data.say) };
    // The page may hear no fact where this voice has heard one. Then the message is one for the table.
    const [, helper, order] = STILL_TO_DO.exec(data.now ?? "") ?? [];
    if (helper) return { calls: [[helper, { request: order }]] };
    if (/_(?:save_card|what_if)$/.test(tool)) return data.say ? { text: data.say } : { calls: [["website_read_table", {}]] };
    if (tool === "website_read_table") {
      if (data.say) return { text: data.say };
      // Nothing is on offer after a ring was handed in, or when somebody only looks round.
      const next = data.answer.split("Then end with this: ")[1] ?? "";
      if (/^The visitor asks two things/m.test(note)) return { text: [data.known, open, next].filter(Boolean).join("\n\n") };
      // A name in a French question is no reason to guess what it asks.
      if (!data.homes.length && !saysItself(request) && !["en", "und"].includes(languageOf(request))) return { text: next ? `${NOT_ENGLISH}\n\n${next}` : NOT_ENGLISH };
      const { kind } = asksForFact(next) ?? {};
      const withNext = (words) => (next ? `${words}\n\n${next}` : words);
      if (closest && (asks || isIt) && !data.homes.length) return { text: orElse(withNext(closest)) };
      const step = aboutTheStep(request, next, Boolean(kind));
      const meant = results.length === 1 && !step && !isAtOnce(request) && !CLEARS.test(request) && meantHome(request, data);
      if (meant) return { calls: [["website_read_table", { homes: [meant] }]] };
      if (step) return { text: `${step} ${next}` };
      if (next && (ON.test(request) || asksWhatNext(request) || plainAnswer(request) === "yes")) return { text: kind && plainAnswer(request) ? `${ENOUGH[kind]} ${next}` : next };
      if (next && WHAT_ELSE.test(request) && !isWorry(request)) return { text: `${asksForFact(next) ? "I ask a few short questions, and then I can look. This is the next one:" : "Nothing else."} ${next}` };
      // In a long question one word such as "note" says little. The known questions that come closest are worth more then.
      const known = tableTalk(request, data, [...AT_ONCE, ...SMALL_TALK], asks && request.trim().split(/\s+/).length > SHORT && Boolean(nearest.asks?.length)) || closest;
      return { text: known ? orElse(withNext(known)) : withNext(lost(request, next, String(earlier.at(-1)?.content || ""), nearest)) };
    }
    return { text: said(last) };
  }
  if (isIt && closest) return { calls: [["website_read_table", {}]] };
  const code = CODE.exec(request)?.[0];
  if (code && /\b(?:put|ask|send|propose|try|take|yes|ok|go)\b/i.test(request)) return { calls: [["go_between", { request: `Put ring ${code} to everyone.` }]] };
  if (/^The visitor (?:asks (?:about the rings? (?:on the table|that they have handed in)|what comes next|what goes to their landlord)|names their landlord|asks two things|looks through the homes|wants to add something)/m.test(note)) return { calls: [["website_read_table", {}]] };
  if (/^The visitor asks what a small change would open/m.test(note)) return { calls: [["website_what_if", {}]] };
  const [, helper, order] = /^The visitor asks for another step than the one on offer: call (\w+) with this request: (.+?\.) Then /m.exec(note) ?? [];
  if (helper) return { calls: [[helper, { request: order }]] };
  const question = String(earlier.at(-1)?.content || "");
  const [, , landlord, its] = OFFERED.exec(question) ?? [];
  const asked = asksForFact(question);
  // Code tells which words put right what was said last, and what somebody needs who turns an offer down (page-line.js).
  const fields = (before) => new RegExp(`${before}: call website_save_card with ([\\w ]+?)\\. `).exec(note)?.[1].split(" and ");
  const theirs = fields("says something of their own");
  const read = readPlainly(request, question, fields("puts right what they said last")).filter(({ field }) => !theirs || theirs.includes(field));
  // "Meine Mutter wohnt in Canalside" names an area. What it says of it, this voice cannot read.
  const reads = asked || languageOf(request) === "en" || saysItself(request);
  const facts = !reads ? [] : read.length ? read : anyOfThem(request, question);
  // What the card says already is no news, unless the page has just asked for it.
  const news = asked ? facts : facts.filter((one) => !isKnown(one));
  // "Can my son and I swap?" is a question, though it says how many people they are. "Two, I think?" answers one.
  const states = !asks || (asked ? facts.some(({ field, quote }) => !onlyAsked(request, quote) || (OWN.test(request) && field !== "people") || (FIELDS[field] === asked && onlyDoubts(request, quote))) : stated(request, news).length > 0);
  // Nor does "Just show me the 2 beds in Canalside" say what somebody wants for good.
  // Two bedrooms are two facts, the fewest and the most, and so is a lift.
  const looks = !asked && facts.length < 5 && SHOW_ME.test(request);
  const tells = facts.length > 0 && states && !looks;
  // What people ask about the step on offer, and what one of its words would lead astray, is for the table.
  const [, taker] = /\bhand the ring in to ([^?]+)\?/.exec(question) ?? [];
  const offer = /to the last question[:,] call (\w+)\.?(?: with this request: (.+?))? (?:Then|Otherwise|If) /.exec(`${note} Then `);
  // A plain yes agrees to the step that the page has just offered. "Go ahead and ask the landlords" says more, but nothing else.
  // "OK, we have a dog" tells something first.
  const agrees = offer && !news.length && homeNumbersIn(request).every((home) => question.includes(home)) && ((facts.length ? agreesFirst : agreesTo)(request, question) || /^The visitor says yes to the last question/m.test(note));
  // The page answers by itself what somebody asks together with their yes.
  if (agrees && /^The visitor says yes to the last question/m.test(note)) return { calls: [[offer[1], offer[1].startsWith("website_") ? {} : { request: offer[2] ?? request }]] };
  if ((!tells && (aboutTheStep(request, question, Boolean(asked)) || (!agrees && isAtOnce(request)) || (taker && asks && asksWhatGoes(request, taker)))) || (facts.length < 3 && (CLEARS.test(request) || (CHANCES.test(inOurWords(request)) && !asksWhatIf(request))))) return { calls: [["website_read_table", {}]] };
  if (closest && asks && !tells && !agrees && !homesIn(request).length && !ORDERS.test(request) && !asksWhatIf(request)) return { calls: [["website_read_table", {}]] };
  const law = lawTopic(request) || (/call website_look_up_rights with about "(\w+)"/.exec(note)?.[1] ?? "");
  // "Not yet, let me read the card first" starts nothing.
  if (!law && !(tells && news.length) && (plainAnswer(request) === "no" || (!asked && refusesFirst(request)))) return { calls: [["website_read_table", {}]] };
  if (!law && /\bhand(?! over (?:£|\d))\b.*\b(in|over)\b|\b(?:submit|send|give)\b.*\bto (?:my|the) (?:landlord|council)\b/i.test(request) && !asks) return { calls: [["go_between", { request: "Hand the ring in." }]] };
  if (agrees) return { calls: [[offer[1], offer[1].startsWith("website_") ? {} : { request: offer[2] ?? request }]] };
  // The visitor's own question goes to the landlord they name, in their words.
  const [, whom, word, what] = /^(?:(?:please|can you|could you),? )*ask ((?:st\. )?[^.,;:!?]+?)(: *|,? (?:whether|if|for|about|to) )(.+)$/is.exec(request) ?? [];
  // "Ask Noor if she would" is what the page has just offered. In "Ask them about the cat" the landlord is the one from there.
  if (whom && landlord && askedByName(whom, question) !== whom) return { calls: [["go_between", { request: `${landlord}: ${its}` }]] };
  // "Ask three candidates at once, to save time" names nobody.
  if (whom && !SEVERAL.test(whom)) return { calls: [["go_between", { request: `${landlord && /^(?:them|her|him|it|(?:the|that|their|her|his) (?:landlord|trust|council|co-?op))$/i.test(whom.trim()) ? landlord : whom.trim()}: ${LEADS[word.trim().replace(/^,\s*/, "").toLowerCase()] ?? ""}${what.trim()}` }]] };
  if (/^The visitor wants to see something else/m.test(note)) return { calls: [["website_read_table", {}]] };
  // Three facts or more: the visitor describes a home, whatever other words are in there.
  if (facts.length > 2 && states && !looks) return { calls: [["website_save_card", asArguments(facts)]] };
  if (!theirs && facts.length < 4 && asksWhatIf(request)) return { calls: [["website_what_if", {}]] };
  if (!NEGATIVE.test(request) && /(?:\bknock|\b(?:look|search) for (?:a |my )?rings?|\bfind (?:me )?(?:a |my )?ring|^\W*search\b)/i.test(request) && !asks) return { calls: [["door_knocker", { request: "Fetch the lists and look for rings." }]] };
  // "Can you read the notes?" asks for it. "Did the AI read the notes?" only wants to know.
  const orders = (!asks || ORDERS.test(request)) && !NEGATIVE.test(request) && !/\b(?:let me|i(?:['’]ll| will| want to| need to| have to)?) read\b/i.test(request);
  if (orders && (/\bread\b.*\b(note|card|advert)s?\b(?<!my card)/i.test(request) || (!asks && /handwritten|adverts/i.test(request)))) return { calls: [["card_reader", { request: "Read the notes." }]] };
  const topic = aboutTopic(request);
  const country = COUNTRIES.exec(request)?.[0];
  if (law || (country && (LAWFUL.test(request) || /not legal advice/.test(earlier.at(-1)?.content)))) return { calls: [["website_look_up_rights", { country: country || "England", about: law || "ring" }]] };
  const homes = homesIn(request);
  // "What about HR-12?" names a home too. Only "I live in HR-12" says whose it is.
  if (tells && facts.length > (homes.length && !livesIn(request) ? 1 : 0)) return { calls: [["website_save_card", asArguments(facts)]] };
  if (topic) return { calls: [["website_explain_page", { about: topic }]] };
  return { calls: [["website_read_table", homes.length ? { homes: homes.slice(0, 4) } : {}]] };
});

const doorKnocker = role("You fetch swap lists", ({ tools, results }) => {
  const partners = tools.filter((name) => !name.startsWith("website_"));
  if (!results.length) return { calls: partners.map((name) => [name, { request: "Please share your swap list." }]) };
  const last = results.at(-1);
  if (results.every(declined)) return { text: "All right, I knocked on no door. Nothing left this page." };
  if (last.tool !== "website_find_rings") return results.every((one) => declined(one) || failure(one)) ? { text: results.map(failure).filter(Boolean).join("\n") } : { calls: [["website_find_rings", {}]] };
  return { text: failure(last) || last.data.say };
});

/** How many words' time a note takes. After one that was set aside, the page shows longer why. */
const READS = 110;
const LOOKS_BACK = 95;

const cardReader = (readings) => {
  // A reader never sees the note before (small-models.js). The script has to remember that something was wrong with it.
  let wasWrong = false;
  return role("You read notes that strangers pinned", ({ results }) => {
    const last = results.at(-1);
    const pause = READS + (last && wasWrong ? LOOKS_BACK : 0);
    wasWrong = false;
    if (!last) return { calls: [["website_take_note", {}]] };
    const { note } = last.data || {};
    if (!note) return { text: failure(last) || last.data.say };
    const facts = readings[note.card] ?? {
      ...asWholeNote(readPlainly(note.text).filter((fact) => fact.field !== "home_number")),
      ...Object.fromEntries(plainWarnings(note.text).map(({ kind, quote }) => [kind, { words: quote, value: "yes" }])),
    };
    wasWrong = Object.keys(WARNINGS).some((kind) => /^yes/i.test(facts[kind]?.value));
    return { calls: [["website_file_note", { card: note.card, ...facts }]], pause };
  });
};

/** The landlord that a request names, or the one whose home it names. "St Brigid's" is Saint Brigid's. */
function landlordIn(request, desks) {
  const first = (text) => text.trim().toLowerCase().split(/[^\p{L}\p{N}]/u)[0].replace(/^st$/, "saint");
  const prefix = homeNumbersIn(request)[0]?.split("-")[0];
  const all = Object.values(desks);
  return all.find((desk) => first(desk.name) === first(request.split(":")[0])) || all.find((desk) => desk.prefix === prefix);
}

const goBetween = (desks) => role("You do one job per request.", ({ request, results, tools }) => {
  const last = results.at(-1);
  if (!last) {
    const code = CODE.exec(request)?.[0];
    if (code) return { calls: [["website_propose_ring", { ring: code }]] };
    if (/^hand/i.test(request)) return { calls: [["website_ready_papers", {}]] };
    const desk = landlordIn(request, desks);
    return tools.includes(desk?.tool) ? { calls: [[desk.tool, { request: request.slice(request.indexOf(":") + 1).trim() }]] } : { text: "I can ask landlords about their homes, but not the households themselves. Name a landlord and a home, such as “Ask Saint Brigid's Trust: Would SB-19 take four flights of stairs?”" };
  }
  const wrong = failure(last);
  if (wrong) return { text: wrong };
  const { data, tool } = last;
  if (tool === "website_ready_papers") return { calls: [[data.tool, { request: data.request }]] };
  if (tool === "website_propose_ring" || tool === "website_use_answer") return { text: last.data.say };
  if (declined(last)) return { text: "All right, I asked nobody." };
  if (/^hand/i.test(request)) return { text: said(last) };
  return { calls: [["website_use_answer", {}]] };
});

/** All scripts. `readings` is what a model once filed for each of the noticeboard's notes, because a script cannot read them. */
export const demoRoles = (readings, { desks, areas, isKnown = () => false, near = () => null }) => [frontDoor(isKnown, near), doorKnocker, cardReader(readings), goBetween(desks), deskRole(areas)];
