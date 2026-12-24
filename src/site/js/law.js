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

/** What people ask about a swap, and which part of a record answers it. */
const TOPICS = {
  ring: { title: "More than two homes", find: (law) => [law.moreThanTwo.status, law.moreThanTwo] },
  permission: { title: "Who must agree", find: (law) => [law.whoMustAgree, law] },
  time: { title: "Time limit", find: (law) => [law.timeLimit, law] },
  money: { title: "Money", find: (law) => [law.money.status, law.money] },
};

export const LAW_TOPICS = Object.keys(TOPICS);

/**
 * The answer to one question about one country's law. Code words it, because a small model
 * that wrote it from the same facts once allowed paying for keys in England.
 */
export function lookUpLaw(laws, country, about = "ring") {
  const [law, second] = lawsFor(laws, country);
  if (!law) return { ok: false, say: `We have not looked at the law of ${country}. We have read about ${[...new Set(laws.map((one) => one.country.split(",")[0]))].join(", ")}.` };
  const { title, find } = TOPICS[about];
  const [answer, words] = find(law);
  const other = second && find(second)[0];
  const parts = [`**${law.country}.** ${law.right} ${title}: ${answer === "not checked" ? "we have not checked." : answer}`];
  if (other && ![answer, "not checked"].includes(other)) parts.push(`${second.country}: ${other}`);
  const quote = words.quoteEn || words.quote;
  if (quote) parts.push(`The words: “${quote}”${words.quoteEn ? " (our translation)" : ""}`);
  parts.push(words.url ? `[${words.cite}](${words.url}), read on ${dayWords(law.readOn)}.` : `Read on ${dayWords(law.readOn)}.`, "This is information, not legal advice.");
  return { ok: true, say: parts.join(" ") };
}
