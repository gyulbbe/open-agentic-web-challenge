// "I have a dog, is that ok?", "Does it matter that there are four of us?", "Is my rent high?"
// People tell something about themselves and ask at once whether it stands in their way. The
// reader of facts says which line of the card that is. Whatever has no line on a card neither
// opens nor closes a ring, and the answer to that is always the same.

import { count } from "../lib/numbers.js";
import { inOurWords } from "../lib/spelling.js";
import { readPlainly } from "./plain-reader.js";
import { HARD_SOURCES } from "./hard-questions.js";
import { petsThere } from "./small-talk.js";

/** Words that ask whether something is all right, and words that ask how much it is. */
const [WELL, PLENTY] = ["relevant|important|count(?: as (?:one|a (?:bed)?room|zero|none|nothing))?|ok(?:ay)?|fine|al ?right|all right|allowed|permitted|good|acceptable", "possible|enough|normal|usual|average"];
const [WRONG, TOO] = ["(?:a |an |any |much of a )?(?:big |real |huge |serious |major )?(?:problems?|issues?|trouble|obstacle|hurdle|deal ?breaker)|matter|count against (?:me|us)|hurt|bad(?! luck)|in the way", "(?:quite |rather )?a lot|(?:(?:far|way|too|very|so|that|quite) )*(?:much|high|low|big|small|many|few|cheap|expensive|dear|hard|difficult)"];
const [GOOD, BAD] = [`${WELL}|${PLENTY}`, `${WRONG}|${TOO}`];
const VERB = "(?:is|are|was|were|would|will|does|do|could|can|might|isn't|won't|wouldn't)";
const SMALL = "(?: (?:be|still|really|even|also|at all|going to be|gonna be|count as))*";

/** "I have a dog, is that ok?" */
const AFTER = new RegExp(`\\w\\W+(?<!\\bor )(?:(?:and|but|so) )?${VERB} (?:that|this|it|they|those|these)${SMALL} (${GOOD}|${BAD})\\b[^.?!]{0,25}[\\s\\p{P}]*$`, "iu");
/** "Is it a problem that I have a dog?", "Does it matter if we are four?" */
const BEFORE = new RegExp(`(?:^|\\b)${VERB} (?:it|that|there)${SMALL} (${GOOD}|${BAD}) (?:if|that|when|to|for|with|whether|how|having|being)\\b(?=.*\\b(?:i|i'm|we|we're|my|our|me|us|having|being)\\b)`, "i");
/** What can stand between "is" and "a problem": "Are dogs ok?", "Is my rent high?", "Would four flights be a problem?" */
const OF_MINE = new RegExp(`(?:^|[.,;!?] *|\\b(?:and|but|so) )${VERB} (?:(?:my|our) (?:rent|flat|home|house|place|dogs?|cats?|pets?|stairs|kids?|children|balcony|garden)|(?:an? |two |three |\\d )?(?:(?:small|big|old|large) )?(?:dogs?|cats?|pets?|animals?)|(?:the |a )?(?:\\w+ (?:flights?|floors?)|stairs|studio)(?: of stairs)?|£? ?\\d{3}(?: a month| pcm)?)${SMALL} (${GOOD}|${BAD})\\b[^.?!]{0,25}[\\s\\p{P}]*$`, "iu");

/** The question alone, such as "is that a lot?" */
const JUDGES = new RegExp(`^\\W*(?:(?:and|but|so) )?${VERB} (?:that|this|it|they|those|these)${SMALL} (?:${GOOD}|${BAD})\\b[^.?!]{0,25}[\\s\\p{P}]*$`, "iu");
/** True for a question that only judges what stands before it: "is that too many?" */
export const onlyJudges = (question) => JUDGES.test(question);

