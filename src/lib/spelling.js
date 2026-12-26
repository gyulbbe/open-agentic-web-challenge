// One way to write what people write in several, so that a pattern has to know only one of them.

/** A text with whole letters and straight apostrophes, and with a plain "I" for the Turkish "İ", which no pattern for an "i" finds. Every sign keeps its place. */
export const evenly = (text) => String(text ?? "").normalize("NFC").replaceAll("’", "'").replaceAll("İ", "I");

/** The words that our patterns for questions know, and what else people call these things. A translation has them all. */
const OUR_WORDS = [
  ["landlord$1", "(?:property|house|home|flat|apartment|building)(?:'s)? owner(s?)|owner(s?) of (?:the|my|our|this) (?:property|house|home|flat|apartment|building)"],
  ["landlord", "municipality|(?:city|local|municipal|housing) (?:authority|administration)|housing (?:company|provider|corporation)"],
  ["site$1", "web ?site(s?)"], ["page$1", "web ?page(s?)"],
  ["flat$1", "apartment(s?)"], ["homes", "(?:rent(?:al|ed) )?(?:properties|dwellings|residences|accommodations)"], ["home", "(?:rent(?:al|ed) )?(?:property|dwelling|residence|accommodation)"],
  ["lift$1", "elevator(s?)"],
  // "House exchange" and "home exchange" are names of other sites.
  ["swapping", "(?<!\\b(?:house|home) ?)exchanging"], ["swap$1", "(?<!\\b(?:house|home) ?)exchange(s?)(?! for\\b)"],
  ["obliged", "obligated"],
  // How people type.
  ["$1's", "\\b(what|where|who|how|why|when|that|there|here)s"], ["$1n't", "\\b(do|does|did|is|are|was|has|have|had|could|would|should|must)nt"], ["$1't", "\\b(can|won)t"], ["I'm", "im"], ["you're", "youre"], ["they're", "theyre"],
].map(([ours, theirs]) => [ours, new RegExp(`\\b(?:${theirs})\\b`, "gi")]);
/** An English text in the words that our patterns for questions know. It is for reading only: nothing in it keeps its place. */
export const inOurWords = (text) => OUR_WORDS.reduce((said, [ours, theirs]) => said.replace(theirs, (...found) => ours.replace("$1", found.slice(1, -2).find((one) => typeof one === "string") ?? "")), evenly(text));
