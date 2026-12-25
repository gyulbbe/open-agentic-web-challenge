// What the law says about swapping rented homes, country by country. Every record carries
// the words of the law, where they stand and when somebody read them.

import { dayWords } from "../lib/dates.js";

const NAMES = { "GB-ENG": ["england", "uk", "united kingdom", "britain", "gb", "london"], "GB-WLS": ["wales"], "GB-SCT": ["scotland"], "GB-NIR": ["northern ireland"], SE: ["sweden"], NL: ["netherlands", "holland", "the netherlands"], AT: ["austria", "vienna"], DE: ["germany"], "DE-BE": ["berlin"], DK: ["denmark"], FR: ["france", "paris"], NO: ["norway", "oslo"], IE: ["ireland", "dublin"], IT: ["italy", "florence"], KR: ["south korea", "korea"] };

/** The records for a country or city, by any name people use for it. */
export function lawsFor(laws, country) {
  const wanted = String(country).trim().toLowerCase().replace(/^the /, "");
  const code = Object.entries(NAMES).find(([key, names]) => key.toLowerCase() === wanted || names.includes(wanted))?.[0]
    || Object.entries(NAMES).find(([, names]) => names.some((name) => wanted.includes(name)))?.[0];
  return code ? laws.filter((law) => law.code === code) : [];
}

/** The one place that a text names, or "". A model that translates may turn Berlin into Germany. */
export function placeIn(text) {
  const named = Object.values(NAMES).flat().filter((name) => new RegExp(`\\b${name}\\b`, "i").test(text));
  const exact = named.filter((name) => !named.some((other) => other !== name && other.includes(name)));
  return exact.length === 1 ? exact[0] : "";
}

/** What people ask about a swap, and which part of a record answers it. */
const TOPICS = {
  money: { title: "Money", find: (law) => [law.money.status, law.money] },
  // The words of the law that we quote are not about time, so only the link goes with it.
  time: { title: "Time limit", find: (law) => [law.timeLimit, { cite: law.cite, url: law.url }] },
  permission: { title: "Who must agree", find: (law) => [law.whoMustAgree, law] },
  ring: { title: "More than two homes", find: (law) => [law.moreThanTwo.status, law.moreThanTwo] },
};

export const LAW_TOPICS = Object.keys(TOPICS);

/** Money that changes hands for a home, next to the rent. */
const SUM = "(?: (?:me|us|them|him|her|somebody|someone|for|a|an|the|some|another|about))* (?:[£€$] ?\\d|\\d[\\d,.]* ?(?:pounds|quid|euros)|money|cash)";
const DEMAND = new RegExp(`\\b(?:holding fee|key money|bribe)\\b|\\b(?:offers|offered|wants|asks|asked|demands|charges)${SUM}`, "i");
const RENT = /\b(?:a|per|each|every) (?:month|week)\b|\bpcm\b|\brent\b/i;

/** "Does it work abroad?" names no country, so every one that we have read about counts. */
const ANYWHERE = /\b(?:which|what|other|different|across|all|many|any|my)\b.*\bcountries\b|\b(?:my|another|any other) country\b|\b(?:abroad|worldwide|international(?:ly)?)\b|\boutside (?:of )?(?:the uk|england|britain)\b/i;

