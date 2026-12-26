// What a swap desk's agent says in the demo voice. It follows the same instructions a model
// gets: one tool per request, and only what the tool returned.

import { areaPattern } from "../areas.js";
import { dayWords } from "../dates.js";
import { languageName, languageOf } from "../language.js";
import { count } from "../numbers.js";
import { homeNumbersIn } from "../swap-card.js";

const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const N = `(\\d+|${Object.keys(COUNT).join("|")})`;
const number = (text) => COUNT[text.toLowerCase()] ?? Number(text);

/** The area that a text names, among the ones this desk knows. "The Hill" is St Brigid's Hill. */
function areaIn(text, areas) {
  const said = (name) => new RegExp(`(?<!\\p{L})${areaPattern(name)}(?!\\p{L})`, "iu").test(text);
  const names = Object.entries(areas).sort(([, a], [, b]) => b.length - a.length);
  return (names.find(([, label]) => said(label)) || names.find(([slug]) => said(slug.replaceAll("_", " "))))?.[1];
}

/** Read the facts about a home out of a question such as "Would SB-19 take …? (HR-12: …)". */
function factsIn(text, areas) {
  const facts = {};
  const beds = new RegExp(`\\b${N}[ -]?bed`, "i").exec(text);
  const stairs = new RegExp(`\\b${N}(?: more)? flights?`, "i").exec(text);
  const rent = /£\s?(\d{2,4})/.exec(text) ?? /\b(?:under|below|less than|up to|at most|max(?:imum)?(?: of)?|cheaper than|no more than|not more than) (?:about )?(\d{3,4})\b/i.exec(text);
  if (beds) facts.beds = number(beds[1]);
  else if (/\b(?:studios?|bed-?sits?)\b/i.test(text)) facts.beds = 0;
  if (stairs) facts.stairs = number(stairs[1]);
  if (/\b(?:no|without) (?:any )?(?:steps|stairs)|step-free|ground floor/i.test(text)) facts.stairs = 0;
  if (/no lift|without a lift/i.test(text)) facts.lift = false;
  else if (/\blift\b/i.test(text)) { facts.lift = true; facts.stairs ??= 0; }
  if (rent) facts.rent = Number(rent[1]);
  if (/no pets|pets (are )?not/i.test(text)) facts.pets = false;
  else if (/pets? (is |are )?allowed|pets ok/i.test(text)) facts.pets = true;
  if (/garden/i.test(text)) facts.outdoor = "garden";
  else if (/balcony/i.test(text)) facts.outdoor = "balcony";
  const area = areaIn(text, areas);
  if (area) facts.area = area;
  return facts;
}

