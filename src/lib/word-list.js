// Patterns for the words of many languages. "Any letter" stands for hundreds of ranges of letters,
// and a pattern that has it a hundred times keeps a browser busy for half a second before its first
// use. So the words of a list that have the same ending share one.

/** Any ending that a language adds to a word. A list may also write "~" for it. */
export const END = "[\\p{L}\\p{M}]*";
const ENDINGS = [END, "\\p{L}*", "\\p{L}+", "(?!\\p{L})"];

/** The words of a list, with a comma or a new line between two of them, as the alternatives of a pattern. */
export function oneOf(list) {
  let rest = list.replaceAll("~", END).trim().split(/\s*[,\n]\s*/);
  const shared = ENDINGS.flatMap((ending) => {
    const words = rest.filter((one) => one.endsWith(ending));
    rest = rest.filter((one) => !one.endsWith(ending));
    return words.length ? [`(?:${words.map((one) => one.slice(0, -ending.length)).join("|")})${ending}`] : [];
  });
  return [...rest, ...shared].join("|");
}
