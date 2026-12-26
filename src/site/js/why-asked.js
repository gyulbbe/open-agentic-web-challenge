// Why the page asks for a fact. Somebody who is asked for their rent may well want to know
// what it is for, before they tell it.

import { inOurWords } from "../lib/spelling.js";
import { FIELDS } from "../lib/swap-card.js";

const STAYS = "Nothing of it leaves this page before you say yes.";
const NO_CLIMBERS = "Not everybody can climb stairs. So I look for people who can manage the way up to your door, and I show you no home that is too high for you.";

/** Each reason with the fields it is for, and with the words that somebody uses for them. */
const REASONS = [
  [["want_rent_max"], "(?:most|highest|maximum|max|limit|budget|afford|could pay|can pay|earn\\w*|income|wages?|money)", "So that I show you no home that costs more than you can pay. What you earn I never ask."],
  [["home_rent"], "(?:rent|pay)", "Whoever moves into your home pays the rent of that home. So I look for people who can afford it."],
  [["want_beds_min"], "(?:bed ?)?rooms? (?:we|i|do (?:we|i)|you) (?:need|want)|\\b(?:next|new) (?:home|flat|place|one)", "So that I only show you homes that are big enough for you, and not much too big: these landlords allow one spare bedroom at most."],
  [["home_beds"], "(?:bed ?)?rooms?|beds", "Whoever moves into your home needs enough bedrooms there. And how many of them you have and need decides which rings can close."],
  [["home_stairs", "want_stairs_max"], "stairs?|steps?|floors?|flights?|lifts?|storeys?", NO_CLIMBERS],
  [["home_area", "want_areas"], "areas?|districts?|neighbou?rhoods?|where (?:i|we|my|our|do)", "Everybody names the areas where they would live. So I look for people who would live in yours, and for homes in the ones that you name."],
  [["people"], "(?:how many (?:of us|people|we)|people|household|family|kids?|children|partner|who (?:i|we) live with)", "The landlords here allow at most two people for each bedroom, and one bedroom to spare. So a ring can only close when each home has room for the household that moves in."],
  [["move_from", "move_to"], "dates?|when|months?|days?|how soon", "Everybody in a ring moves within the same few days. So I look for days that suit all of them."],
  [["home_outdoor", "want_outdoor"], "balcon(?:y|ies)|gardens?|outside", "Some people need a balcony or a garden, and yours may be what they look for."],
];

const ASKS_WHY = [
  "\\bwhy\\b", "\\bwhat(?:['’]s| is| are| was)? .*\\b(?:reason\\b|for(?: (?:then|exactly|anyway|here|again|please))?\\W*$)", "\\bwhat(?:['’]s| has| have| does| do) .*\\b(?:got )?to do with\\b", "\\bwhat (?:do|does|would|will) (?:you|it|that) .*\\b(?:need|want|use|matter)",
  "\\b(?:do|does|will|would) (?:you|it|that|this) .*\\b(?:need|matter|have to know)", "\\b(?:do|does|will|would) (?:my|our|the) \\w+(?: \\w+)? (?:really |even )?matter", "\\bhow (?:does|do|is|are) .*\\b(?:matter|relevant|important)", "\\bis .*\\b(?:necessary|relevant|important|needed)\\b",
].join("|");
/** "Why did he say no to my rent?", "Why would anyone want four flights?" and "Why not Canalside?" want something else. */
const OTHER = /\b(?:any(?:one|body)|some(?:one|body)|he|she|they|buttons?|pages?|another|others?|difference|walter|noor|tomasz|duartes?|landlords?|council|trust|union|no ring|nobody|none|not|say|said|says|so (?:high|low|much)|law|legal|costs?|cheap\w*|expensive|truth\w*|lie|lies|lying|honest\w*|each|share|own (?:bed)?rooms?)\b|n['’]t\b|\b[A-Z]{2}-\d\d\b/i;
const WANTS = /\b(?:need|want|ask\w*|matter\w*|know|use|relevant|important|necessary|for|do with|reason|tell|give|type|say)\b/i;
const NAMED = REASONS.map(([, words, answer]) => [new RegExp(`(?:^|\\b)(?:${words})\\b`, "i"), answer]);
const WHY = new RegExp(ASKS_WHY, "i");
/** "Why do you need that?", while the page asks for a fact. */
const THAT = /^\W*(?:(?:ok(?:ay)?|but|and|so|hm+|er|um|wait|sorry|hang on)\W+)*(?:why(?: (?:is (?:that|it|this)(?: \w+)?|(?:do|would) you (?:need|want|ask)(?: me)?(?: (?:for|to know))?(?: (?:that|it|this))?|does (?:that|it|this) matter|are you asking(?: (?:me )?(?:for )?(?:that|this|it))?|should i (?:tell|say|answer|give)\b[^?]{0,20}))?|what for|what(?:['’]s| is) (?:that|it|this) for|what (?:do|would|will) you (?:need|want|use|do with) (?:that|it|this)(?: for)?|(?:does|do|is|will) (?:it|that|this) (?:really )?(?:matter|necessary|relevant|important|needed)|do you (?:really )?(?:need|have to know) (?:that|it|this))\W*$/i;

/**
 * The reason why the page asks for a fact, or "".
 *
 * @param {string} request a question in English
 * @param {string} asked the page's last question, if that was about the card
 */
export function whyAsked(request, asked = "") {
  const said = inOurWords(request);
  if (said.length > 160) return "";
  const field = asked && Object.keys(FIELDS).find((name) => FIELDS[name].ask && asked.includes(FIELDS[name].ask));
  const its = field && THAT.test(said) && REASONS.find(([fields]) => fields.includes(field))[2];
  const reason = its || (WHY.test(said) && WANTS.test(said) && !OTHER.test(said) ? NAMED.find(([words]) => words.test(said))?.[1] : "");
  return reason ? `${reason} ${STAYS}` : "";
}