/** What a question about the rules may be about, with the rules that speak of it. */
const RULES = [
  [/\b(?:arrears|owe[sd]?|debts?|behind (?:with|on)|late with)\b/i, /\brent\b/i],
  [/\b(?:money|pay|paid|cash|sell|buy|bribe|fees?)\b/i, /\b(?:pay|money)\b/i],
  [/\bhow many people\b|\b(?:spare|overcrowd\w*)\b/i, /\b(?:bedrooms?|people)\b/i],
  [/\b(?:papers?|documents?)\b/i, /\bpapers?\b/i],
];
const IS_REAL = /\b(?:real|made up|fake|fictional|genuine|exists?|demo)\b/i;
const HOW_LONG = /\b(?:how long|how many (?:days|weeks)|how soon|when\b.*\b(?:answer|reply|decide)|waiting time)\b/i;
const REACH = /\b(?:phone|call you|contact|reach|email|address)\b/i;
const HAND_IN = /\b(?:hand|bring|take|send)(?:ing|s)?\b.*\brings?\b/i;
const ANY_RULE = /\b(?:rules?|allowed to|refus\w+|reject\w*|say no|permission|conditions?|wait)\b/i;
/** "What are your rules?" A small model left one of four out. */
const ALL_RULES = /\b(?:what|which|show|tell|list|read|explain)\b.*\brules(?: (?:here|please|then|you have|for (?:an? |the )?(?:swaps?|swapping(?: homes)?|rings?)|of (?:this|the|your) (?:desk|landlord|board)))*[\s\p{P}]*$/iu;
const ABOUT_RULES = [IS_REAL, HOW_LONG, REACH, HAND_IN, ANY_RULE, ...RULES.map(([asks]) => asks)];
const asksRules = (text) => ABOUT_RULES.some((asks) => asks.test(text)) && !/£\s?\d/.test(text);
/** "Who lives in SB-19?" A list carries homes, and nobody's name. */
const NAMES = /(?<!\byour )\b(?:names?|surnames?)\b(?! of (?:the|your) (?:desk|landlord|council|co-?op|trust|area|street))|\bwho (?:lives?|lived|rents?(?! out))\b|\bwho (?:is|are)\b.*\b(?:tenants?|households?|neighbours?|[A-Z]{1,4}-\d)/i;
const homeIn = (text) => homeNumbersIn(text)[0];
const CODE = /\b[2-9A-Z]{4}-[2-9A-Z]{4}\b/;
/** "I have no cats or dogs", "we don't own a dog" and "a couple with no pets" are nothing to look for. "Homes with no pets" are. */
const HAS_NONE = /(?:\b(?:i|we)(?:(?:['’]ve| have| own| keep)(?: got)? no| (?:do(?: not|n['’]t) (?:have|own|keep)|have(?: not|n['’]t))(?: got)?(?: any| an?)?)|(?<!\b(?:homes?|flats?|houses?|places?|buildings?|blocks?) )\bwith(?: no|out(?: any)?)) (?:pets?|cats?|dogs?)\b(?:(?:,| or| and| nor)(?: no| any)? (?:pets?|cats?|dogs?)\b)*/i;
const NO_PETS = /\b(?:no|without|not) (?:any )?(?:pets?|cats?|dogs?)\b|\bpets? (?:are )?not\b/i;
const WOULD_THEY = /would|could|can |take|accept|manage|mind/i;

/** "Hello" and "Danke!" ask for nothing. */
const GREETS = /^\W*(?:hi|hello|hey|good (?:morning|afternoon|evening)|thanks?|thank you|cheers|bye|hallo|guten (?:tag|morgen|abend)|danke|tschüss|bonjour|salut|merci|hola|buenos días|buenas tardes|gracias|ciao|buongiorno|grazie|olá|obrigad[oa]|cześć|dzień dobry|dziękuję|dag|dank je|bedankt|merhaba|teşekkürler|привіт|дякую|привет|спасибо)(?!\p{L})[^?]{0,24}$/iu;

/**
 * The line that the desk's page adds under a visitor's message: which tool fits, as far as code
 * can tell, and the language to answer in. Without it a small model now and then answers from
 * memory. Asked in Spanish how long this desk takes to answer, it made up five days.
 */
export function deskLine(text) {
  const code = languageOf(text);
  const then = code === "en" ? "" : ` Write your answer in ${languageName(code)}.`;
  const home = homeIn(text);
  if (home && WOULD_THEY.test(text)) return `The visitor asks what ${home} would agree to: call website_ask_household with that number and only the facts they give. Then quote its "says" word for word.${then}`;
  if (home) return `The visitor asks about ${home}: call website_find_homes with that number alone, or website_ask_household if they ask what it would accept.${then}`;
  if (ALL_RULES.test(text)) return `The visitor asks for the rules of this desk: call website_read_house_rules. Then name every one of its rules in a few words each, and add nothing.${then}`;
  if (asksRules(text)) return `The visitor asks about this desk or its rules: call website_read_house_rules. Then answer only what they asked, and add nothing.${then}`;
  if (GREETS.test(text)) return "";
  return `Do not answer from memory. If they look for a home, call website_find_homes, and then name every home it found. For anything about this desk, such as its rules, money, how long it takes, how to reach it or whether it is real, call website_read_house_rules, and then answer only what they asked.${then}`;
}

/** The part of the rules that answers a question, or all of them. */
function rulesWords({ landlord, rules, answer_within_days: days, contact, handing_in: handing, are_you_real: unreal }, request) {
  const answers = typeof days === "number" ? `We answer a swap within ${days} days.` : days;
  const reach = contact.phone ? `You can reach us on ${contact.phone}.` : "";
  if (IS_REAL.test(request)) return unreal ?? `This is the swap desk of ${landlord}.`;
  if (HAND_IN.test(request) || CODE.test(request)) return handing;
  if (HOW_LONG.test(request)) return answers;
  if (REACH.test(request)) return `${reach || "This desk has not said how to reach it."}${unreal ? unreal.replace("No.", "") : ""}`;
  const about = RULES.filter(([asks]) => asks.test(request)).map(([, says]) => says);
  const named = rules.filter((rule) => about.some((says) => says.test(rule)));
  return named.length ? named.join(" ") : `${rules.map((rule) => `- ${rule}`).join("\n")}\n\n${[answers, reach].filter(Boolean).join(" ")}`;
}

export const CHEAPEST = /\bcheap(?:est|er)?\b|\b(?:lowest|least|smallest) (?:monthly )?rent\b|\bleast expensive\b/i;

/** The homes that a search found, and the cards that leave it open. */
function foundWords({ found, homes, order, not_stated: open = "", note = "" }, wishes, request) {
  if (wishes.home) return `${homes.map((one) => `**${one.home}**: ${one.is}. Looking for: ${one.wants}.`).join("\n")}${note && ` ${note}`}`;
  if (!found) return open || "Nothing on our list fits that. Try fewer wishes.";
  const rent = ({ is }) => Number(/£(\d+)/.exec(is)?.[1] ?? Infinity);
  const [first, ...rest] = [...homes].sort((a, b) => (rent(a) < rent(b) ? -1 : rent(a) > rent(b) ? 1 : 0));
  if (CHEAPEST.test(request) && Number.isFinite(rent(first))) return `The cheapest is **${first.home}**: ${first.is}.${rest.length ? `\n\nAfter that come ${rest.slice(0, 3).map((one) => `**${one.home}** (${/£\d+/.exec(one.is)?.[0] ?? "rent not stated"})`).join(", ")}.` : ""}${open && `\n\n${open}`}`;
  const lines = homes.slice(0, 5).map((one) => `- **${one.home}**: ${one.is}`).join("\n");
  const all = Object.keys(wishes).length ? `${found === 1 ? "One home fits" : `${found} homes fit`}` : `We have ${count(found, "home")} on our list`;
  return `${all}${found > 5 && /£/.test(homes[0].is) ? `, ${order}` : ""}:\n${lines}${found > 5 ? "\n\nThe page shows them all." : ""}${open && `\n\n${open}`}`;
}

/** Put one tool's answer into a sentence or two. */
function report({ tool, args, data, text }, request) {
  if (!data || typeof data !== "object") return /^Error from tool/.test(text) ? "I could not look that up. Ask me for example for “two bedrooms in one of our areas”, or for one home by its number." : `That did not work here: ${text}`;
  // An action that did not come through, such as a window that the visitor left closed.
  if (/bridge closed/.test(data.error)) return "The window was closed before the end, so there is no receipt.";
  if (/timed out/.test(data.error)) return "The window waits for three minutes, and they were over, so there is no receipt. You can hand the ring in again.";
  if (data.ok === false || data.error) return data.reason || data.error;
  if (tool === "website_read_swap_list") return `We have ${data.homes} on our list, last updated on ${dayWords(data.updated)}. The list went to your page.`;
  // Without an answer from the household, the words are the desk's own.
  if (tool === "website_ask_household") return data.answer === "no_answer" ? data.says : `${data.home} says: "${data.says}"`;
  if (tool === "website_hand_in_ring") return data.say;
  if (tool === "website_read_house_rules") return rulesWords(data, request);
  return foundWords(data, args, request);
}

/** True when somebody looks for homes without pets. */
export const wantsNoPets = (request) => NO_PETS.test(request.replace(HAS_NONE, ""));

/** What somebody looks for in a list, the way website_find_homes takes it. */
export function wishesIn(request, areas) {
  const { beds, stairs, area, rent, outdoor } = factsIn(request, areas);
  return {
    ...(beds !== undefined && { beds }),
    ...(stairs === 0 && { no_steps: true }),
    ...(area && { area }),
    ...(rent && { rent_max: rent }),
    ...(/\bpets?\b|\bdog|\bcat\b/i.test(request.replace(HAS_NONE, "")) && { pets: true }),
    ...(outdoor ? { [outdoor]: true } : /\b(?:outside|outdoors?) space|sit outside/i.test(request) && { outside: true }),
  };
}

/** The script of a desk's agent. `areas` are the desk's own: the short word and the printed name of each. */
export const deskRole = (areas) => ({
  knows: (instructions) => /^\s*You are the swap desk of /m.test(instructions),
  answer({ request, results, tools }) {
    const last = results.at(-1);
    if (last) return { text: report(last, request) };
    const code = CODE.exec(request)?.[0];
    // The desk takes a ring from the page that put it together. On its own page it says so.
    if (code && /ring|hand|take in/i.test(request)) return { calls: [tools.includes("website_hand_in_ring") ? ["website_hand_in_ring", { code }] : ["website_read_house_rules", {}]] };
    if (NAMES.test(request)) return { text: "Our list carries no names, so I cannot tell you any. People give theirs themselves, with their answer to a ring." };
    const home = homeIn(request);
    if (home && WOULD_THEY.test(request)) return { calls: [["website_ask_household", { home, ...factsIn(request.replace(home, ""), areas) }]] };
    if (/swap list|knock|whole list|your list/i.test(request)) return { calls: [["website_read_swap_list", {}]] };
    if (home) return { calls: [["website_find_homes", { home }]] };
    if (asksRules(request)) return { calls: [["website_read_house_rules", {}]] };
    if (wantsNoPets(request)) return { text: "I can only look for homes where pets are allowed. Ask me about one home by its number, and I tell you what its card says." };
    const wishes = wishesIn(request, areas);
    if (Object.keys(wishes).length || CHEAPEST.test(request) || /home|house|flat/i.test(request)) return { calls: [["website_find_homes", wishes]] };
    return { text: "I can look for homes on our list, read you our rules, or check whether one of our households would take a certain home. What would you like?" };
  },
});
