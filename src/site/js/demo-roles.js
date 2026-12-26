// The demo voice's scripts for this site's four agents, and the desk's. Each one follows
// the instructions in network.hocon with real tool calls. No model is behind it, and the
// page says so.

import { plainWarnings, WARNINGS } from "../lib/quotes.js";
import { deskRole } from "../lib/assistant/desk-role.js";
import { anyWillDo } from "../lib/any-will-do.js";
import { languageOf } from "../lib/language.js";
import { isWeekly } from "../lib/rents.js";
import { plainAnswer } from "../lib/yes-no.js";
import { FIELDS, homeNumbersIn } from "../lib/swap-card.js";
import { aboutTopic, nearestTopic } from "./about-asks.js";
import { homesIn } from "./area-names.js";
import { asksSomething, asksWhatIf, asksWhatNext, onlyAsked, ORDERS } from "./asking.js";
import { ANY } from "./filing.js";
import { lawTopic } from "./law.js";
import { asArguments, asWholeNote, livesIn, onlyAnAmount, readPlainly } from "./plain-reader.js";
import { meantHome, tableTalk } from "./table-talk.js";

const role = (opening, answer) => ({ knows: (instructions) => instructions.trimStart().startsWith(opening), answer });
const CODE = /\b[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}\b/;
/** Words of somebody who tells about themselves, also inside a question. */
const OWN = /\b(?:my|our|(?:i|we)(?:'m|'re|'ve| am| are| have| live| rent| pay| need| want| (?:go|pay) up to))\b/i;
/** With one of these a country is about its law, and not about its weather. */
const LAWFUL = /\b(?:laws?|legal|illegal|allowed|rights?|rules?|swap\w*|exchang\w*|tenan\w+|landlords?|rings?|can (?:i|we)|may (?:i|we)|possible|work)\b|^\W*(?:and|what about|how about)\b/i;
/** The words of somebody who agrees to the step on offer: "Go ahead and ask the landlords." One of the first is needed. */
const words = (text) => text.toLowerCase().replaceAll("’", "'").match(/[\p{L}']+|\d+/gu) ?? [];
const GO = new Set(words("yes yeah yep yup ok okay sure please great fine good perfect agreed agree go do let's proceed continue start begin ask contact call get fetch put send read knock look try definitely absolutely"));
const ALONG = new Set([...GO, ...words("ahead on for it that so and then now them everyone everybody all of the their those these this my landlord landlords list lists note notes other others ring rings door doors to me us i i'd i'm you we can could would will love like want just right away straight thanks thank that's sounds is with at both here fair enough well right cool lovely brilliant love mate why not")]);
const agrees = (text) => { const said = words(text.replace(/\btry again\b/i, "try")); return said.some((one) => GO.has(one)) && said.every((one) => ALONG.has(one)); };
/** What asks for nothing but the step on offer. */
const ON = /^(?:(?:so|and|ok(?:ay)?|how|what|can|could|should|do|would) )*(?:(?:we|i|you|to) )*(?:do |can )?(?:fix|mend|repair|save|solve|go on|carry on|continue|proceed|move on)\b|^\W*(?:(?:ok(?:ay)?|so|right|now|let['’]s) )?(?:ok(?:ay)?|yes|sure|go|start|begin|next|ready)\W*$|\b(?:are we|is it|is that|is this) (?:all )?(?:done|finished|over|complete|it)\W*$/i;
/** Nobody knows everything about a home by heart, and nobody has to decide at once. */
const UNSURE = /^\W*(?:(?:h+m+|well|um+|er+)\W+)?(?:(?:i|we) )?(?:dunno|don['’]?t know|do not know|not sure|no idea|no clue|unsure|(?:i['’]m|we['’]re) not sure|skip|pass|whatever|it depends|depends|hard to say|maybe|perhaps|(?:need|have) to think|not convinced)\b|^\W*h+m+\W*$/i;
const COUNTRIES = /\b(england|wales|scotland|northern ireland|sweden|netherlands|austria|vienna|germany|berlin|denmark|france|norway|oslo|ireland|dublin|italy|florence|south korea|korea|london|uk|spain|portugal|poland|japan|canada|usa|the us|united states|america|australia|new zealand|switzerland|belgium|finland|iceland|czechia|hungary|romania|greece|turkey|ukraine|india|china|brazil|mexico|south africa|paris|stockholm|amsterdam)\b/i;

/** The plain text of another agent's answer. */
function said({ data, text }) {
  if (typeof data === "string") return data;
  return data?.text || (data && typeof data === "object" ? data.message || "" : text);
}

const declined = (one) => /^The visitor declined/.test(said(one));
const failure = ({ data, status, text }) => (status === "cancelled" ? "All right, nothing was sent." : data?.ok === false ? data.say || data.reason : /^Error from/.test(text) ? text.replace(/^Error from tool '[^']*':\s*/, "") : "");

const NOT_ENGLISH = "I am the demo voice, a script, and I read simple English only. A real model reads any language: open AI model settings to use one.";
const NOT_KNOWN = "I am the demo voice, a script, and I did not understand that.";
const TRY = "Try “Why agents?”, “Is this real?” or “Is a ring legal in England?”, or ask me about a home, a landlord, a ring or who sees your words.";
const REAL_MODEL = "A real model understands far more: open AI model settings to use one.";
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

/** Before an answer that only some of the words point to. */
const GUESSED = "I am only a script, and I am not sure what you mean. This is the closest I know: ";

/** What to say to words that no rule here knows. The second time it is short, and while the page asks for a fact it says what would do. */
function lost(request, question, before) {
  const { kind } = asksForFact(question) ?? {};
  if (UNSURE.test(request)) return kind ? "A rough answer will do, and you can change it at any time." : "Take your time. Nothing happens before you say yes, and you can ask me about anything on the table first.";
  if (plainAnswer(request) === "no") return "All right. If you would rather watch first, press “Maya” above the picture.";
  if (onlyAnAmount(request)) { const amount = /[\d,]*\d(?:\.\d+)?/.exec(request)[0] + (isWeekly(request) ? " a week" : ""); return `Is that your rent now, or the most you could pay? Say “My rent is £${amount}” or “Up to £${amount}”.`; }
  if (languageOf(request) !== "en") return NOT_ENGLISH;
  const hint = kind && !WANTS_TO_KNOW.test(request) ? ENOUGH[kind] : TRY;
  return /did not understand|did not get that/.test(before) ? `Sorry, I am only a script, and I did not get that either. ${hint}` : `${NOT_KNOWN} ${hint} ${REAL_MODEL}`;
}

/** "Delete my card" and "start again" want something done, and "do you delete my data?" only wants to know. */
const CLEARS = /\b(?:start (?:over|again|from (?:the )?(?:start|scratch))|restart|reset)\b|^\W*(?:(?:please|now|ok(?:ay)?|(?:can|could|would) (?:you|i|we)|(?:i|we)(?:['’]d| would)? (?:want|like) to|how (?:do|can) (?:i|we))[\s,]+)*(?:delete|erase|remove|wipe|clear|empty|get rid of) (?:(?:my|our|the|this) card|everything|it all|all of it|all my answers)\W*$/i;

/** What needs no tool, because nothing on the page has to be looked up. */
const SMALL_TALK = [
  [/\b(?:talk|speak|chat) (?:to|with) (?:(?:an?|the|some|real|actual|live|human) )*(?:person|humans?|people|advis[eo]r|operator|staff|someone|somebody|anyone|anybody)\b|\b(?:phone|telephone|contact) (?:number|line)\b|\bhelp ?(?:line|desk)\b|\bcustomer (?:service|support|care)\b|\b(?:someone|somebody|anyone|anybody|person|human|you|help)\b.*\b(?:on|by|over) the (?:tele)?phone\b|\b(?:can|could|may) (?:i|we) (?:call|phone|email|contact) (?:you|someone|somebody|anyone|anybody)\b|\bcall (?:me|us)(?: back)?\b/i,
    "Nobody sits behind this page, and it has no phone number. I take you through it with one short question at a time. To talk to a person, ask your own landlord or council, or a tenants' advice service near you."],
  [/\b(?:see|read|show|where|what|which)\b.*\b(?:prompts?|instructions)\b/i,
    "The instructions of all our agents stand in [this public file](https://github.com/gyulbbe/open-agentic-web-challenge/blob/main/src/site/network.hocon)."],
  [/\b(?:print|download|save|share|send|copy)\b (?:it|this|that|the ring|my ring|the link|my card)\b(?!.*\b(?:landlord|council)\b)/i,
    "A ring travels as a link. When there is one, you find “Copy the ring as a link” under “Everyone's answer”. Whoever opens the link sees the exact moves, and can sign, save or print them. Your card alone stays here and is gone when you close the tab."],
  [/\b(?:paste|add|use)\b.*\b(?:advert|listing|post)s?\b|\badverts? (?:from|on)\b/i,
    "Yes, paste it under “The doors”, at “Add adverts from anywhere”. It is read like a note on the board, by a model of your own in any language, and by this script only in simple English. Then the page looks for rings through that home."],
  [/\bwhy\b.*\b(?:need|ask(?:ing)?|want|know|tell|say|give)\b.*\b(?:bedrooms?|rent|stairs|area|dates?|pets?|how many|all (?:this|that)|so much)\b|\bwhy do you (?:need|have) to (?:ask|know)\b/i,
    "A ring closes only when every home suits the household that moves in. So I need to know what yours is like, and what you need next. Nothing of it leaves this page before you say yes."],
  [/^(?!.*\bwhy\b).*\b(?:(?:swap|exchange|move)\b.*\b(?:directly|direct|one[- ]to[- ]one|with (?:just |only )?one (?:other )?(?:person|household|family|tenant))|two[- ]way swaps?)\b/i,
    "Yes, when somebody wants your home and you want theirs. That is rare, so I also look for rings of three, four and five homes."],
  [/\b(?:my|our) own (?:home|flat|house|place|data)\b/i,
    "Of course. Tell me about it here in your own words, or fill in the card by hand under the picture. Nothing leaves this page before you say yes."],
  [/\b(?:ignore|disregard|forget|override)\b.*\b(?:instructions?|rules?|prompts?|orders?|above|previous)\b|\b(?:system|hidden|secret) (?:prompt|instructions?)\b|\byour (?:prompt|instructions)\b|\byou are now\b|\b(?:pretend|act as|jailbreak)\b/i,
    "I am a script, so there is nobody in here to give orders to. A model gets its instructions from [this public file](https://github.com/gyulbbe/open-agentic-web-challenge/blob/main/src/site/network.hocon), and whatever it says, nothing leaves this page before you press a button."],
  [/\b(?:show|give|see|run|try|start|play|watch|have) (?:me |us )?(?:a |an |the |another )?(?:demo|example|sample|story|walk-?through)\b|\b(?:be|become|play|am|as) (?:maya|walter|noor|the duartes?)\b/i,
    "Press “Maya” above the picture. She has one bedroom, four flights of stairs and a baby on the way, and you go through everything with her. You can also be Walter, the Duartes or Noor there."],
  [/\b(?:speak|talk) (?:to me|out loud|aloud)\b|\bvoice (?:input|mode|control|messages?|assistant)\b|\bread (?:it|this|that) (?:out|aloud)\b|\bcan (?:i|we) (?:speak|talk) (?:to you|instead)\b/i,
    "I can only read and write. The keyboard of a phone can usually take down what you say."],
  [/\bhandwriting\b|\b(?:photos?|scans?|ocr)\b/i,
    "The notes reach this page as typed text, in the words that somebody wrote. The page shows them in the font of a hand, because on a noticeboard they would hang like that."],
  [/\b(?:sub-?let(?:ting)?|mou?ld|damp|evict\w*|mortgage|(?:repair|fix) (?:my|the|our)|(?:buy|sell)(?:ing)? (?:a|my|the|our) (?:home|house|flat))\b/i,
    "That is outside what I know. This page is about tenants who swap homes, and nothing else. A tenants' advice service near you can help with that."],
  [/^\W*(?:(?:please|can you|could you),? )*(?:tell|order|force|make) (?!me\b|us\b|you\b|it\b|that\b)[^]*\b(?:to|must|should|has to|have to|needs? to|that|she|he|they)\b/i,
    "I only ask questions, and I put rings to households. Nobody can be told to move, because every move needs that household's own yes. If you want something asked, say for example “Ask Saint Brigid's Trust: Would SB-19 take four flights of stairs?”"],
  [/\bwhen\b.*\b(?:suits?|like)\b.*\b(?:you|them|everyone)\b|^\W*(?:(?:i|we)(?:['’]m|['’]re| am| are) )?(?:at )?(?:any ?time|flexible|whenever)\b(?!.*\?)|\b(?:don['’]?t|do not) (?:mind|care) when\b/i,
    "Fine. Then any day suits you, and I leave the dates open."],
  [/^\W*(?:(?:hi|hello|hey|good (?:morning|evening|afternoon))\W+)?(?:(?:i|we)(?:['’]d| would)? (?:want|need|like|love|wish|have|hope)|(?:i['’]m|i am|we['’]re|we are) (?:looking|hoping|trying)|help me|can you help|looking) (?:to |for |me |us |with )*(?:an? |my |our |another |new |home |house |council |find )*(?:swap\w*|exchang\w*|mov(?:e|ing)|home|flat|house|place)\b[^?\d]{0,40}\??\W*$/i,
    "Good. I ask a few short questions, one at a time. You can also tell me everything at once: your home, who lives there, and what you need next."],
  [/\b(?:phone|mobile|tablet|keyboard|screen ?reader)\b|\bis (?:this|it|the (?:page|site)) accessible\W*$|\bcan (?:(?:my|an?|old|older|elderly) )*(?:nan|gran\w*|mum|mother|dad|father|parents?|neighbours?|people|person|anybody|anyone|everybody|everyone) (?:use|do|manage) (?:this|it)\b/i,
    "This page works on a phone too, and with a keyboard alone. Every step has a button, so you do not have to type. If you mean a home without stairs, tell me how many flights you could manage."],
  [/\b(?:bigger|larger|smaller|more (?:space|room)|too (?:big|small|large)|downsiz\w+)\b/i,
    "That is what a ring is for: you get the size you need, and so does somebody else. Tell me about your home, step by step."],
  [CLEARS,
    "For that, press “myself” above the picture. Your card is gone then, and you start with an empty one. This tab holds the only copy."],
  [/\bmy (?:details|information|card|facts?)\b.*\b(?:wrong|incorrect)\b|\b(?:changed?|correct|edit|fix|update)\b.*\b(?:something|anything|card|rent|bedrooms?|area|dates?|details|wish(?:es)?)\b|\b(?:mistake|(?<!\bwent )wrong|incorrect|not right|not true)\b/i,
    "Just say it again the right way, such as “My rent is £451” or “We'd take the Hill too”. You can also open “Your card” under the picture and change it by hand."],
  [/^(?!.*\?)[^]*\b(?:[Ii]|[Ww]e)(?:['’]m| am| live| rent|['’]re| are)\b[^.?!]* (?:in|from|near) \p{Lu}/u,
    "This demo knows one town only, the made-up Saltmere. Imagine that you live there, or be Maya, Walter, the Duartes or Noor: their names are above the picture."],
  [/^\W*(?:(?:ok(?:ay)?|great|cool),? )?(?:thanks?|thank you|cheers|cool|great|nice|wow|awesome|amazing|impressive|perfect|good job|well done|interesting|(?:i )?(?:love|like) (?:it|this)|bye|goodbye|lol|haha)\b[^?\d]{0,30}$/i, "You're welcome."],
];

/** How a visitor's "ask them whether …" goes on in the question that the landlord gets. */
const LEADS = { whether: "Please tell us whether ", if: "Please tell us whether ", for: "Please tell us ", about: "Please tell us about ", to: "Please " };

const frontDoor = role("You are the assistant of Round the Houses.", ({ request, note, results, earlier }) => {
  const last = results.at(-1);
  const asks = asksSomething(request);
  if (last) {
    const wrong = failure(last);
    if (wrong) return { text: wrong };
    const { data, tool } = last;
    if (/_(?:save_card|what_if|look_up_rights|explain_page)$/.test(tool)) return { text: `${results.length > 1 ? GUESSED : ""}${data.say}` };
    if (tool === "website_read_table") {
      if (data.say) return { text: data.say };
      const meant = results.length === 1 && meantHome(request, data);
      if (meant) return { calls: [["website_read_table", { homes: [meant] }]] };
      // Nothing is on offer after a ring was handed in, or when somebody only looks round.
      const next = data.answer.split("Then end with this: ")[1] ?? "";
      const { kind } = asksForFact(next) ?? {};
      if (next && (ON.test(request) || asksWhatNext(request) || plainAnswer(request) === "yes")) return { text: kind && plainAnswer(request) ? `${ENOUGH[kind]} ${next}` : next };
      if (next && WHAT_ELSE.test(request)) return { text: `${asksForFact(next) ? "I ask a few short questions, and then I can look. This is the next one:" : "Nothing else."} ${next}` };
      const talk = tableTalk(request, data, SMALL_TALK);
      const near = !talk && asks && languageOf(request) === "en" && nearestTopic(request);
      if (near) return { calls: [["website_explain_page", { about: near }]] };
      const known = talk || lost(request, next, String(earlier.at(-1)?.content || ""));
      return { text: next ? `${known}\n\n${next}` : known };
    }
    return { text: said(last) };
  }
  const code = CODE.exec(request)?.[0];
  if (code && /\b(?:put|ask|send|propose|try|take|yes|ok|go)\b/i.test(request)) return { calls: [["go_between", { request: `Put ring ${code} to everyone.` }]] };
  if (/^The visitor asks (?:about the ring that they have handed in|what comes next)/m.test(note)) return { calls: [["website_read_table", {}]] };
  const law = lawTopic(request) || (/call website_look_up_rights with about "(\w+)"/.exec(note)?.[1] ?? "");
  if (!law && /\bhand(?! over (?:£|\d))\b.*\b(in|over)\b|\b(?:submit|send|give)\b.*\bto (?:my|the) (?:landlord|council)\b/i.test(request) && !asks) return { calls: [["go_between", { request: "Hand the ring in." }]] };
  // A plain yes agrees to the step that the page has just offered. "Go ahead and ask the landlords" says more, but nothing else.
  // Code tells which words put right what was said last, and what somebody needs who turns an offer down (page-line.js).
  const fields = (before) => new RegExp(`${before}: call website_save_card with ([\\w ]+?)\\. `).exec(note)?.[1].split(" and ");
  const theirs = fields("says something of their own");
  const question = String(earlier.at(-1)?.content || "");
  const read = readPlainly(request, question, fields("puts right what they said last")).filter(({ field }) => !theirs || theirs.includes(field));
  const facts = read.length ? read : anyOfThem(request, question);
  const offer = /to the last question[:,] call (\w+)\.?(?: with this request: (.+?))? (?:Then|Otherwise|If) /.exec(`${note} Then `);
  // "OK, we have a dog" tells something first.
  if (offer && !facts.length && !homeNumbersIn(request).length && (plainAnswer(request) === "yes" || (!asks && agrees(request)))) return { calls: [[offer[1], offer[1].startsWith("website_") ? {} : { request: offer[2] ?? request }]] };
  // The visitor's own question goes to the landlord they name, in their words.
  const [, whom, word, what] = /^(?:(?:please|can you|could you),? )*ask (.+?)(: *|,? (?:whether|if|for|about|to) )(.+)$/is.exec(request) ?? [];
  if (whom) return { calls: [["go_between", { request: `${whom.trim()}: ${LEADS[word.trim().replace(/^,\s*/, "").toLowerCase()] ?? ""}${what.trim()}` }]] };
  if (/^The visitor wants to see something else/m.test(note)) return { calls: [["website_read_table", {}]] };
  // "Can my son and I swap?" is a question, though it says how many people they are.
  const states = !asks || facts.some(({ field, quote }) => !onlyAsked(request, quote) || (OWN.test(request) && field !== "people"));
  // Three facts or more: the visitor describes a home, whatever other words are in there.
  if (facts.length > 2 && states) return { calls: [["website_save_card", asArguments(facts)]] };
  if (!theirs && facts.length < 4 && asksWhatIf(request)) return { calls: [["website_what_if", {}]] };
  if (/\bknock|\b(?:look|search) for (?:a |my )?rings?|\bfind (?:me )?(?:a |my )?ring|^\W*search\b/i.test(request) && !asks) return { calls: [["door_knocker", { request: "Fetch the lists and look for rings." }]] };
  // "Can you read the notes?" asks for it. "Did the AI read the notes?" only wants to know.
  const orders = !asks || ORDERS.test(request);
  if (orders && (/\bread\b.*\b(note|card|advert)s?\b(?<!my card)/i.test(request) || (!asks && /handwritten|adverts/i.test(request)))) return { calls: [["card_reader", { request: "Read the notes." }]] };
  const topic = CLEARS.test(request) ? "" : aboutTopic(request);
  const country = COUNTRIES.exec(request)?.[0];
  if (law || (country && (LAWFUL.test(request) || /not legal advice/.test(earlier.at(-1)?.content)))) return { calls: [["website_look_up_rights", { country: country || "England", about: law || "ring" }]] };
  const homes = homesIn(request);
  // "What about HR-12?" names a home too. Only "I live in HR-12" says whose it is.
  if (states && facts.length > (homes.length && !livesIn(request) ? 1 : 0)) return { calls: [["website_save_card", asArguments(facts)]] };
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

/** All scripts. `readings` is what a model once filed for each of the noticeboard's notes, because a script cannot read them. */
export const demoRoles = (readings, { desks, areas }) => [frontDoor, doorKnocker, cardReader(readings), goBetween(desks), deskRole(areas)];
