// Which landlord here somebody rents from, in their own words: "My landlord is Millrace
// Co-op." A home without a number does not tell it, and only a landlord takes in a ring.

import { evenly } from "../lib/spelling.js";
import { asPattern } from "./table-talk.js";

/** The first word of a name tells the landlords here apart. "St Brigid's" is Saint Brigid's. */
const nameOf = ({ name }) => { const [first, second] = name.split(/[\s,(]+/); return /^saint$/i.test(first) ? `(?:saint|st\\.?) ${asPattern(second)}` : asPattern(first); };
/** "The trust" and "the co-op", when only one of them is called so. */
const kindOf = ({ name }, desks) => { const last = name.split(" ").at(-1); return last === name.split(" ")[0] || desks.some((one) => one.name !== name && one.name.endsWith(` ${last}`)) ? "" : `|the ${asPattern(last)}`; };

const KIND = "(?:landlords?|council|housing (?:association|trust|company|co-?op(?:erative)?)|association|trust|co-?op(?:erative)?)";
const SMALL = "(?: (?:the|a|an|actually|really|just|now|called|named|btw|tenants? (?:of|at|with)|here))*";
/** "My landlord is …", "our council's …", "we rent from …", "I am a tenant of …". */
const WHOSE = `(?:(?<!\\b(?:if|whether|when|suppose|is|was|isn't) )\\b(?:my|our) ${KIND}(?:(?:'s| is| are|:| -|,)(?: name is)?)|\\b(?:i|we) (?:rent|lease|am renting|are renting|'m renting|'re renting|have (?:a|the|my|our) (?:flat|home|house|place|tenancy))(?: (?:it|this|mine|ours))? (?:from|with|off|through|at)|\\b(?:i|we)(?: am| are|'m| 're|'re) (?:with|a tenant|tenants?)(?: (?:of|at|with))?)`;

/**
 * The landlord from `desks` that an English text names as the visitor's own, or undefined.
 * When the page has just `asked` who it is, the bare name will do.
 */
export function landlordNamed(text, desks, asked = false) {
  const said = evenly(text);
  if (asked && SOMEBODY_ELSE.test(said)) return undefined;
  const isAnswer = asked && said.length < 80;
  return desks.find((desk) => new RegExp(`${isAnswer ? "(?<!\\p{L})" : `${WHOSE}${SMALL} `}(?:${nameOf(desk)}${isAnswer ? kindOf(desk, desks) : ""})(?!\\p{L})`, "iu").test(said));
}

/** "None of them", "it's the council", "a private landlord": what somebody answers whose landlord is not here. */
export const SOMEBODY_ELSE = /\b(?:not|none|neither|nobody|no|never|other|another|others|different|else|somewhere|council|private(?:ly)?|agency|agent|housing association|owner|person|company|local authority)\b|n't\b/i;
