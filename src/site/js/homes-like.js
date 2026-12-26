// "Show me two bedrooms in Canalside", "Which flats have a lift?", "What is the cheapest one?"
// Somebody looks through the lists that have come in. That is no wish for their card, and a home
// is not free because it fits. So the answer names the homes and says both.

import { CHEAPEST, wishesIn } from "../lib/assistant/desk-role.js";
import { byRent, fitting } from "../lib/find-homes.js";
import { count, joined } from "../lib/numbers.js";
import { inOurWords } from "../lib/spelling.js";
import { homeLine } from "../lib/swap-card.js";
import { homesIn, PEOPLE } from "./area-names.js";
import { asPattern, calledBy } from "./table-talk.js";

/** How many homes an answer names. The websites of the landlords show them all. */
const A_FEW = 5;

const LEAD = "^\\W*(?:(?:no|nah|yes|yeah|ok|okay|sure|thanks|thank you|cheers|please|just|only|then|now|and|so|but|well|wait|hm+|first|instead|actually|also|great|cool|right|not yet|(?:can|could|would) you|(?:can|could|may) (?:i|we)|(?:i|we)(?:'d| would) like to|(?:i|we) want to|let me|let's)\\W+)*";
const HOME = "(?:homes?|flats?|houses?|places?|apartments?|propert(?:y|ies)|studios?|bed-?sits?|ones?|something|anything|listings?|entr(?:y|ies)|of (?:them|those|these|the \\d+)|(?:\\d|one|two|three|four|five)[- ]?bed(?:room)?s?(?:ed)?)";
/** How somebody begins who wants to see homes. */
const LOOKS = new RegExp([
  `${LEAD}(?:show|list|see|display|browse|filter|view|look (?:at|through)|give (?:me|us)|which|what|how many|are there|is there|any|(?:are|is|do|does|have|has) any|do (?:you|they|we) have|have you(?: got)?|got)\\b.*\\b${HOME}\\b`,
  // "Any in Canalside?", "Do any have a garden?"
  `${LEAD}(?:(?:are|is|do|does|have|has) )?any(?:thing)? (?:in|on|at|with|without|under|below|cheaper|less than|have|has|got|allow|take|come)\\b`,
  `${LEAD}(?:how many|which)(?: of (?:them|those|these|the \\d+))? (?:have|has|are|allow|take|come)\\b`, `${LEAD}(?:some|any)thing (?:cheaper than|for less than|under|below|up to|with|without|in|on)\\b`, `${LEAD}(?:what|which)(?:'s| is| are)?(?: the)? (?:available|on offer|there)\\b`,
].join("|"), "i");
/** "What is the cheapest one?", "the biggest flat in Canalside" */
const [DEAREST, BIGGEST] = [/\b(?:most expensive|dearest|priciest|highest rent)\b/i, /\b(?:biggest|largest|most (?:bed)?rooms)\b/i];
const A_TOP = new RegExp(`${LEAD}(?:(?:show me|which|what|where|give me|find me|name)\\b.*)?\\b(?:cheapest|least expensive|lowest (?:monthly )?rent|smallest rent|most expensive|dearest|priciest|highest rent|biggest|largest)\\b`, "i");
/** "Which homes would suit me?" */
const SUITS = /\b(?:suits?|fits?|match(?:es)?|work|right|good|ok(?:ay)?|possible)\b(?:.*\b(?:for|with|to))?.*\b(?:me|us|my|our|i|we)\b/i;
/** A wish, a dislike, a ring, one home that both sides know, or somebody else's search: none of these looks through the lists. */
const ELSE = new RegExp(`\\b(?:rings?(?! road)|swap\\w*|notes?|wants?(?<!\\b(?:i|we) want(?= to (?:see|look|browse|view)))|needs?|wanted|looking|find me|what if|if (?:i|we)|what about|how about|near(?:by)?|empty|vacant|free|unoccupied|lists?(?= (?:is|are|has|have))|landlords?|lists? came|real|(?:different|other|another) (?:one|ones|ring)|(?:do(?:n't| not)|did(?:n't| not)) (?:really )?(?:like|want|fancy)|dont (?:like|want|fancy)|some(?:body|one)|chance|fell(?:a|ow)|writes?|wrote|mis-?read|happens?|${PEOPLE.slice(3, -1)})\\b|\\b(?:the|that|this|my|our|your|his|her|their) (?:new |next |same |old |own |other |current )?(?:home|flat|house|place|one|apartment|property)\\b(?! (?:with|in|on|under|below|that|which)\\b)`, "i");

