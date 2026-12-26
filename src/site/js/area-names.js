// What Saltmere calls its areas, and how its home numbers begin. A desk that the visitor adds
// brings its own.

import { homeNumbersIn } from "../lib/swap-card.js";

export const areaNames = ["harbour", "ropewalks", "canalside", "millrace", "northgate", "hill"];
const prefixes = ["HR", "MC", "SB", "CQ"];
/** The tenants of the story, for a pattern. Everybody else in Saltmere has no name before they answer. */
export const PEOPLE = "(?:maya|walter|tomasz|noor|duartes?)";

/** Longer names go first: "Hill Street" is not the Hill. */
export function learnDesk({ prefix, areas }) {
  prefixes.push(prefix);
  areaNames.push(...Object.values(areas).map((name) => name.toLowerCase()));
  areaNames.sort((a, b) => b.length - a.length);
}

/** The first home number in a text, also when somebody writes "HR 12" or "hr-12". */
export const homeNumberIn = (text) => new RegExp(`\\b(?:${prefixes.join("|")})[ -]?\\d{1,5}\\b(?!-)`, "i").exec(text)?.[0];
/** The same number the way it stands in a list. */
export const asNumber = (written) => written.toUpperCase().replace(/[ -]?(?=\d)/, "-");
/** All home numbers in a message. A single one may be written in any way: "what floor is mc 17 on". */
export function homesIn(text) {
  const [exact, named] = [homeNumbersIn(text), homeNumberIn(text)];
  return exact.length || !named ? exact : [asNumber(named)];
}
