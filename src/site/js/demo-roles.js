// The demo voice's scripts for this site's four agents, and the desk's. Each one follows
// the instructions in network.hocon with real tool calls. No model is behind it, and the
// page says so.

import { plainWarnings } from "../lib/quotes.js";
import { deskRole } from "../lib/assistant/desk-role.js";
import { languageOf } from "../lib/language.js";
import { plainAnswer } from "../lib/yes-no.js";
import { aboutTopic } from "./about.js";
import { lawTopic } from "./law.js";
import { asArguments, asWholeNote, readPlainly } from "./plain-reader.js";
import { meantHome, tableTalk } from "./table-talk.js";

const role = (opening, answer) => ({ knows: (instructions) => instructions.trimStart().startsWith(opening), answer });
const CODE = /\b[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}\b/;
/** Words of somebody who tells about themselves, also inside a question. */
const OWN = /\b(?:my|our|(?:i|we)(?:'m|'re|'ve| am| are| have| live| rent| pay| need| want))\b/i;
/** With one of these a country is about its law, and not about its weather. */
const LAWFUL = /\b(?:laws?|legal|illegal|allowed|rights?|rules?|swap\w*|exchang\w*|tenan\w+|landlords?|rings?|can (?:i|we)|may (?:i|we)|possible|work)\b|^\W*(?:and|what about|how about)\b/i;
const AGREES = /^(?!.*\b(?:not|never|don't|didn't|rather|(?:tell|show|give) (?:me|us))\b)(?:\W*(?:yes|yeah|yep|ok(?:ay)?|sure|please|great|fine|good|perfect|go (?:ahead|for it|on)|do (?:it|that|so)|let's|proceed|continue|(?:start|begin)(?! (?:over|again|from|afresh)))\b|\b(?:ask|contact|call|get|fetch|put|send|tell|read)\b.*\b(?:them|it|every(?:one|body)|all|landlords?|lists?|notes?|the others|ring|doors?)\b)/i;
/** What asks for nothing but the step on offer. */
const ON = /^(?:(?:so|and|ok(?:ay)?|how|what|can|could|should|do|would) )*(?:(?:we|i|you|to) )*(?:do |can )?(?:fix|mend|repair|save|solve|go on|carry on|continue|proceed|move on)\b/i;
const COUNTRIES = /\b(england|wales|scotland|northern ireland|sweden|netherlands|austria|vienna|germany|berlin|denmark|france|norway|oslo|ireland|dublin|italy|florence|south korea|korea|london|uk|spain|portugal|poland|japan|canada|usa|the us|united states|america|australia|new zealand|switzerland|belgium|finland|iceland|czechia|hungary|romania|greece|turkey|ukraine|india|china|brazil|mexico|south africa|paris|stockholm|amsterdam)\b/i;

/** The plain text of another agent's answer. */
function said({ data, text }) {
  if (typeof data === "string") return data;
  return data?.text || (data && typeof data === "object" ? data.message || "" : text);
}

const declined = (one) => /^The visitor declined/.test(said(one));
const failure = ({ data, status, text }) => (status === "cancelled" ? "All right, nothing was sent." : data?.ok === false ? data.say || data.reason : /^Error from/.test(text) ? text.replace(/^Error from tool '[^']*':\s*/, "") : "");

const NOT_ENGLISH = "I am the demo voice, a script, and I read simple English only. A real model reads any language: open AI model settings to use one.";
const NOT_KNOWN = "I am the demo voice, a script, and I did not understand that. You can ask me about a home, a landlord, a ring or the law, who sees your words, or what comes next. A real model understands far more: open AI model settings to use one.";

/** What needs no tool, because nothing on the page has to be looked up. */
const SMALL_TALK = [
  [/\b(?:ignore|disregard|forget|override)\b.*\b(?:instructions?|rules?|prompts?|orders?|above|previous)\b|\b(?:system|hidden|secret) (?:prompt|instructions?)\b|\byour (?:prompt|instructions)\b|\byou are now\b|\b(?:pretend|act as|jailbreak)\b/i,
    "I am a script, so there is nobody in here to give orders to. A model gets its instructions from [this public file](https://github.com/gyulbbe/open-agentic-web-challenge/blob/main/src/site/network.hocon), and whatever it says, nothing leaves this page before you press a button."],
  [/\b(?:start (?:over|again|from (?:the )?(?:start|scratch))|restart|reset|clear (?:my|the) card|delete (?:my card|everything))\b/i,
    "To start again with an empty card, press “myself” above the picture, or pick somebody from Saltmere there. Nothing was kept anywhere else."],
  [/\b(?:change|correct|edit|fix|update)\b.*\b(?:card|rent|bedrooms?|area|dates?|details|wish(?:es)?)\b|\b(?:mistake|wrong|incorrect|not right|not true)\b/i,
    "Just say it again the right way, such as “My rent is £451” or “We'd take the Hill too”. You can also open “Your card” under the picture and change it by hand."],
  [/^(?!.*\?)[^]*\b(?:[Ii]|[Ww]e)(?:['’]m| am| live| rent|['’]re| are)\b[^.?!]* (?:in|from|near) \p{Lu}/u,
    "This demo knows one town only, the made-up Saltmere. Imagine that you live there, or be Maya, Walter, the Duartes or Noor: their names are above the picture."],
  [/^\W*(?:(?:ok(?:ay)?|great|cool),? )?(?:thanks?(?: you)?(?: (?:so|very) much| a lot)?|cheers|cool|great|nice|wow|awesome|amazing|perfect|good job|well done|interesting|bye|goodbye)\W*$/i, "You're welcome."],
];

const frontDoor = role("You are the assistant of Round the Houses.", ({ request, note, results, earlier }) => {
  const last = results.at(-1);
  if (last) {
    const wrong = failure(last);
    if (wrong) return { text: wrong };
    const { data, tool } = last;
    if (/_(?:save_card|what_if|look_up_rights|explain_page)$/.test(tool)) return { text: last.data.say };
    if (tool === "website_read_table") {
      if (data.say) return { text: data.say };
      const meant = results.length === 1 && meantHome(request, data);
      if (meant) return { calls: [["website_read_table", { homes: [meant] }]] };
      const next = data.answer.split("Then end with this: ")[1];
      if (ON.test(request)) return { text: next };
      const known = tableTalk(request, data, SMALL_TALK) || (languageOf(request) === "en" ? NOT_KNOWN : NOT_ENGLISH);
      return { text: `${known}\n\n${next}` };
    }
    return { text: said(last) };
  }
  const asks = /\?\s*$|^\W*(?:how|what|why|when|who|where|which)\b/i.test(request);
  const code = CODE.exec(request)?.[0];
  if (code && /\b(?:put|ask|send|propose|try|take|yes|ok|go)\b/i.test(request)) return { calls: [["go_between", { request: `Put ring ${code} to everyone.` }]] };
  if (/\bhand\b.*\b(in|over)\b|\b(?:submit|send|give)\b.*\bto (?:my|the) (?:landlord|council)\b/i.test(request) && !asks) return { calls: [["go_between", { request: "Hand the ring in." }]] };
  const question = /^(?:(?:please|can you|could you),? )*ask (.+?)(: *|,? (?:whether|if) )(.+)$/is.exec(request);
  if (question) return { calls: [["go_between", { request: `${question[1].trim()}: ${question[2].startsWith(":") ? "" : "Please tell us whether "}${question[3].trim()}` }]] };
  // A plain yes agrees to the step that the page has just offered.
  const offer = /to the last question[:,] call (\w+)\.?(?: with this request: (.+?))? (?:Then|Otherwise) /.exec(`${note} Then `);
  const step = offer && { calls: [[offer[1], offer[2] ? { request: offer[2] } : {}]] };
  if (step && plainAnswer(request) === "yes") return step;
  const facts = readPlainly(request, String(earlier.at(-1)?.content || ""));
  const states = !asks || OWN.test(request);
  // Three facts or more: the visitor describes a home, whatever other words are in there.
  if (facts.length > 2 && states) return { calls: [["website_save_card", asArguments(facts)]] };
  if (/\bknock|\b(?:look|search) for (?:a |my )?rings?|\bfind (?:me )?(?:a |my )?ring|^\W*search\b/i.test(request) && !asks) return { calls: [["door_knocker", { request: "Fetch the lists and look for rings." }]] };
  if (/\bread\b.*\b(note|card|advert)s?\b(?<!my card)|handwritten|adverts/i.test(request)) return { calls: [["card_reader", { request: "Read the notes." }]] };
  if (/what if (?:i|we)\b|gave a little|small change/i.test(request)) return { calls: [["website_what_if", {}]] };
  const country = COUNTRIES.exec(request)?.[0];
  const law = lawTopic(request);
  if (law || (country && (LAWFUL.test(request) || /not legal advice/.test(earlier.at(-1)?.content)))) return { calls: [["website_look_up_rights", { country: country || "England", about: law || "ring" }]] };
  const homes = [...request.matchAll(/\b[A-Z]{1,4}-\d{1,3}\b/g)].map((one) => one[0]);
  if (states && facts.length > (homes.length ? 1 : 0)) return { calls: [["website_save_card", asArguments(facts)]] };
  const topic = homes.length ? "" : aboutTopic(request);
  if (topic) return { calls: [["website_explain_page", { about: topic }]] };
  // "Go ahead and ask the landlords" says more than yes, but agrees all the same.
  if (step && !asks && !homes.length && AGREES.test(request)) return step;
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

const cardReader = (answers) => role("You read notes that strangers pinned", ({ results }) => {
  const last = results.at(-1);
  if (!last) return { calls: [["website_take_note", {}]] };
  const { note } = last.data || {};
  if (!note) return { text: failure(last) || last.data.say };
  const known = answers[note.card];
  const facts = known ? known.facts.map(([field, value, quote]) => ({ field, value, quote })) : readPlainly(note.text).filter((fact) => fact.field !== "home_number");
  const warnings = known ? known.warnings || [] : plainWarnings(note.text).map(({ kind, quote }) => [kind, quote]);
  return { calls: [["website_file_note", { card: note.card, ...asWholeNote(facts), ...Object.fromEntries(warnings.map(([kind, words]) => [kind, { words, value: "yes" }])) }]] };
});

/** The landlord that a request names, or the one whose home it names. "St Brigid's" is Saint Brigid's. */
function landlordIn(request, desks) {
  const first = (text) => text.trim().toLowerCase().split(/[^\p{L}\p{N}]/u)[0].replace(/^st$/, "saint");
  const prefix = /\b([A-Z]{1,4})-\d{1,3}\b/.exec(request)?.[1];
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
    return tools.includes(desk?.tool) ? { calls: [[desk.tool, { request: request.slice(request.indexOf(":") + 1).trim() }]] } : { text: "Which landlord should I ask, and what exactly?" };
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

/** All scripts. `answers` is the noticeboard's answer key, which stands in for reading. */
export const demoRoles = (answers, { desks, areas }) => [frontDoor, doorKnocker, cardReader(answers), goBetween(desks), deskRole(areas)];