/** "What's closest to what I want?", "Which ones nearly fit?", and "What's the best one?" as long as there is no ring that could be meant. */
const ASKS_FOR = new RegExp(`${LEAD}(?:show|give|tell|list|find|see|what|which|any|is|are|do|does|how|the|closest|nearest|best)`, "i");
const CLOSEST = /\b(?:closest|nearest)\b|\bclose to (?:what|my (?:wish|card|needs?))|\b(?:nearly|almost|not quite) (?:fits?|match(?:es)?|suits?|what (?:i|we))\b/i;
const BEST = /\bbest (?:match(?:es)?|fits?|options?|ones?|homes?|flats?|places?)\b/i;
/** "Closest to the harbour" is about the way there, and a ring or somebody's words are something else again. */
const NOT_CLOSEST = /\b(?:closest|nearest|close)\b(?: [\w-]+){0,2} to (?!what\b|my (?:wish|card|needs?)|(?:it|that|this)\b(?! \w))|\b(?:rings?|what if|if (?:i|we|they|some\w+|any\w+)|instructions?|wrote|(?:second|2nd|third|3rd|next)[- ]best|shops?|schools?|stations?|beach|sea|bus|work|hospital|doctors?|gp|park|town|city)\b/i;
/** What speaks against a home, by the topic. */
const AGAINST = { beds: "the bedrooms", stairs: "the stairs", area: "the area", rent: "the rent", pets: "no pets there", outdoor: "nothing outside", rules: "its landlord's house rules", dates: "the days that suit them" };

const LINES = (cards, areas) => cards.map((card) => `- **${card.id}**: ${homeLine(card, areas)}`).join("\n");

/** What somebody looks for, the landlord too: "homes of Harbour Row with a lift". The first two words of a landlord's name are no area. */
function wantedIn(text, areas, desks) {
  const names = desks.map((desk) => [desk, new RegExp(`\\b${asPattern(calledBy(desk.name))}(?: (?:homes|co-?op|trust|tenants['’]? union))?`, "i")]);
  const of = names.filter(([, name]) => name.test(text)).map(([desk]) => desk);
  const rest = names.reduce((said, [, name]) => said.replace(name, " "), text);
  const { beds, area, ...others } = wishesIn(rest, areas);
  const slug = area && Object.keys(areas).find((one) => areas[one] === area);
  const isLeast = beds !== undefined && /\bat least\b|\bor more\b|\bminimum\b|\d ?\+/i.test(rest);
  const hasLift = /(?<!\b(?:no|without(?: an?)?) )\b(?:lift|elevator)\b/i.test(rest);
  const { no_steps: flat, ...wishes } = others;
  const way = hasLift ? "lift" : /\bground[- ]floor\b|\bstreet level\b/i.test(rest) ? "ground" : flat && "no_steps";
  return { of, wishes: { ...wishes, ...(slug && { area: slug }), ...(beds !== undefined && (isLeast ? { beds_min: beds } : { beds })), ...(way && { [way]: true }) } };
}

const NOT_FREE = "A home here is only free when its household gets another one, so I look for rings. Your card stays as it is.";
const inReach = (cards, reach) => { const near = cards.map(({ id }) => id).filter((id) => reach.includes(id)); return near.length ? `A ring could bring you to ${joined(near)} now. ` : ""; };