/** How people ask in plain English. */
const ASKS = {
  money: [
    new RegExp(`\\b(?:ask|charge|take|accept|give|offer)${SUM}`, "i"),
    /\bpay(?:ing)? (?:somebody|someone|anybody|anyone|people|them|him|her|me|us)\b/i,
    /\bpay(?:ing)? (?:for|to) (?:a |the |my |their )?(?:swap|exchange|keys?|move)\b/i,
    /\b(?:sell|buy)\b.*\b(?:swap|exchange|tenancy|keys?)\b/i,
    /\b(?:deposit|premium)\b/i,
  ],
  time: [
    /\bhow (?:long|much time|many (?:days|weeks|months))\b.*\b(?:landlord|council|answer|reply|decide|refuse)\b/i,
    /^(?!.*\b(?:web)?sites?\b).*\b(?:landlord|council)\b.*(?:n't|\bnot|\bnever)\b.*\b(?:answer|reply|answers|replies|answered|replied)\b/i,
    /(?:n't|\bnot|\bnever)\b.*\b(?:answered|replied)\b.*\blaw\b/i,
    /\btime limit\b|\bwhen (?:will|do|would) (?:i|we) (?:hear|get (?:an answer|a reply|a decision))\b/i,
    /^(?!.*\b(?:find|search|read(?:ing)?|models?|ai|agents?|demo|story)\b).*\bhow long\b.*\btakes?\b/i,
  ],
  permission: [
    /\b(?:landlords?|councils?)\b.*\b(?:refus(?:e[sd]?|al)|says? (?:no|yes)|said (?:no|yes)|agree[sd]?|object(?:s|ed)?|reject(?:s|ed)?|stops?|den(?:y|ies|ied)|blocks?|approves?)\b/i,
    /\b(?:ask|tell)\b.*\b(?:landlord|council) first\b/i,
    /^(?!.*\bagents?\b).*\bpermission\b|\b(?:my|our) rights\b|\bright to swap\b/i,
  ],
  ring: [
    /\b(?:legal|legally|illegal|the law)\b/i,
    /\b(?:swaps?|swapping|rings?|this|that|it)\b.*\ballowed\b|\ballowed\b.*\b(?:swap|ring)\b/i,
    ANYWHERE,
  ],
};
/** Whether a yes binds is about the ring here. What the law says about swaps does not answer it. */
const BINDS = /^(?!.*\b(?:landlords?|councils?|law)\b).*\b(?:binding|contract)\b/i;
const ABOUT_A_HOME = /\b[A-Z]{2}-\d{2}\b|\b(?:pets?|cats?|dogs?)\b/i;

/** Many people leave the question mark out. "May is fine" is no question. */
const QUESTION = /\?|^\W*(?:(?:so|and|but|ok(?:ay)?|hi|hello)\W+)*(?:how|what|why|when|who|which|where|is|are|can|could|do|does|did|will|would|should|must|may (?:i|we|my|our|they)|am i)\b/i;

/** Which part of the law an English message is about, or "". */
export function lawTopic(text) {
  const asks = QUESTION.test(text);
  const isAbout = (topic) => ASKS[topic].some((pattern) => pattern.test(text));
  // Somebody who is asked for money needs this answer, with or without a question mark.
  if (DEMAND.test(text) || (asks && isAbout("money"))) return RENT.test(text) ? "" : "money";
  return asks && !ABOUT_A_HOME.test(text) && !BINDS.test(text) ? LAW_TOPICS.find(isAbout) || "" : "";
}

/** True when somebody asks about countries, but about none in particular. */
export const namesNoCountry = (text) => ANYWHERE.test(text) && !placeIn(text);

/**
 * The answer to one question about one country's law. Code words it, because a small model
 * that wrote it from the same facts once allowed paying for keys in England. Without a
 * `country` it says which ones we have read about.
 */
export function lookUpLaw(laws, country, about = "ring") {
  const known = [...new Set(laws.map((one) => one.country.split(",")[0]))].join(", ");
  if (!country) return { ok: true, say: `A ring works the same way everywhere, but the law differs. We have read what it says in ${known}. Name one of them, and you get its words. Anywhere else, ask a tenants' group there.` };
  const [law, second] = lawsFor(laws, country);
  if (!law) return { ok: false, say: `We have not looked at the law of ${country}. We have read about ${known}.` };
  const { title, find } = TOPICS[about];
  const [answer, words] = find(law);
  const other = second && find(second)[0];
  const parts = [`**${law.country}.** ${about === "money" ? "" : `${law.right} `}${title}: ${answer === "not checked" ? "we have not checked." : answer}`];
  if (other && ![answer, "not checked"].includes(other)) parts.push(`${second.country}: ${other}`);
  const quote = words.quoteEn || words.quote;
  if (quote) parts.push(`The words: “${quote}”${words.quoteEn ? " (our translation)" : ""}`);
  if (words.url) parts.push(`[${words.cite}](${words.url}), read on ${dayWords(law.readOn)}.`);
  else if (answer !== "not checked") parts.push(`Read on ${dayWords(law.readOn)}.`);
  // A model that picks the wrong topic must not leave somebody thinking that paying is fine.
  if (about !== "money" && law.money.banned) parts.push(`Money: ${law.money.status}`);
  parts.push("This is information, not legal advice.");
  return { ok: true, say: parts.join(" ") };
}