/** Which line of the card some words are about, where the reader hears no fact in them. */
const NOUNS = [
  ["tenancy", /\b(?:tenancy|tenancies|lease|(?:rent|rental) (?:contract|agreement))\b/i],
  ["benefits", /\b(?:on|get|have|receive|claim\w*) (?:\w+ )?(?:benefits?|universal credit|the dole|jobseeker\w*)\b/i],
  ["want_pets", /\b(?:pets?|dogs?|cats?|puppy|kitten|rabbits?|hamsters?|parrots?|birds?|animals?)\b/i],
  ["want_stairs_max", /\b(?:wheelchair|crutches|walking (?:stick|frame)|zimmer|rollator|disab\w+|knees?|hips?|can['’]?t climb|cannot climb)\b/i],
  ["home_rent", /\b(?:my|our) rent\b|\b(?:i|we) pay\b|£ ?\d{3}\b|^\W*is \d{3}\b/i],
  ["home_stairs", /\b(?:floors?|flights?|stairs|steps|lift)\b/i],
  ["people", /\b(?:kids?|child(?:ren)?|baby|toddler|teenagers?|family|couple|partner|alone|single|(?:two|three|four|five|six|seven|\d) (?:of us|people)|we(?: are|['’]re) (?:only |just |still )?(?:two|three|four|five|six|seven|\d))\b/i],
  ["home_beds", /\b(?:studio|bed-?sit|bedrooms?|\w+ bed|(?:small|tiny|big|large|little) (?:flat|home|house|place)|(?:flat|home|house|place)(?: is|['’]s) (?:\w+ ){0,3}(?:small|tiny|big|large|little))\b/i],
  ["home_outdoor", /\b(?:balcony|garden)\b/i],
];
/** Fields that have one answer. */
const SAME = { home_lift: "home_stairs", want_lift_ok: "want_stairs_max", rooms_needed: "people", want_beds_min: "want_beds", want_beds_max: "want_beds", want_outdoor: "want_beds", move_to: "move_from" };

/** For how many households the visitor's home would do, once the lists are in. */
const takers = ({ households_that_your_home_suits: many }) => (many > 0 ? ` By what the cards say, your home would suit ${count(many, "household")}.` : "");

/** What there is to say to each line of a card, after a "Yes." or a "No." that says all is well. */
const ANSWERS = {
  tenancy: () => "The page does not ask who the tenant is. But a swap passes the tenancy on, so whoever stands on it has to say yes to the ring and sign at the landlord's. This is information, not legal advice.",
  benefits: () => `My search does not mind, and no card asks where your money comes from. But if you get Housing Benefit, [tell your council about the move and the new rent](${HARD_SOURCES.changes}). [A spare bedroom can make it smaller](${HARD_SOURCES.benefit}). This is information, not legal advice.`,
  want_pets: (facts) => petsThere(facts),
  home_stairs: (facts, fine, { home_stairs: flights, home_lift: lift }) => (flights === "0" || lift === "yes" ? `${fine} Many people here look for a home that they reach without stairs.${takers(facts)}` : `It makes a ring rarer, but not impossible. It takes only one household that can manage the way up to your door.${takers(facts)}`),
  want_stairs_max: ({ visitor: { wants } }, fine) => `${fine} ${/\b(?:steps|flights?|lift)\b/.test(wants) ? "Your card says what you can manage" : "Say how many flights of stairs you can manage, such as “No stairs, please”"}, and I show you no home with more of them, unless a lift goes up to the door.`,
  people: () => `It only decides how big the next home has to be: these landlords allow at most two people for each bedroom, and one bedroom to spare.`,
  home_beds: (facts, fine, { home_beds: beds }) => `${beds === "0" ? "A studio counts as no bedroom here, because it has none of its own. That is fine:" : fine} Homes of every size are welcome here. Yours is right for somebody who needs just as many bedrooms.${takers(facts)}`,
  home_rent: ({ rents_of_homes_your_size: rents, best_rings: [best] = [] }) => (rents
    ? `${count(rents.homes, "other home")} on the lists ${rents.homes === 1 ? "has" : "have"} as many bedrooms as yours, and ${rents.cheaper} of them ${rents.cheaper === 1 ? "costs" : "cost"} less. They go from £${rents.from} to £${rents.to} a month.${best ? "" : " Whoever moves into your home pays its rent, so I look for people who can afford it."}`
    : "I can compare it as soon as the lists are in. Whoever moves into your home pays its rent, so I look for people who can afford it."),
  want_rent_max: (_, fine) => `${fine} It only decides which homes I show you: none that costs more than that.`,
  want_beds: (_, fine) => `${fine} It only decides which homes I show you. The less a home must have, the more of them there are.`,
  home_area: (facts, fine) => `${fine} It takes only one household that would like to live there.${takers(facts)}`,
  want_areas: (_, fine) => `${fine} It only decides where I look. The more areas you name, the more rings can close.`,
  home_outdoor: (facts, fine) => `${fine} Some people look for a balcony or a garden, and others do without.${takers(facts)}`,
  home_pets: (facts, fine) => `${fine} It only decides who can move in: households with a pet, or only those without one.${takers(facts)}`,
  move_from: (_, fine) => `${fine} The others in the ring only have to be able to move on the same days. The more days you leave open, the more rings can close.`,
};
const ANYTHING_ELSE = "My search does not mind. A ring only looks at what stands on the cards: bedrooms, the way up, area, rent, pets, a balcony or garden, dates, and how many people move. What a landlord makes of anything else, only that landlord can tell you.";

const JUST_ASKS = new RegExp(`^(?:${WELL}|${WRONG})$`, "i");
const OF_SELF = /\b(?:i|we|my|our)\b(?!(?:['’]ve| have)? (?:told|said|typed|written|wrote|answered|finished|done)\b)/i;
/** Another matter: what somebody else does, or a home or a ring that is on the table. */
const NOT_THEIRS = /\b(?:arrears|owed?|owing|debts?|behind (?:on|with)|missed (?:a |some )?(?:rent|payments?)|late (?:on|with))\b|\b(?:this|that|the) (?:ring|swap|page|site|law|landlord|council|trust|model|agent)\b|\b(?:tomasz|walter|noor|duartes?)\b|\b[A-Z]{2}-\d\d\b|\b(?:new|next|other) (?:rent|home|flat|house|place)\b|\b(?:in|into|at) (?:my|our|this) (?:own |old )?(?:home|flat|house|place)\b|\bwhat if\b/i;

/**
 * What somebody worries about: the lines of the card, the most telling first, and whether they
 * ask if it is good or if it is bad. Null for any other message.
 */
export function worryIn(request) {
  const said = inOurWords(request);
  if (said.length > 200 || NOT_THEIRS.test(said)) return null;
  const isOpen = [AFTER, BEFORE].map((one) => one.exec(said)).find(Boolean);
  const [, judged] = isOpen ?? OF_MINE.exec(said) ?? [];
  if (!judged) return null;
  const heard = readPlainly(said);
  const [field = ""] = heard.map((one) => one.field).concat(NOUNS.filter(([, noun]) => noun.test(said)).map(([name]) => name)).map((name) => SAME[name] ?? name).filter((name) => ANSWERS[name]);
  // Whatever has no line on a card can be all right or a problem, but never too much.
  return field || (isOpen && JUST_ASKS.test(judged) && OF_SELF.test(said)) ? { field, isGood: new RegExp(`^(?:${GOOD})$`, "i").test(judged), values: Object.fromEntries(heard.map((one) => [one.field, one.value])) } : null;
}

/** True when an English message asks whether something about the visitor stands in their way. */
export const isWorry = (request) => worryIn(request) !== null;

/** What the page says to that from the facts of the table, or "". */
export function worry(request, facts) {
  const about = worryIn(request);
  if (!about) return "";
  const { field, isGood, values } = about;
  return field ? ANSWERS[field](facts, isGood ? "Yes." : "No.", values) : ANYTHING_ELSE;
}

/** True for the answer to whatever has no line on a card. A known question that comes close knows better. */
export const isVague = (answer) => answer === ANYTHING_ELSE;