/** The homes that come closest to the visitor's card, each with the one thing that speaks against it. */
function theClosest(nearest, { areas, reach }) {
  const all = nearest.filter(({ against }) => !against).length;
  const some = nearest.slice(0, Math.max(A_FEW, all));
  if (!some.length) return `No home on the lists comes close to your card: each misses two things or more. ${NOT_FREE}`;
  const begins = `${all ? `${count(all, "home")} on the lists ${all === 1 ? "has" : "have"} all that your card asks for` : "No home on the lists has all that your card asks for"}${nearest.length > all ? `, and ${count(nearest.length - all, "home misses", "homes miss")} only one thing` : ""}. ${nearest.length > some.length ? "The closest:" : "Here they are:"}`;
  return `${begins}\n${some.map(({ card, against }) => `- **${card.id}**: ${homeLine(card, areas)}${against ? `. Against it: ${AGAINST[against]}` : ""}`).join("\n")}\n\n${inReach(some.map(({ card }) => card), reach)}${NOT_FREE}`;
}

/**
 * What the page answers to somebody who looks through the lists, or "" when the message is about something else.
 *
 * @param {string} text an English message, or one of its questions
 * @param {{cards:() => object[], areas:Record<string, string>, desks:{key:string, name:string}[], suiting?:() => ({homes:object[], open:number}|null), nearest?:() => ({card:object, against:string}[]|null), reach?:string[]}} lists
 *   every home that has come in but the visitor's own, the names of the areas, the landlords, the homes that would do
 *   for the visitor by their card, those that come closest to it, and those into which a ring could bring them now
 */
export function homesLike(text, { cards, areas, desks, suiting = () => null, nearest = () => null, reach = [] }) {
  const said = inOurWords(text).replace(/[’‘]/g, "'");
  const close = said.length <= 140 && !homesIn(text).length && ASKS_FOR.test(said) && (CLOSEST.test(said) || (!reach.length && BEST.test(said))) && !NOT_CLOSEST.test(said) && nearest();
  if (close) return theClosest(close, { areas, reach });
  const top = A_TOP.test(said);
  if (said.length > 140 || homesIn(text).length || (!top && !LOOKS.test(said)) || ELSE.test(said)) return "";
  const { of, wishes } = wantedIn(said, areas, desks);
  const isAsked = Object.keys(wishes).length > 0 || of.length > 0;
  const suits = !isAsked && !top && SUITS.test(said) ? suiting() : null;
  if (!isAsked && !top && !suits) return "";
  const all = cards();
  const there = of.length ? all.filter(({ desk }) => of.some(({ key }) => key === desk)) : all;
  const { found, open } = suits ? { found: suits.homes, open: suits.open ? `${suits.open} more might suit you: ${suits.open === 1 ? "its card or note leaves" : "their cards or notes leave"} something open.` : "" } : fitting(there, wishes);
  if (!found.length) return `No home on the lists ${suits ? "suits you by all that the cards say" : "fits that"}.${open && ` ${open}`}`;
  const rents = found.filter(({ home }) => home.rent !== null);
  const inOrder = DEAREST.test(said) ? rents.sort((a, b) => b.home.rent - a.home.rent) : BIGGEST.test(said) ? [...found].sort((a, b) => (b.home.beds ?? 0) - (a.home.beds ?? 0) || byRent(a, b)) : [...found].sort(byRent);
  const [first, ...rest] = inOrder;
  const word = DEAREST.test(said) ? "dearest" : BIGGEST.test(said) ? "biggest" : CHEAPEST.test(said) ? "cheapest" : "";
  const shown = top && word && first ? [first, ...rest.slice(0, 2)] : inOrder.slice(0, A_FEW);
  const which = top && word && first
    ? `The ${word} home${found.length < all.length ? ` of the ${count(found.length, "one that fits", "that fit")}` : " on the lists"} is **${first.id}**: ${homeLine(first, areas)}.${rest.length ? ` After that come ${joined(rest.slice(0, 2).map((one) => `${one.id}${one.home.rent === null ? "" : ` (£${one.home.rent})`}`))}.` : ""}`
    : `${count(found.length, "home")} on the lists ${suits ? (found.length === 1 ? "suits you" : "suit you") : found.length === 1 ? "fits that" : "fit that"}${found.length > A_FEW ? `. These are the ${A_FEW} cheapest` : found.length > 1 ? ", the cheapest first" : ""}:\n${LINES(shown, areas)}`;
  return `${which}${open && `\n${open}`}\n\n${inReach(shown, reach)}${NOT_FREE}`;
}
